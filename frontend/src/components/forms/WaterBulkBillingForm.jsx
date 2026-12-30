
import { useState } from 'react'

import {
  useQuery,
} from '@tanstack/react-query'

import {
  createWaterBills,
  getWaterRate,
  LatestUnitReading,
} from '../../api/waterBills'

import { listUnits } from '../../api/units'


// =====================================================
// BILLING ROW
// =====================================================

function BillingRow({
  row,
  index,
  units,
  updateRow,
  removeRow,
}) {

  const { data: unitData, isLoading } = useQuery({
    queryKey: [
      'unit-reading',
      row.unitId,
    ],

    queryFn: () =>
      LatestUnitReading(Number(row.unitId)),

    enabled: !!row.unitId,
  })

  const previousReading =
    unitData?.previousReading ?? 0

  const currentReading =
    Number(row.currentReading)

  const readingInvalid =
    row.currentReading !== '' &&
    (
      !Number.isFinite(currentReading) ||
      currentReading < previousReading
    )

  return (
    <tr className="border-t">

      {/* UNIT */}
      <td className="p-2">

        <select
          value={row.unitId}
          onChange={(e) =>
            updateRow(
              index,
              'unitId',
              e.target.value
            )
          }
          className="border p-2 w-full rounded"
        >
          <option value="">
            Select unit
          </option>

          {units.map((u) => (
            <option
              key={u.id}
              value={u.id}
            >
              {u.unitNumber}
            </option>
          ))}
        </select>

        {row.unitId && (
          <p className="text-xs text-gray-500 mt-1">
            {isLoading
              ? 'Loading tenant...'
              : unitData?.tenant?.name || 'Vacant'}
          </p>
        )}

      </td>


      {/* PREVIOUS READING */}
      <td className="p-2">

        <input
          type="number"
          readOnly
          value={
            row.unitId && !isLoading
              ? previousReading
              : ''
          }
          className="border p-2 w-full rounded bg-gray-100"
          placeholder="Previous"
        />

      </td>


      {/* CURRENT READING */}
      <td className="p-2">

        <input
          type="number"
          min={previousReading}
          step="any"
          value={row.currentReading}
          onChange={(e) =>
            updateRow(
              index,
              'currentReading',
              e.target.value
            )
          }
          placeholder="Current reading"
          className="border p-2 w-full rounded"
        />

        {readingInvalid && (
          <p className="text-xs text-red-600 mt-1">
            Cannot be lower than previous reading.
          </p>
        )}

      </td>


      {/* ACTIONS */}
      <td className="p-2">

        <button
          type="button"
          onClick={() => removeRow(index)}
          className="text-red-600 hover:underline"
        >
          Remove
        </button>

      </td>

    </tr>
  )
}



// =====================================================
// MAIN FORM
// =====================================================

