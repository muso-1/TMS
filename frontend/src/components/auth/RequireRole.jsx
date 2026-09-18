import {
  Navigate,
  Outlet,
} from 'react-router-dom'

import {
  useAuth,
} from '../../auth/auth.context'


export default function RequireRole({
  role,
  children,
}) {

  const {
    user,
    isAuthenticated,
    loading,
  } = useAuth()


  if (loading) {
    return (
      <div>
        Loading...
      </div>
    )
  }


  if (!isAuthenticated || !user) {
    return (
      <Navigate
        to="/login"
        replace
      />
    )
  }


  if (user.role !== role) {
    return (
      <Navigate
        to="/landlord/dashboard"
        replace
      />
    )
  }


  return children ?? <Outlet />
}