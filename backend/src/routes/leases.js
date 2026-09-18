const express = require('express')
const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()
const leasesRouter = express.Router()

const authenticate = require('../middleware/authenticate')
const validate = require('../middleware/validate')

const {
  createLeaseSchema,
  updateLeaseSchema,
  terminateLeaseSchema
} = require('../schemas/lease.schema.js')

const {
  deriveLeaseStatus
} = require('../utils/leaseStatus')


// ============================================================
// CREATE LEASE
// ============================================================

leasesRouter.post(
  '/',
  authenticate,
  validate(createLeaseSchema),
  async (req, res) => {

    try {

      const {
        tenantId,
        unitId,
        startDate,
        endDate,
        monthlyRent
      } = req.body


      const lease = await prisma.$transaction(async tx => {

        // ------------------------------------------------------
        // 1. Verify tenant exists
        // ------------------------------------------------------

        const tenant = await tx.tenant.findUnique({
          where: {
            id: tenantId
          }
        })

        if (!tenant) {
          const error = new Error('Tenant not found')
          error.statusCode = 404
          throw error
        }


        // ------------------------------------------------------
        // 2. Verify unit exists
        // ------------------------------------------------------

        const unit = await tx.unit.findUnique({
          where: {
            id: unitId
          }
        })

        if (!unit) {
          const error = new Error('Unit not found')
          error.statusCode = 404
          throw error
        }


        // ------------------------------------------------------
        // 3. Prevent assigning occupied unit
        // ------------------------------------------------------

        if (unit.status === 'occupied') {
          const error = new Error(
            'Unit is already occupied'
          )

          error.statusCode = 409
          throw error
        }


        // ------------------------------------------------------
        // 4. Create lease
        // ------------------------------------------------------

        const newLease = await tx.lease.create({
          data: {
            tenantId,
            unitId,
            startDate,
            endDate: endDate ?? null,
            monthlyRent,

            /*
             * `active` is the persisted state.
             *
             * If the lease reaches endDate, we derive
             * `expired` rather than changing this value.
             */
            status: 'active'
          }
        })


        // ------------------------------------------------------
        // 5. Determine effective status
        // ------------------------------------------------------

        const effectiveStatus =
          deriveLeaseStatus(newLease)


        // ------------------------------------------------------
        // 6. Synchronize unit
        // ------------------------------------------------------

        if (
          effectiveStatus === 'terminated' ||
          effectiveStatus === 'expired'
        ) {

          await tx.unit.update({
            where: {
              id: unitId
            },
            data: {
              tenantId: null,
              status: 'vacant'
            }
          })

        } else {

          await tx.unit.update({
            where: {
              id: unitId
            },
            data: {
              tenantId,
              status: 'occupied'
            }
          })
        }


        return {
          ...newLease,
          status: effectiveStatus
        }
      })


      res.status(201).json(lease)

    } catch (error) {

      console.error(
        'Error creating lease:',
        error
      )

      res.status(error.statusCode || 500).json({
        error:
          error.message ||
          'Failed to create lease'
      })
    }
  }
)


// ============================================================
// LIST ALL LEASES
// ============================================================

leasesRouter.get(
  '/',
  authenticate,
  async (req, res) => {

    try {

      const leases = await prisma.lease.findMany({
        include: {
          tenant: true,
          unit: true
        },
        orderBy: {
          startDate: 'desc'
        }
      })


      /*
       * Never expose the raw persisted status when the
       * consumer needs the current lease status.
       *
       * Convert:
       *
       *     active + passed endDate
       *
       * into:
       *
       *     expired
       */

      const result = leases.map(lease => ({
        ...lease,
        status: deriveLeaseStatus(lease)
      }))


      res.json(result)

    } catch (error) {

      console.error(
        'Error fetching leases:',
        error
      )

      res.status(500).json({
        error: 'Failed to fetch leases'
      })
    }
  }
)


// ============================================================
// GET SINGLE LEASE
// ============================================================

leasesRouter.get(
  '/:id',
  authenticate,
  async (req, res) => {

    try {

      const id = Number(req.params.id)

      const lease = await prisma.lease.findUnique({
        where: {
          id
        },
        include: {
          tenant: true,
          unit: true,
          rentBills: true
        }
      })


      if (!lease) {
        return res.status(404).json({
          error: 'Lease not found'
        })
      }


      res.json({
        ...lease,
        status: deriveLeaseStatus(lease)
      })

    } catch (error) {

      console.error(
        'Error fetching lease:',
        error
      )

      res.status(500).json({
        error: 'Failed to fetch lease'
      })
    }
  }
)


// ============================================================
// UPDATE LEASE
// ============================================================

