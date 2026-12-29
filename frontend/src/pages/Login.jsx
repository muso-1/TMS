import {
  useState,
} from 'react'

import {
  useNavigate,
  useLocation,
  Link,
} from 'react-router-dom'

import {
  useAuth,
} from '../auth/auth.context'

export default function Login() {

  const navigate =
    useNavigate()

  const { login } =
    useAuth()

  const [email, setEmail] =
    useState('')

  const [password, setPassword] =
    useState('')

  const [error, setError] =
    useState('')

  const [loading, setLoading] =
    useState(false)

  const location = useLocation()

  const successMessage = location.state?.message

  async function handleSubmit(e) {

    e.preventDefault()

    setError('')
    setLoading(true)

    try {

      await login(
        email,
        password
      )

      navigate('/landlord/dashboard')

    } catch (error) {

      setError(
        error.response?.data?.message ||
        'Login failed'
      )

    } finally {

      setLoading(false)

    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center">

      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md space-y-4 rounded-xl bg-white p-8 shadow-md"
      >

        <h1 className="text-2xl font-bold text-slate-900">
          TMS Login
        </h1>

        {successMessage && (
          <div className="rounded-md bg-green-50 p-3 text-green-600">
            {successMessage}
          </div>
        )}

        {error && (
          <div className="rounded-md bg-red-50 p-3 text-red-600">
            {error}
          </div>
        )}

        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) =>
            setEmail(e.target.value)
          }
          required
          className="w-full rounded-md border border-slate-300 p-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) =>
            setPassword(e.target.value)
          }
          required
          className="w-full rounded-md border border-slate-300 p-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
        />

          <Link
            to="/forgot-password"
            className="text-sm text-blue-600 hover:underline"
          >
            Forgot Password?
          </Link>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-md bg-blue-600 p-2 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading
            ? 'Signing in...'
            : 'Sign in'}
        </button>

      </form>

    </div>
  )
}