export default function WaterBulkBillingForm({
  onClose,
  onSuccess,
}) {

  const [rows, setRows] = useState([
    {
      unitId: '',
      currentReading: '',
    },
  ])

  const [dueDate, setDueDate] = useState('')
  const [billingCycle, setBillingCycle] = useState('')

  const [loading, setLoading] = useState(false)


  // =====================================================
  // GENERATE BILLING CYCLES
  // =====================================================

  const billingCycles = Array.from(
    { length: 12 },
    (_, index) => {

      const date = new Date()

      date.setDate(1)
      date.setMonth(date.getMonth() - index)

      const value = [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, '0'),
      ].join('-')

      const label = date.toLocaleString('en-US', {
        month: 'long',
        year: 'numeric',
      })

      return {
        value,
        label,
      }
    }
  )


  // =====================================================
  // FETCH UNITS
  // =====================================================

  const {
    data: units = [],
    isLoading: unitsLoading,
  } = useQuery({
    queryKey: ['units'],
    queryFn: listUnits,
  })


  // =====================================================
  // FETCH WATER RATE
  // =====================================================

  const { data: rateData } = useQuery({
    queryKey: ['water-rate'],
    queryFn: getWaterRate,
  })

  const rate = rateData?.rate ?? 350


  // =====================================================
  // GRID HANDLERS
  // =====================================================

  const updateRow = (index, field, value) => {

    setRows((prev) =>
      prev.map((row, i) =>
        i === index
          ? { ...row, [field]: value }
          : row
      )
    )
  }


  const addRow = () => {

    setRows((prev) => [
      ...prev,
      {
        unitId: '',
        currentReading: '',
      },
    ])
  }


  const removeRow = (index) => {

    setRows((prev) =>
      prev.filter((_, i) => i !== index)
    )
  }


  // =====================================================
  // VALIDATION
  // =====================================================

  const isValid = () => {

    if (
      !dueDate ||
      !billingCycle ||
      rows.length === 0
    ) {
      return false
    }

    const selectedUnits = rows.map(
      (r) => r.unitId
    )

    // Reject duplicate units
    if (
      selectedUnits.some((id) => !id) ||
      new Set(selectedUnits).size !== selectedUnits.length
    ) {
      return false
    }

    return rows.every((r) => {

      if (
        r.currentReading === '' ||
        !Number.isFinite(Number(r.currentReading)) ||
        Number(r.currentReading) < 0
      ) {
        return false
      }

      return true
    })
  }


  // =====================================================
  // SUBMIT
  // =====================================================

  const handleSubmit = async () => {

    if (!isValid()) {
      alert('Please complete all fields correctly.')
      return
    }

    try {

      setLoading(true)


      // Verify latest readings before submission

      const readingChecks = await Promise.all(
        rows.map((row) =>
          LatestUnitReading(
            Number(row.unitId)
          )
        )
      )


      for (let i = 0; i < rows.length; i++) {

        const previousReading =
          readingChecks[i]?.previousReading ?? 0

        const currentReading =
          Number(rows[i].currentReading)

        if (
          currentReading < previousReading
        ) {
          throw new Error(
            `Current reading for unit ${
              rows[i].unitId
            } cannot be lower than previous reading (${previousReading}).`
          )
        }
      }


      // Prepare bulk payload

      const payload = rows.map((r) => ({

        unitId: Number(r.unitId),

        currentReading: Number(
          r.currentReading
        ),

        dueDate: new Date(
          `${dueDate}T00:00:00.000Z`
        ).toISOString(),

        billingCycle,

      }))


      await createWaterBills(payload)

      onSuccess?.()
      onClose?.()

    } catch (err) {

      console.error(err)

      alert(
        err?.response?.data?.error ||
        err?.message ||
        'Failed to generate water bills.'
      )

    } finally {

      setLoading(false)

    }
  }



  // =====================================================
  // UI
  // =====================================================

  return (

    <div className="space-y-4">


      {/* HEADER */}

      <div className="flex justify-between items-center">

        <h2 className="font-semibold">
          Bulk Water Billing
        </h2>

        <button
          type="button"
          onClick={addRow}
          className="bg-black text-white px-3 py-1 rounded"
        >
          + Add Row
        </button>

      </div>


      {/* BILLING CYCLE */}

      <div>

        <label className="text-sm font-medium">
          Billing Cycle
        </label>

        <select
          value={billingCycle}
          onChange={(e) =>
            setBillingCycle(e.target.value)
          }
          className="w-full border p-2 rounded"
        >

          <option value="" disabled>
            Select billing cycle
          </option>

          {billingCycles.map((cycle) => (

            <option
              key={cycle.value}
              value={cycle.value}
            >
              {cycle.label}
            </option>

          ))}

        </select>

        <p className="text-xs text-gray-500 mt-1">
          Month whose water consumption is being billed.
        </p>

      </div>


      {/* DUE DATE */}

      <div>

        <label className="text-sm font-medium">
          Due Date
        </label>

        <input
          type="date"
          value={dueDate}
          onChange={(e) =>
            setDueDate(e.target.value)
          }
          className="w-full border p-2 rounded"
        />

      </div>


      {/* WATER RATE */}

      <div className="bg-gray-100 p-3 rounded flex justify-between items-center">

        <span className="font-medium">
          Water Rate
        </span>

        <span className="text-green-700 font-bold">
          {rate} per unit
        </span>

      </div>


      {/* GRID TABLE */}

      <div className="border rounded overflow-x-auto">

        <table className="w-full text-sm">

          <thead className="bg-gray-100">

            <tr>

              <th className="p-2 text-left">
                Unit
              </th>

              <th className="p-2 text-left">
                Previous Reading
              </th>

              <th className="p-2 text-left">
                Current Reading
              </th>

              <th className="p-2 text-left">
                Actions
              </th>

            </tr>

          </thead>

          <tbody>

            {rows.map((row, index) => (

              <BillingRow
                key={index}
                row={row}
                index={index}
                units={units}
                updateRow={updateRow}
                removeRow={removeRow}
              />

            ))}

          </tbody>

        </table>


        {unitsLoading && (
          <p className="p-3 text-sm text-gray-500">
            Loading units...
          </p>
        )}

      </div>


      {/* FOOTER */}

      <div className="flex justify-end gap-3">

        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          className="px-4 py-2 border rounded"
        >
          Cancel
        </button>

        <button
          type="button"
          onClick={handleSubmit}
          disabled={!isValid() || loading}
          className="bg-green-600 text-white px-4 py-2 rounded disabled:opacity-50"
        >
          {loading
            ? 'Processing...'
            : 'Generate Bills'}
        </button>

      </div>

    </div>
  )
}
