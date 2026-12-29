import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  getSystemConfigs,
  updateSystemConfig,
} from '../../api/config'

import Table from '../../components/ui/Table'
import Modal from '../../components/ui/Modal'


const CONFIG_LABELS = {
  WATER_DEFAULT_RATE: 'Water Default Rate',
}


export default function SystemConfig() {

  const queryClient = useQueryClient()

  const [editingConfig, setEditingConfig] = useState(null)
  const [value, setValue] = useState('')


  /*
   * --------------------------------------------------------------------------
   * Fetch system configuration
   * --------------------------------------------------------------------------
   */

  const {
    data: configs = [],
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['systemConfig'],
    queryFn: getSystemConfigs,
  })


  /*
   * --------------------------------------------------------------------------
   * Update system configuration
   * --------------------------------------------------------------------------
   */

  const updateMutation = useMutation({
    mutationFn: updateSystemConfig,

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['systemConfig'],
      })

      handleCloseModal()
    },
  })


  /*
   * --------------------------------------------------------------------------
   * Modal handlers
   * --------------------------------------------------------------------------
   */

  const handleEdit = (config) => {
    setEditingConfig(config)
    setValue(config.value)
  }


  const handleCloseModal = () => {
    setEditingConfig(null)
    setValue('')
    updateMutation.reset()
  }


  const handleSave = () => {

    if (!editingConfig) {
      return
    }

    updateMutation.mutate({
      key: editingConfig.key,
      value,
    })
  }


  /*
   * --------------------------------------------------------------------------
   * Table columns
   * --------------------------------------------------------------------------
   */

  const columns = [
    {
      key: 'key',
      header: 'Configuration',
      cell: (config) =>
        CONFIG_LABELS[config.key] ?? config.key,
    },

    {
      key: 'value',
      header: 'Value',
      cell: (config) => config.value,
    },

    {
      key: 'actions',
      header: 'Action',
      cell: (config) => (
        <button
          type="button"
          onClick={() => handleEdit(config)}
          className="text-sm font-medium text-blue-600 hover:text-blue-800"
        >
          Edit
        </button>
      ),
    },
  ]


  /*
   * --------------------------------------------------------------------------
   * Loading state
   * --------------------------------------------------------------------------
   */

  if (isLoading) {
    return (
      <div className="p-6">
        <p>Loading system configuration...</p>
      </div>
    )
  }


  /*
   * --------------------------------------------------------------------------
   * Error state
   * --------------------------------------------------------------------------
   */

  if (isError) {
    return (
      <div className="p-6">
        <p className="text-red-600">
          {error?.response?.data?.error ||
            'Failed to load system configuration'}
        </p>
      </div>
    )
  }


  /*
   * --------------------------------------------------------------------------
   * Page
   * --------------------------------------------------------------------------
   */

  return (
    <div className="p-6">

      <div className="mb-6">
        <h1 className="text-2xl font-semibold">
          System Configuration
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Manage system-wide configuration values.
        </p>
      </div>


      <Table
        columns={columns}
        data={configs}
        emptyMessage="No system configuration found."
      />


      {editingConfig && (
        <Modal
          open={true}
          onClose={handleCloseModal}
          title={`Edit ${
            CONFIG_LABELS[editingConfig.key] ??
            editingConfig.key
          }`}
        >

          <div className="space-y-4">

            <div>
              <label
                htmlFor="config-value"
                className="block text-sm font-medium text-gray-700"
              >
                Value
              </label>

              <input
                id="config-value"
                type="text"
                value={value}
                onChange={(event) =>
                  setValue(event.target.value)
                }
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>


            {updateMutation.isError && (
              <p className="text-sm text-red-600">
                {updateMutation.error?.response?.data?.error ||
                  'Failed to update system configuration'}
              </p>
            )}


            <div className="flex justify-end gap-3">

              <button
                type="button"
                onClick={handleCloseModal}
                disabled={updateMutation.isPending}
                className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleSave}
                disabled={
                  updateMutation.isPending ||
                  value.trim() === ''
                }
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {updateMutation.isPending
                  ? 'Saving...'
                  : 'Save'}
              </button>

            </div>

          </div>

        </Modal>
      )}

    </div>
  )
}

