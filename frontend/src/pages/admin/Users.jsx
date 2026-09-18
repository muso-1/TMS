import { useEffect, useMemo, useState } from 'react'
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import {
  getUsers,
  createUser,
  updateUser,
  resetUserPassword,
  deactivateUser,
} from '../../api/users'

import { useAuth } from '../../auth/auth.context'

import Card from '../../components/ui/Card'
import Modal from '../../components/ui/Modal'
import Table from '../../components/ui/Table'


function useDebounce(value, delay = 400) {
  const [debouncedValue, setDebouncedValue] =
    useState(value)

  useEffect(() => {
    const timer =
      setTimeout(() => {
        setDebouncedValue(value)
      }, delay)

    return () => clearTimeout(timer)
  }, [value, delay])

  return debouncedValue
}


function UserStatusBadge({ isActive }) {
  return (
    <span
      className={
        isActive
          ? 'inline-flex rounded-full bg-green-100 px-2 py-1 text-xs font-medium text-green-700'
          : 'inline-flex rounded-full bg-gray-100 px-2 py-1 text-xs font-medium text-gray-600'
      }
    >
      {isActive ? 'Active' : 'Inactive'}
    </span>
  )
}


function UserRoleBadge({ role }) {
  const labels = {
    admin: 'Admin',
    accountant: 'Accountant',
    user: 'User',
  }

  return (
    <span className="inline-flex rounded-full bg-blue-100 px-2 py-1 text-xs font-medium text-blue-700">
      {labels[role] || role}
    </span>
  )
}


function formatDate(date) {
  if (!date) return '—'

  return new Date(date).toLocaleDateString()
}


function getErrorMessage(
  error,
  fallback = 'Something went wrong.'
) {
  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  )
}


