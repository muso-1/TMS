import {
  useState,
} from 'react'

import {
  useNavigate,
} from 'react-router-dom'

import {
  useMutation,
} from '@tanstack/react-query'

import {
  changeOwnPassword,
} from '../api/users'

import {
  useAuth,
} from '../auth/auth.context'

import {
  getApiErrorMessage,
} from '../components/utils/apiError'


export default function ChangePassword() {

  const navigate = useNavigate()

  const {
    logout,
  } = useAuth()


  const [currentPassword, setCurrentPassword] =
    useState('')

  const [newPassword, setNewPassword] =
    useState('')

  const [confirmPassword, setConfirmPassword] =
    useState('')

  const [showCurrentPassword, setShowCurrentPassword] =
    useState(false)

  const [showNewPassword, setShowNewPassword] =
    useState(false)

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false)

  const [success, setSuccess] =
    useState('')

  const [error, setError] =
    useState('')


  const mutation =
    useMutation({

      mutationFn: () =>
        changeOwnPassword({
          currentPassword,
          newPassword,
        }),

      onSuccess: async () => {

        setSuccess(
          'Password changed successfully. For security, please sign in again.'
        )

        setError('')


        /*
         * The backend increments tokenVersion.
         *
         * Therefore the current access/refresh tokens
         * should no longer be considered valid.
         */
        await logout()


        navigate('/login', {
          replace: true,
        })
      },

      onError: (error) => {

        setSuccess('')

        setError(
          getApiErrorMessage(error)
        )
      },
    })


  function handleSubmit(event) {

    event.preventDefault()

    setError('')
    setSuccess('')


    if (!currentPassword) {
      setError('Please enter your current password.')
      return
    }


    if (!newPassword) {
      setError('Please enter a new password.')
      return
    }


    if (!confirmPassword) {
      setError('Please confirm your new password.')
      return
    }


    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.')
      return
    }


    if (newPassword === currentPassword) {
      setError(
        'Your new password must be different from your current password.'
      )
      return
    }


    mutation.mutate()
  }


  return (
    <div className="max-w-xl mx-auto">

      <div className="bg-white border rounded p-6">

        <div className="mb-6">

          <h1 className="text-xl font-semibold">
            Change Password
          </h1>

          <p className="text-sm text-gray-500 mt-1">
            Update your account password.
          </p>

        </div>


        {error && (
          <div className="mb-4 rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}


        {success && (
          <div className="mb-4 rounded border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
            {success}
          </div>
        )}


        <form
          onSubmit={handleSubmit}
          className="space-y-5"
        >

          {/* Current password */}

          <div>

            <label
              htmlFor="currentPassword"
              className="block text-sm font-medium mb-1"
            >
              Current password
            </label>

            <div className="relative">

              <input
                id="currentPassword"
                type={
                  showCurrentPassword
                    ? 'text'
                    : 'password'
                }
                value={currentPassword}
                onChange={(event) =>
                  setCurrentPassword(event.target.value)
                }
                className="w-full border rounded px-3 py-2 pr-20"
                autoComplete="current-password"
                disabled={mutation.isPending}
              />

              <button
                type="button"
                onClick={() =>
                  setShowCurrentPassword(
                    value => !value
                  )
                }
                className="absolute right-2 top-1/2 -translate-y-1/2 text-sm text-gray-500"
              >
                {showCurrentPassword
                  ? 'Hide'
                  : 'Show'}
              </button>

            </div>

          </div>


          {/* New password */}

          <div>

            <label
              htmlFor="newPassword"
              className="block text-sm font-medium mb-1"
            >
              New password
            </label>

            <div className="relative">

              <input
                id="newPassword"
                type={
                  showNewPassword
                    ? 'text'
                    : 'password'
                }
                value={newPassword}
                onChange={(event) =>
                  setNewPassword(event.target.value)
                }
                className="w-full border rounded px-3 py-2 pr-20"
                autoComplete="new-password"
                disabled={mutation.isPending}
              />

              <button
                type="button"
                onClick={() =>
                  setShowNewPassword(
                    value => !value
                  )
                }
                className="absolute right-2 top-1/2 -translate-y-1/2 text-sm text-gray-500"
              >
                {showNewPassword
                  ? 'Hide'
                  : 'Show'}
              </button>

            </div>

          </div>


          {/* Confirm password */}

          <div>

            <label
              htmlFor="confirmPassword"
              className="block text-sm font-medium mb-1"
            >
              Confirm new password
            </label>

            <div className="relative">

              <input
                id="confirmPassword"
                type={
                  showConfirmPassword
                    ? 'text'
                    : 'password'
                }
                value={confirmPassword}
                onChange={(event) =>
                  setConfirmPassword(event.target.value)
                }
                className="w-full border rounded px-3 py-2 pr-20"
                autoComplete="new-password"
                disabled={mutation.isPending}
              />

              <button
                type="button"
                onClick={() =>
                  setShowConfirmPassword(
                    value => !value
                  )
                }
                className="absolute right-2 top-1/2 -translate-y-1/2 text-sm text-gray-500"
              >
                {showConfirmPassword
                  ? 'Hide'
                  : 'Show'}
              </button>

            </div>

          </div>


          <button
            type="submit"
            disabled={mutation.isPending}
            className="w-full bg-black text-white rounded px-4 py-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {mutation.isPending
              ? 'Changing password...'
              : 'Change Password'}
          </button>

        </form>

      </div>

    </div>
  )
}
