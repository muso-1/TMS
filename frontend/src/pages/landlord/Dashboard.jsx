
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { listTenants } from '../../api/tenants'
import { listUnits } from '../../api/units'
import { getDashboardSummary } from '../../api/dashboard'

import Card from '../../components/ui/Card'
import Modal from '../../components/ui/Modal'

import TenantForm from '../../components/forms/TenantForm'
import UnitForm from '../../components/forms/UnitForm'
import WaterBillForm from '../../components/forms/WaterBillForm'

import { formatMoney } from '../../components/utils/format'


// =====================================================
// CURRENT BILLING PERIOD (AFRICA/NAIROBI)
// =====================================================

function getCurrentBillingPeriod() {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'Africa/Nairobi',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(new Date())

  const year = parts.find(
    (part) => part.type === 'year'
  ).value

  const month = parts.find(
    (part) => part.type === 'month'
  ).value

  return `${year}-${month}`
}

function getBillingPeriodOptions(monthsBack = 12) {
  const now = new Date()

  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'Africa/Nairobi',
    year: 'numeric',
    month: 'numeric',
  }).formatToParts(now)

  const year = Number(
    parts.find((p) => p.type === 'year').value
  )

  const month = Number(
    parts.find((p) => p.type === 'month').value
  )

  return Array.from({ length: monthsBack + 1 }, (_, index) => {
    const date = new Date(
      Date.UTC(year, month - 1 - index, 1)
    )

    const value = [
      date.getUTCFullYear(),
      String(date.getUTCMonth() + 1).padStart(2, '0'),
    ].join('-')

    const label = new Intl.DateTimeFormat('en', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(date)

    return { value, label }
  })
}

