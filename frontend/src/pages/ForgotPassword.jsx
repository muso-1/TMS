
import {
  useState,
} from 'react'

import {
  Link,
} from 'react-router-dom'

import {
  useMutation,
} from '@tanstack/react-query'

import {
  forgotPassword,
} from '../api/users'

import {
  getApiErrorMessage,
} from '../components/utils/apiError'


export default function ForgotPassword() {

  const [email, setEmail] = useState('')

  const [success, setSuccess] = useState('')

  const [error, setError] = useState('')


  const mutation = useMutation({

    mutationFn: () =>
      forgotPassword(email),

    onSuccess: (response) => {

      setError('')

      setSuccess(
        response.message ||
        'If an account exists with that email, a password reset link will be sent.'
      )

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

    if (!email.trim()) {

      setError('Please enter your email address.')

      return
    }

    mutation.mutate()

  }


  return (

    <div className="max-w-xl mx-auto">

      <div className="bg-white border rounded p-6">

        <div className="mb-6">

          <h1 className="text-xl font-semibold">
            Forgot Password?
          </h1>

          <p className="text-sm text-gray-500 mt-1">
            Enter your registered email address
            to receive a password reset link.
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

          <div>

            <label
              htmlFor="email"
              className="block text-sm font-medium mb-1"
            >
              Email address
            </label>

            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) =>
                setEmail(event.target.value)
              }
              className="w-full border rounded px-3 py-2"
              placeholder="Enter your registered email"
              autoComplete="email"
              required
              disabled={mutation.isPending}
            />

          </div>


          <button
            type="submit"
            disabled={mutation.isPending}
            className="w-full bg-black text-white rounded px-4 py-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >

            {mutation.isPending
              ? 'Sending...'
              : 'Send Reset Link'}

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