export default function Users() {
  const queryClient =
    useQueryClient()

  const {
    user: currentUser,
  } = useAuth()


  // --------------------------------------------------
  // Pagination / filtering
  // --------------------------------------------------

  const [page, setPage] =
    useState(1)

  const [pageSize, setPageSize] =
    useState(20)

  const [search, setSearch] =
    useState('')

  const [role, setRole] =
    useState('')

  const [isActive, setIsActive] =
    useState('')


  const debouncedSearch =
    useDebounce(search, 400)


  /*
   * Reset pagination only after the
   * debounced search/filter values change.
   *
   * This prevents page from being reset
   * on every individual keystroke.
   */
  useEffect(() => {
    setPage(1)
  }, [
    debouncedSearch,
    role,
    isActive,
    pageSize,
  ])


  const params = useMemo(
    () => ({
      page,
      pageSize,
      search:
        debouncedSearch || undefined,
      role:
        role || undefined,
      isActive:
        isActive || undefined,
    }),
    [
      page,
      pageSize,
      debouncedSearch,
      role,
      isActive,
    ]
  )


  // --------------------------------------------------
  // Modal state
  // --------------------------------------------------

  const [createOpen, setCreateOpen] =
    useState(false)

  const [editOpen, setEditOpen] =
    useState(false)

  const [resetOpen, setResetOpen] =
    useState(false)


  const [selectedUser, setSelectedUser] =
    useState(null)


  // --------------------------------------------------
  // Forms
  // --------------------------------------------------

  const [createForm, setCreateForm] =
    useState({
      name: '',
      email: '',
      password: '',
      role: 'user',
    })


  const [editForm, setEditForm] =
    useState({
      name: '',
      email: '',
      role: 'user',
      isActive: true,
    })


  const [resetForm, setResetForm] =
    useState({
      newPassword: '',
      confirmPassword: '',
    })


  // --------------------------------------------------
  // UI state
  // --------------------------------------------------

  const [showCreatePassword, setShowCreatePassword] =
    useState(false)

  const [showResetPassword, setShowResetPassword] =
    useState(false)

  const [showResetConfirmPassword, setShowResetConfirmPassword] =
    useState(false)


  const [formError, setFormError] =
    useState('')

  const [successMessage, setSuccessMessage] =
    useState('')

  const [openActionsId, setOpenActionsId] =
    useState(null)


  // --------------------------------------------------
  // Users query
  // --------------------------------------------------

  const {
    data,
    isLoading,
    isError,
    error,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ['users', params],
    queryFn: () => getUsers(params),
    placeholderData: previousData =>
      previousData,
  })


  const users =
    data?.data ||
    data?.users ||
    []


  const pagination =
    data?.pagination ||
    {}


  /*
   * Use the backend pagination value directly.
   */
  const totalPages =
    pagination.totalPages || 0


  // --------------------------------------------------
  // Success message
  // --------------------------------------------------

  useEffect(() => {
    if (!successMessage) {
      return
    }

    const timer =
      setTimeout(() => {
        setSuccessMessage('')
      }, 4000)

    return () => clearTimeout(timer)
  }, [successMessage])


  // --------------------------------------------------
  // Create user
  // --------------------------------------------------

  const createMutation =
    useMutation({
      mutationFn: createUser,

      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: ['users'],
        })

        setCreateOpen(false)

        setCreateForm({
          name: '',
          email: '',
          password: '',
          role: 'user',
        })

        setFormError('')

        setSuccessMessage(
          'User created successfully.'
        )
      },

      onError: error => {
        setFormError(
          getErrorMessage(
            error,
            'Unable to create user.'
          )
        )
      },
    })


  // --------------------------------------------------
  // Update user
  // --------------------------------------------------

  const updateMutation =
    useMutation({
      mutationFn: updateUser,

      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: ['users'],
        })

        setEditOpen(false)
        setSelectedUser(null)
        setFormError('')

        setSuccessMessage(
          'User updated successfully.'
        )
      },

      onError: error => {
        setFormError(
          getErrorMessage(
            error,
            'Unable to update user.'
          )
        )
      },
    })


  // --------------------------------------------------
  // Reset password
  // --------------------------------------------------

  const resetMutation =
    useMutation({
      mutationFn: ({
        id,
        data,
      }) =>
        resetUserPassword(id, data),

      onSuccess: () => {
        /*
         * Invalidate the users query so the
         * current user list is refreshed.
         */
        queryClient.invalidateQueries({
          queryKey: ['users'],
        })

        setResetOpen(false)
        setSelectedUser(null)

        setResetForm({
          newPassword: '',
          confirmPassword: '',
        })

        setFormError('')

        setSuccessMessage(
          'Password reset successfully.'
        )
      },

      onError: error => {
        setFormError(
          getErrorMessage(
            error,
            'Unable to reset password.'
          )
        )
      },
    })

  // --------------------------------------------------
  // Deactivate user
  // --------------------------------------------------

  const deactivateMutation = 
    useMutation({
      mutationFn: deactivateUser,

      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: ['users'],
        })
      },

      onError: (error) => {
        setFormError(
          error.response?.data?.message ||
          'Failed to deactivate user'
        )
      },
    })

  // --------------------------------------------------
  // Open edit modal
  // --------------------------------------------------

  function openEditModal(user) {
    setSelectedUser(user)

    setEditForm({
      name: user.name || '',
      email: user.email || '',
      role: user.role || 'user',
      isActive: user.isActive ?? true,
    })

    setFormError('')
    setEditOpen(true)
    setOpenActionsId(null)
  }


  // --------------------------------------------------
  // Open reset password modal
  // --------------------------------------------------

  function openResetModal(user) {
    setSelectedUser(user)

    setResetForm({
      newPassword: '',
      confirmPassword: '',
    })

    setFormError('')
    setResetOpen(true)
    setOpenActionsId(null)
  }


  // --------------------------------------------------
  // Create user
  // --------------------------------------------------

  function handleCreate(event) {
    event.preventDefault()

    setFormError('')

    if (!createForm.name.trim()) {
      setFormError(
        'Name is required.'
      )
      return
    }

    if (!createForm.email.trim()) {
      setFormError(
        'Email is required.'
      )
      return
    }

    if (!createForm.password) {
      setFormError(
        'Password is required.'
      )
      return
    }

    createMutation.mutate({
      name: createForm.name.trim(),
      email: createForm.email.trim(),
      password: createForm.password,
      role: createForm.role,
    })
  }


  // --------------------------------------------------
  // Update user
  // --------------------------------------------------

  function handleUpdate(event) {
    event.preventDefault()

    if (!selectedUser) {
      return
    }

    setFormError('')

    if (!editForm.name.trim()) {
      setFormError(
        'Name is required.'
      )
      return
    }

    if (!editForm.email.trim()) {
      setFormError(
        'Email is required.'
      )
      return
    }

    updateMutation.mutate({
      id: selectedUser.id,

      data: {
        name: editForm.name.trim(),
        email: editForm.email.trim(),
        role: editForm.role,
        isActive: editForm.isActive,
      },
    })
  }


  // --------------------------------------------------
  // Reset password
  // --------------------------------------------------

  function handleResetPassword(event) {
    event.preventDefault()

    if (!selectedUser) {
      return
    }

    setFormError('')

    if (!resetForm.newPassword) {
      setFormError(
        'New password is required.'
      )
      return
    }

    if (
      resetForm.newPassword !==
      resetForm.confirmPassword
    ) {
      setFormError(
        'Passwords do not match.'
      )
      return
    }

    resetMutation.mutate({
      id: selectedUser.id,

      data: {
        newPassword:
          resetForm.newPassword,
      },
    })
  }


  // --------------------------------------------------
  // Activate / deactivate user
  // --------------------------------------------------

  function handleToggleStatus(user) {
    setFormError('')

    if (user.isActive) {
      deactivateMutation.mutate(user.id)
    } else {
      updateMutation.mutate({
        id: user.id,
        data: {
          isActive: true,
        },
      })
    }

    setOpenActionsId(null)
  }


  // --------------------------------------------------
  // Table columns
  // --------------------------------------------------

  const columns = [
    {
      key: 'name',
      header: 'Name',

      cell: user => (
        <div className="font-medium">
          {user.name || '—'}

          {user.id === currentUser?.id && (
            <span className="ml-2 text-xs text-gray-500">
              (You)
            </span>
          )}
        </div>
      ),
    },

    {
      key: 'email',
      header: 'Email',
    },

    {
      key: 'role',
      header: 'Role',

      cell: user => (
        <UserRoleBadge
          role={user.role}
        />
      ),
    },

    {
      key: 'isActive',
      header: 'Status',

      cell: user => (
        <UserStatusBadge
          isActive={user.isActive}
        />
      ),
    },

    {
      key: 'createdAt',
      header: 'Created',

      cell: user =>
        formatDate(user.createdAt),
    },

    {
      key: 'actions',
      header: 'Actions',

      cell: user => (
        <div className="relative">
          <button
            type="button"
            className="rounded border px-3 py-1 text-sm hover:bg-gray-50"
            onClick={() =>
              setOpenActionsId(
                openActionsId === user.id
                  ? null
                  : user.id
              )
            }
          >
            Actions
          </button>

          {openActionsId === user.id && (
            <div className="absolute right-0 z-10 mt-1 w-40 rounded border bg-white shadow">
              <button
                type="button"
                className="block w-full px-3 py-2 text-left text-sm hover:bg-gray-50"
                onClick={() =>
                  openEditModal(user)
                }
              >
                Edit
              </button>

              <button
                type="button"
                className="block w-full px-3 py-2 text-left text-sm hover:bg-gray-50"
                onClick={() =>
                  openResetModal(user)
                }
              >
                Reset password
              </button>

              {user.id !== currentUser?.id && (
                <button
                  type="button"
                  className="block w-full px-3 py-2 text-left text-sm hover:bg-gray-50"
                  onClick={() =>
                    handleToggleStatus(user)
                  }
                >
                  {user.isActive
                    ? 'Deactivate'
                    : 'Activate'}
                </button>
              )}
            </div>
          )}
        </div>
      ),
    },
  ]


  // --------------------------------------------------
  // Render
  // --------------------------------------------------

  return (
    <div className="space-y-6">

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">
            Users
          </h1>

          <p className="text-sm text-gray-500">
            Manage system users, roles and access.
          </p>
        </div>

        <button
          type="button"
          className="rounded bg-black px-4 py-2 text-white hover:bg-gray-800"
          onClick={() => {
            setFormError('')
            setCreateOpen(true)
          }}
        >
          Add User
        </button>
      </div>


      {successMessage && (
        <div className="rounded border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {successMessage}
        </div>
      )}


      {formError && !createOpen && !editOpen && !resetOpen && (
        <div className="rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {formError}
        </div>
      )}


      <Card>
        <div className="grid gap-4 md:grid-cols-4">

          <div>
            <label className="mb-1 block text-sm font-medium">
              Search
            </label>

            <input
              type="search"
              value={search}
              onChange={event =>
                setSearch(
                  event.target.value
                )
              }
              placeholder="Search name or email..."
              className="w-full rounded border px-3 py-2"
            />
          </div>


          <div>
            <label className="mb-1 block text-sm font-medium">
              Role
            </label>

            <select
              value={role}
              onChange={event =>
                setRole(
                  event.target.value
                )
              }
              className="w-full rounded border px-3 py-2"
            >
              <option value="">
                All roles
              </option>

              <option value="admin">
                Admin
              </option>

              <option value="accountant">
                Accountant
              </option>

              <option value="user">
                User
              </option>
            </select>
          </div>


          <div>
            <label className="mb-1 block text-sm font-medium">
              Status
            </label>

            <select
              value={isActive}
              onChange={event =>
                setIsActive(
                  event.target.value
                )
              }
              className="w-full rounded border px-3 py-2"
            >
              <option value="">
                All statuses
              </option>

              <option value="true">
                Active
              </option>

              <option value="false">
                Inactive
              </option>
            </select>
          </div>


          <div>
            <label className="mb-1 block text-sm font-medium">
              Rows per page
            </label>

            <select
              value={pageSize}
              onChange={event =>
                setPageSize(
                  Number(event.target.value)
                )
              }
              className="w-full rounded border px-3 py-2"
            >
              <option value={10}>
                10
              </option>

              <option value={20}>
                20
              </option>

              <option value={50}>
                50
              </option>

              <option value={100}>
                100
              </option>
            </select>
          </div>

        </div>
      </Card>


      <div className="flex items-center justify-between">

        <div className="text-sm text-gray-500">
          {isFetching
            ? 'Updating...'
            : `${users.length} users`}
        </div>

      </div>


      {/* Users table / loading / error / empty states */}

      {isLoading ? (
        <div className="rounded border bg-white p-6 text-center text-gray-500">
          Loading users...
        </div>
      ) : isError ? (
        <div className="rounded border bg-white p-6 text-center">

          <p className="mb-3 text-sm text-red-600">
            {getErrorMessage(
              error,
              'Unable to load users.'
            )}
          </p>

          <button
            type="button"
            onClick={() => refetch()}
            className="rounded bg-black px-4 py-2 text-sm text-white hover:bg-gray-800"
          >
            Try Again
          </button>

        </div>
      ) : users.length === 0 ? (
        <div className="rounded border bg-white p-6 text-center">

          <p className="font-medium text-gray-700">
            No users found.
          </p>

          <p className="mt-1 text-sm text-gray-500">
            Try changing your search or filters.
          </p>

        </div>
      ) : (
        <Table
          columns={columns}
          data={users}
        />
      )}

      {/* Pagination */}

      {!isLoading &&
        !isError &&
        users.length > 0 &&
        totalPages > 1 && (
          <div className="flex items-center justify-between gap-4">

            {/* Previous */}

            <button
              type="button"
              disabled={page <= 1}
              onClick={() =>
                setPage(currentPage =>
                  Math.max(1, currentPage - 1)
                )
              }
              className="rounded border px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
            >
              Previous
            </button>


            {/* Page numbers */}

            <div className="flex items-center gap-1">

              {/* First page */}

              {page > 3 && (
                <>
                  <button
                    type="button"
                    onClick={() => setPage(1)}
                    className={
                      page === 1
                        ? 'rounded bg-black px-3 py-2 text-sm text-white'
                        : 'rounded border px-3 py-2 text-sm hover:bg-gray-50'
                    }
                  >
                    1
                  </button>

                  {page > 4 && (
                    <span className="px-2 text-gray-500">
                      ...
                    </span>
                  )}
                </>
              )}


              {/* Nearby pages */}

              {Array.from(
                { length: totalPages },
                (_, index) => index + 1
              )
                .filter(pageNumber => {
                  return (
                    pageNumber >=
                      Math.max(1, page - 2) &&
                    pageNumber <=
                      Math.min(
                        totalPages,
                        page + 2
                      )
                  )
                })
                .map(pageNumber => (
                  <button
                    key={pageNumber}
                    type="button"
                    onClick={() =>
                      setPage(pageNumber)
                    }
                    className={
                      page === pageNumber
                        ? 'rounded bg-black px-3 py-2 text-sm text-white'
                        : 'rounded border px-3 py-2 text-sm hover:bg-gray-50'
                    }
                  >
                    {pageNumber}
                  </button>
                ))}


              {/* Last page */}

              {page < totalPages - 2 && (
                <>
                  {page < totalPages - 3 && (
                    <span className="px-2 text-gray-500">
                      ...
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      setPage(totalPages)
                    }
                    className={
                      page === totalPages
                        ? 'rounded bg-black px-3 py-2 text-sm text-white'
                        : 'rounded border px-3 py-2 text-sm hover:bg-gray-50'
                    }
                  >
                    {totalPages}
                  </button>
                </>
              )}

            </div>


            {/* Next */}

            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() =>
                setPage(currentPage =>
                  Math.min(
                    totalPages,
                    currentPage + 1
                  )
                )
              }
              className="rounded border px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
            </button>

          </div>
        )}

      {/* Create User Modal */}

      <Modal
        title="Create User"
        open={createOpen}
        onClose={() => {
          if (
            !createMutation.isPending
          ) {
            setCreateOpen(false)
            setFormError('')
          }
        }}
      >
        <form
          onSubmit={handleCreate}
          className="space-y-4"
        >

          {formError && (
            <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {formError}
            </div>
          )}


          <div>
            <label className="mb-1 block text-sm font-medium">
              Name
            </label>

            <input
              value={createForm.name}
              onChange={event =>
                setCreateForm(form => ({
                  ...form,
                  name:
                    event.target.value,
                }))
              }
              className="w-full rounded border px-3 py-2"
            />
          </div>


          <div>
            <label className="mb-1 block text-sm font-medium">
              Email
            </label>

            <input
              type="email"
              value={createForm.email}
              onChange={event =>
                setCreateForm(form => ({
                  ...form,
                  email:
                    event.target.value,
                }))
              }
              className="w-full rounded border px-3 py-2"
            />
          </div>


          <div>
            <label className="mb-1 block text-sm font-medium">
              Password
            </label>

            <div className="flex">
              <input
                type={
                  showCreatePassword
                    ? 'text'
                    : 'password'
                }
                value={
                  createForm.password
                }
                onChange={event =>
                  setCreateForm(form => ({
                    ...form,
                    password:
                      event.target.value,
                  }))
                }
                className="w-full rounded-l border px-3 py-2"
              />

              <button
                type="button"
                onClick={() =>
                  setShowCreatePassword(
                    value => !value
                  )
                }
                className="rounded-r border border-l-0 px-3 text-sm"
              >
                {showCreatePassword
                  ? 'Hide'
                  : 'Show'}
              </button>
            </div>
          </div>


          <div>
            <label className="mb-1 block text-sm font-medium">
              Role
            </label>

            <select
              value={createForm.role}
              onChange={event =>
                setCreateForm(form => ({
                  ...form,
                  role:
                    event.target.value,
                }))
              }
              className="w-full rounded border px-3 py-2"
            >
              <option value="user">
                User
              </option>

              <option value="accountant">
                Accountant
              </option>

              <option value="admin">
                Admin
              </option>
            </select>
          </div>


          <div className="flex justify-end gap-2">

            <button
              type="button"
              onClick={() =>
                setCreateOpen(false)
              }
              disabled={
                createMutation.isPending
              }
              className="rounded border px-4 py-2 text-sm"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={
                createMutation.isPending
              }
              className="rounded bg-black px-4 py-2 text-sm text-white disabled:opacity-50"
            >
              {createMutation.isPending
                ? 'Creating...'
                : 'Create User'}
            </button>

          </div>

        </form>
      </Modal>


      {/* Edit User Modal */}

      <Modal
        title="Edit User"
        open={editOpen}
        onClose={() => {
          if (
            !updateMutation.isPending
          ) {
            setEditOpen(false)
            setFormError('')
          }
        }}
      >
        <form
          onSubmit={handleUpdate}
          className="space-y-4"
        >

          {formError && (
            <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {formError}
            </div>
          )}


          <div>
            <label className="mb-1 block text-sm font-medium">
              Name
            </label>

            <input
              value={editForm.name}
              onChange={event =>
                setEditForm(form => ({
                  ...form,
                  name:
                    event.target.value,
                }))
              }
              className="w-full rounded border px-3 py-2"
            />
          </div>


          <div>
            <label className="mb-1 block text-sm font-medium">
              Email
            </label>

            <input
              type="email"
              value={editForm.email}
              onChange={event =>
                setEditForm(form => ({
                  ...form,
                  email:
                    event.target.value,
                }))
              }
              className="w-full rounded border px-3 py-2"
            />
          </div>


          <div>
            <label className="mb-1 block text-sm font-medium">
              Role
            </label>

            <select
              value={editForm.role}
              onChange={event =>
                setEditForm(form => ({
                  ...form,
                  role:
                    event.target.value,
                }))
              }
              className="w-full rounded border px-3 py-2"
            >
              <option value="user">
                User
              </option>

              <option value="accountant">
                Accountant
              </option>

              <option value="admin">
                Admin
              </option>
            </select>
          </div>


          <div className="flex items-center gap-2">

            <input
              id="edit-user-active"
              type="checkbox"
              checked={
                editForm.isActive
              }
              onChange={event =>
                setEditForm(form => ({
                  ...form,
                  isActive:
                    event.target.checked,
                }))
              }
            />

            <label
              htmlFor="edit-user-active"
              className="text-sm"
            >
              Active
            </label>

          </div>


          <div className="flex justify-end gap-2">

            <button
              type="button"
              onClick={() =>
                setEditOpen(false)
              }
              disabled={
                updateMutation.isPending
              }
              className="rounded border px-4 py-2 text-sm"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={
                updateMutation.isPending
              }
              className="rounded bg-black px-4 py-2 text-sm text-white disabled:opacity-50"
            >
              {updateMutation.isPending
                ? 'Saving...'
                : 'Save Changes'}
            </button>

          </div>

        </form>
      </Modal>


      {/* Reset Password Modal */}

      <Modal
        title="Reset Password"
        open={resetOpen}
        onClose={() => {
          if (
            !resetMutation.isPending
          ) {
            setResetOpen(false)
            setFormError('')
          }
        }}
      >
        <form
          onSubmit={handleResetPassword}
          className="space-y-4"
        >

          {formError && (
            <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {formError}
            </div>
          )}


          <div>
            <label className="mb-1 block text-sm font-medium">
              New Password
            </label>

            <div className="flex">
              <input
                type={
                  showResetPassword
                    ? 'text'
                    : 'password'
                }
                value={
                  resetForm.newPassword
                }
                onChange={event =>
                  setResetForm(form => ({
                    ...form,
                    newPassword:
                      event.target.value,
                  }))
                }
                className="w-full rounded-l border px-3 py-2"
              />

              <button
                type="button"
                onClick={() =>
                  setShowResetPassword(
                    value => !value
                  )
                }
                className="rounded-r border border-l-0 px-3 text-sm"
              >
                {showResetPassword
                  ? 'Hide'
                  : 'Show'}
              </button>
            </div>
          </div>


          <div>
            <label className="mb-1 block text-sm font-medium">
              Confirm New Password
            </label>

            <div className="flex">
              <input
                type={
                  showResetConfirmPassword
                    ? 'text'
                    : 'password'
                }
                value={
                  resetForm.confirmPassword
                }
                onChange={event =>
                  setResetForm(form => ({
                    ...form,
                    confirmPassword:
                      event.target.value,
                  }))
                }
                className="w-full rounded-l border px-3 py-2"
              />

              <button
                type="button"
                onClick={() =>
                  setShowResetConfirmPassword(
                    value => !value
                  )
                }
                className="rounded-r border border-l-0 px-3 text-sm"
              >
                {showResetConfirmPassword
                  ? 'Hide'
                  : 'Show'}
              </button>
            </div>
          </div>


          <div className="flex justify-end gap-2">

            <button
              type="button"
              onClick={() =>
                setResetOpen(false)
              }
              disabled={
                resetMutation.isPending
              }
              className="rounded border px-4 py-2 text-sm"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={
                resetMutation.isPending
              }
              className="rounded bg-black px-4 py-2 text-sm text-white disabled:opacity-50"
            >
              {resetMutation.isPending
                ? 'Resetting...'
                : 'Reset Password'}
            </button>

          </div>

        </form>
      </Modal>

    </div>
  )
}