leasesRouter.patch(
  '/:id',
  authenticate,
  validate(updateLeaseSchema),
  async (req, res) => {

    try {

      const id = Number(req.params.id)

      const {
        startDate,
        endDate,
        monthlyRent,
        unitId
      } = req.body


      const updatedLease =
        await prisma.$transaction(async tx => {

          // ----------------------------------------------------
          // 1. Get existing lease
          // ----------------------------------------------------

          const existingLease =
            await tx.lease.findUnique({
              where: {
                id
              }
            })


          if (!existingLease) {
            const error = new Error(
              'Lease not found'
            )

            error.statusCode = 404
            throw error
          }


          // ----------------------------------------------------
          // 2. Determine resulting values
          // ----------------------------------------------------

          const newStartDate =
            startDate !== undefined
              ? startDate
              : existingLease.startDate


          const newEndDate =
            endDate !== undefined
              ? endDate
              : existingLease.endDate


          const newMonthlyRent =
            monthlyRent !== undefined
              ? monthlyRent
              : existingLease.monthlyRent


          const newUnitId =
            unitId !== undefined
              ? unitId
              : existingLease.unitId


          // ----------------------------------------------------
          // 3. Validate resulting date range
          // ----------------------------------------------------

          if (
            newEndDate &&
            newEndDate < newStartDate
          ) {

            const error = new Error(
              'End date cannot be before start date'
            )

            error.statusCode = 400
            throw error
          }


          // ----------------------------------------------------
          // 4. Determine current effective status
          // ----------------------------------------------------

          const currentStatus =
            deriveLeaseStatus(existingLease)


          // ----------------------------------------------------
          // 5. Prevent modifying terminated lease into
          //    an active lease through normal PATCH
          // ----------------------------------------------------

          if (currentStatus === 'terminated') {

            const error = new Error(
              'Terminated leases cannot be modified'
            )

            error.statusCode = 409
            throw error
          }


          // ----------------------------------------------------
          // 6. If changing unit, verify target unit
          // ----------------------------------------------------

          if (
            newUnitId !== existingLease.unitId
          ) {

            const targetUnit =
              await tx.unit.findUnique({
                where: {
                  id: newUnitId
                }
              })


            if (!targetUnit) {

              const error = new Error(
                'Target unit not found'
              )

              error.statusCode = 404
              throw error
            }


            if (
              targetUnit.status === 'occupied' &&
              targetUnit.tenantId !== existingLease.tenantId
            ) {

              const error = new Error(
                'Unit is already occupied'
              )

              error.statusCode = 409
              throw error
            }
          }


          // ----------------------------------------------------
          // 7. Update lease data
          // ----------------------------------------------------

          const lease =
            await tx.lease.update({
              where: {
                id
              },

              data: {

                startDate: newStartDate,

                endDate: newEndDate,

                monthlyRent: newMonthlyRent,

                unitId: newUnitId

                /*
                 * IMPORTANT:
                 *
                 * status is NOT updated here.
                 *
                 * The PATCH endpoint cannot manually change
                 * active -> terminated.
                 */
              }
            })


          // ----------------------------------------------------
          // 8. Derive resulting effective status
          // ----------------------------------------------------

          const effectiveStatus =
            deriveLeaseStatus(lease)


          // ----------------------------------------------------
          // 9. If unit changed, vacate old unit
          // ----------------------------------------------------

          if (
            newUnitId !== existingLease.unitId
          ) {

            await tx.unit.update({
              where: {
                id: existingLease.unitId
              },
              data: {
                tenantId: null,
                status: 'vacant'
              }
            })
          }


          // ----------------------------------------------------
          // 10. Synchronize new/current unit
          // ----------------------------------------------------

          if (
            effectiveStatus === 'terminated' ||
            effectiveStatus === 'expired'
          ) {

            await tx.unit.update({
              where: {
                id: newUnitId
              },
              data: {
                tenantId: null,
                status: 'vacant'
              }
            })

          } else {

            await tx.unit.update({
              where: {
                id: newUnitId
              },
              data: {
                tenantId: lease.tenantId,
                status: 'occupied'
              }
            })
          }


          // ----------------------------------------------------
          // 11. Return effective status
          // ----------------------------------------------------

          return {
            ...lease,
            status: effectiveStatus
          }
        })


      res.json(updatedLease)

    } catch (error) {

      console.error(
        'Error updating lease:',
        error
      )

      res.status(error.statusCode || 500).json({
        error:
          error.message ||
          'Failed to update lease'
      })
    }
  }
)


// ============================================================
// TERMINATE LEASE
// ============================================================

leasesRouter.post(
  '/:id/terminate',
  authenticate,
  validate(terminateLeaseSchema),
  async (req, res) => {

    try {

      const id = Number(req.params.id)


      const terminatedLease =
        await prisma.$transaction(async tx => {

          // ----------------------------------------------------
          // 1. Get existing lease
          // ----------------------------------------------------

          const existingLease =
            await tx.lease.findUnique({
              where: {
                id
              }
            })


          if (!existingLease) {

            const error = new Error(
              'Lease not found'
            )

            error.statusCode = 404
            throw error
          }


          // ----------------------------------------------------
          // 2. Determine current effective status
          // ----------------------------------------------------

          const currentStatus =
            deriveLeaseStatus(existingLease)


          // ----------------------------------------------------
          // 3. Prevent duplicate termination
          // ----------------------------------------------------

          if (
            currentStatus === 'terminated'
          ) {

            const error = new Error(
              'Lease is already terminated'
            )

            error.statusCode = 409
            throw error
          }


          // ----------------------------------------------------
          // 4. Persist explicit termination
          // ----------------------------------------------------

          const lease =
            await tx.lease.update({
              where: {
                id
              },
              data: {
                status: 'terminated'
              }
            })


          // ----------------------------------------------------
          // 5. Vacate associated unit
          // ----------------------------------------------------

          await tx.unit.update({
            where: {
              id: lease.unitId
            },
            data: {
              tenantId: null,
              status: 'vacant'
            }
          })


          // ----------------------------------------------------
          // 6. Return effective status
          // ----------------------------------------------------

          return {
            ...lease,
            status: deriveLeaseStatus(lease)
          }
        })


      res.json(terminatedLease)

    } catch (error) {

      console.error(
        'Error terminating lease:',
        error
      )

      res.status(error.statusCode || 500).json({
        error:
          error.message ||
          'Failed to terminate lease'
      })
    }
  }
)


module.exports = leasesRouter