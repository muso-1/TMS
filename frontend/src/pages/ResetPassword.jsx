
import {
  useState,
} from 'react'

import {
  useNavigate,
  useParams,
  Link,
} from 'react-router-dom'

import {
  useMutation,
} from '@tanstack/react-query'

import {
  resetPassword,
} from '../api/users'

import {
  getApiErrorMessage,
} from '../components/utils/apiError'


export default function ResetPassword() {

  const navigate = useNavigate()

  const { token } = useParams()


  const [newPassword, setNewPassword] =
    useState('')

  const [confirmPassword, setConfirmPassword] =
    useState('')


  const [showNewPassword, setShowNewPassword] =
    useState(false)

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false)


  const [error, setError] = useState('')


  const mutation = useMutation({

    mutationFn: () =>
      resetPassword({
        token,
        newPassword,
      }),

    onSuccess: () => {

      navigate('/login', {
        replace: true,

        state: {
          message:
            'Password reset successfully. Please sign in with your new password.',
        },
      })

    },

    onError: (error) => {

      setError(
        getApiErrorMessage(error)
      )

    },

  })


  function handleSubmit(event) {

    event.preventDefault()

    setError('')


    if (!token) {

      setError(
        'Invalid password reset link.'
      )

      return

    }


    if (!newPassword) {

      setError(
        'Please enter a new password.'
      )

      return

    }


    if (!confirmPassword) {

      setError(
        'Please confirm your new password.'
      )

      return

    }


    if (newPassword !== confirmPassword) {

      setError(
        'New passwords do not match.'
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
            Reset Password
          </h1>

          <p className="text-sm text-gray-500 mt-1">
            Enter a new password for your account.
          </p>

        </div>


        {error && (

          <div className="mb-4 rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">

            {error}

          </div>

        )}


        <form
          onSubmit={handleSubmit}
          className="space-y-5"
        >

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
              ? 'Resetting password...'
              : 'Reset Password'}

          </button>

        </form>


        <div className="mt-5 text-center">

          <Link
            to="/login"
            className="text-sm text-blue-600 hover:underline"
          >
            Back to Login
          </Link>

        </div>

      </div>

    </div>

  )

}