export default function Dashboard() {

  // =====================================================
  // STATE
  // =====================================================

  const [open, setOpen] = useState({
    tenant: false,
    unit: false
  })

  const [billingPeriod, setBillingPeriod] = useState(
    getCurrentBillingPeriod()
  )

  const [tenantId, setTenantId] = useState('')

  const billingPeriodOptions = getBillingPeriodOptions(12)

  // =====================================================
  // DATA
  // =====================================================

  const {
    data: tenants = [],
  } = useQuery({
    queryKey: ['tenants'],
    queryFn: listTenants,
  })

  const {
    data: units = [],
  } = useQuery({
    queryKey: ['units'],
    queryFn: listUnits,
  })

  const {
    data: summary,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: [
      'dashboard-summary',
      billingPeriod,
      tenantId,
    ],

    queryFn: () =>
      getDashboardSummary({
        billingPeriod,
        tenantId,
      }),
  })


  // =====================================================
  // LOADING / ERROR STATES
  // =====================================================

  if (isLoading || !summary) {
    return (
      <div className="text-gray-500">
        Loading dashboard...
      </div>
    )
  }

  if (isError) {
    return (
      <div className="text-red-600">
        Failed to load dashboard:
        {' '}
        {error?.message || 'Unknown error'}
      </div>
    )
  }


  // =====================================================
  // SAFE ACCESS
  // =====================================================

  const rent = summary.rent ?? {}
  const water = summary.water ?? {}

  const rentBills = summary.rentBills ?? {}
  const waterBills = summary.waterBills ?? {}

  const paymentsReceived =
    summary.paymentsReceived ?? {}

  const allocationsCreated =
    summary.allocationsCreated ?? {}

  const totalOutstandingReceivables =
    summary.totalOutstandingReceivables ?? {}


  // =====================================================
  // UNITS
  // =====================================================

  const totalUnits = units.length

  const occupiedUnits = Array.isArray(units)
    ? units.filter((unit) =>
        Array.isArray(unit.leases) &&
        unit.leases.some(
          (lease) => lease.status === 'active'
        )
      ).length
    : 0

  const vacantUnits = totalUnits - occupiedUnits

  const occupancyRate =
    totalUnits > 0
      ? Math.round(
          (occupiedUnits / totalUnits) * 100
        )
      : 0


  // =====================================================
  // FINANCIALS
  // =====================================================

  const periodOutstanding =
    summary.periodOutstanding ??
    (
      (rent.outstanding ?? 0) +
      (water.outstanding ?? 0)
    )

  const totalOutstanding =
    totalOutstandingReceivables.total ?? 0

  const totalBilled =
    (rent.billed ?? 0) +
    (water.billed ?? 0)

  const totalPaymentsReceived =
    paymentsReceived.total ?? 0

  const rentAllocated =
    allocationsCreated.rent ?? 0

  const waterAllocated =
    allocationsCreated.water ?? 0

  const totalAllocated =
    allocationsCreated.total ??
    (rentAllocated + waterAllocated)


  // =====================================================
  // RENDER
  // =====================================================

  return (
    <div className="space-y-6">

      {/* ================================================
          DASHBOARD FILTERS
      ================================================ */}

      <div className="flex flex-wrap items-end gap-4">

        {/* BILLING PERIOD */}

        <div>
          <label
            htmlFor="billingPeriod"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Billing Period
          </label>

          <select
            id="billingPeriod"
            value={billingPeriod}
            onChange={(e) =>
              setBillingPeriod(e.target.value)
            }
          className="border border-gray-300 rounded-md px-3 py-2 min-w-48"
          >
            {billingPeriodOptions.map((period) => (
              <option
                key={period.value}
                value={period.value}
              >
                {period.label}
              </option>
            ))}
          </select>
        </div>


        {/* TENANT FILTER */}

        <div>
          <label
            htmlFor="tenantFilter"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Tenant
          </label>

          <select
            id="tenantFilter"
            value={tenantId}
            onChange={(e) =>
              setTenantId(e.target.value)
            }
            className="border border-gray-300 rounded-md px-3 py-2 min-w-48"
          >
            <option value="">
              All Tenants
            </option>

            {tenants.map((tenant) => (
              <option
                key={tenant.id}
                value={tenant.id}
              >
                {tenant.name}
              </option>
            ))}
          </select>

        </div>

        <div className="flex gap-3">
          <button
            className="bg-gray-200 text-black px-4 py-2 rounded"
            onClick={() =>
              setOpen((o) => ({
                ...o,
                tenant: true,
              }))
            }
          >
            Add tenant
          </button>

          <button
            className="bg-gray-200 text-black px-4 py-2 rounded"
            onClick={() =>
              setOpen((o) => ({
                ...o,
                unit: true,
              }))
            }
          >
            Add unit
          </button>
        </div>

      </div>


      {/* ================================================
          KPI CARDS
      ================================================ */}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">

        <Card title="Total Tenants">
          <div className="text-2xl font-semibold">
            {tenants.length}
          </div>
        </Card>


        <Card title="Total Units">
          <div className="text-2xl font-semibold">
            {totalUnits}
          </div>
        </Card>


        <Card title="Occupied Units">
          <div className="text-2xl font-semibold">
            {occupiedUnits}
          </div>

          <div className="text-sm text-gray-500">
            {occupancyRate}% occupancy
          </div>
        </Card>


        <Card title="Vacant Units">
          <div className="text-2xl font-semibold text-yellow-600">
            {vacantUnits}
          </div>
        </Card>


        <Card title="Payments Received">
          <div className="text-2xl font-semibold text-blue-600">
            {formatMoney(totalPaymentsReceived)}
          </div>

          <div className="text-sm text-gray-500">
            Based on payment date
          </div>
        </Card>


        <Card title="Period Outstanding">
          <div className="text-2xl font-semibold text-red-600">
            {formatMoney(periodOutstanding)}
          </div>

          <div className="text-sm text-gray-500">
            Selected billing period
          </div>
        </Card>


        <Card title="Total Outstanding Receivables">
          <div className="text-2xl font-semibold text-red-600">
            {formatMoney(totalOutstanding)}
          </div>

          <div className="text-sm text-gray-500">
            All billing periods
          </div>
        </Card>


        <Card title="Total Billed">
          <div className="text-2xl font-semibold">
            {formatMoney(totalBilled)}
          </div>

          <div className="text-sm text-gray-500">
            Selected billing period
          </div>
        </Card>

      </div>


      {/* ================================================
          BILLING BREAKDOWN
      ================================================ */}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

        <Card title="Rent Billing">
          <div className="space-y-2">

            <div className="flex justify-between">
              <span className="text-gray-500">
                Billed
              </span>

              <span className="font-semibold">
                {formatMoney(rent.billed ?? 0)}
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-gray-500">
                Outstanding
              </span>

              <span className="font-semibold text-red-600">
                {formatMoney(rent.outstanding ?? 0)}
              </span>
            </div>

          </div>
        </Card>


        <Card title="Water Billing">
          <div className="space-y-2">

            <div className="flex justify-between">
              <span className="text-gray-500">
                Billed
              </span>

              <span className="font-semibold">
                {formatMoney(water.billed ?? 0)}
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-gray-500">
                Outstanding
              </span>

              <span className="font-semibold text-red-600">
                {formatMoney(water.outstanding ?? 0)}
              </span>
            </div>

          </div>
        </Card>

      </div>


      {/* ================================================
          ALLOCATION BREAKDOWN
      ================================================ */}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

        <Card title="Rent Allocated">
          <div className="text-2xl font-semibold">
            {formatMoney(rentAllocated)}
          </div>

          <div className="text-sm text-gray-500">
            Allocations created in selected period
          </div>
        </Card>


        <Card title="Water Allocated">
          <div className="text-2xl font-semibold">
            {formatMoney(waterAllocated)}
          </div>

          <div className="text-sm text-gray-500">
            Allocations created in selected period
          </div>
        </Card>


        <Card title="Total Allocated">
          <div className="text-2xl font-semibold">
            {formatMoney(totalAllocated)}
          </div>

          <div className="text-sm text-gray-500">
            Rent and water allocations
          </div>
        </Card>

      </div>


      {/* ================================================
          RENT STATUS
      ================================================ */}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">

        <Card title="Rent Paid">
          <div className="text-green-600 text-2xl">
            {rentBills.fullyPaid ?? 0}
          </div>
        </Card>

        <Card title="Partial">
          <div className="text-yellow-600 text-2xl">
            {rentBills.partiallyPaid ?? 0}
          </div>
        </Card>

        <Card title="Unpaid">
          <div className="text-orange-600 text-2xl">
            {rentBills.unpaid ?? 0}
          </div>
        </Card>

        <Card title="Overdue">
          <div className="text-red-600 text-2xl">
            {rentBills.overdue ?? 0}
          </div>
        </Card>

      </div>


      {/* ================================================
          WATER STATUS
      ================================================ */}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">

        <Card title="Water Paid">
          <div className="text-green-600 text-2xl">
            {waterBills.fullyPaid ?? 0}
          </div>
        </Card>

        <Card title="Partial">
          <div className="text-yellow-600 text-2xl">
            {waterBills.partiallyPaid ?? 0}
          </div>
        </Card>

        <Card title="Unpaid">
          <div className="text-orange-600 text-2xl">
            {waterBills.unpaid ?? 0}
          </div>
        </Card>

        <Card title="Overdue">
          <div className="text-red-600 text-2xl">
            {waterBills.overdue ?? 0}
          </div>
        </Card>

      </div>


      {/* ================================================
          MODALS
      ================================================ */}

      <Modal
        title="Add Tenant"
        open={open.tenant}
        onClose={() =>
          setOpen((o) => ({
            ...o,
            tenant: false,
          }))
        }
      >
        <TenantForm
          onClose={() =>
            setOpen((o) => ({
              ...o,
              tenant: false,
            }))
          }
        />
      </Modal>


      <Modal
        title="Add Unit"
        open={open.unit}
        onClose={() =>
          setOpen((o) => ({
            ...o,
            unit: false,
          }))
        }
      >
        <UnitForm
          onClose={() =>
            setOpen((o) => ({
              ...o,
              unit: false,
            }))
          }
        />
      </Modal>

    </div>
  )
}
