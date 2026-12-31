
import { useEffect } from 'react'

import {
  NavLink,
} from 'react-router-dom'

import {
  useAuth,
} from '../../auth/auth.context'


const base =
  'block px-4 py-2 rounded hover:bg-gray-100'

const active =
  'bg-gray-200 font-semibold'


export default function Sidebar({ isOpen, onClose }) {

  const {
    user: currentUser,
  } = useAuth()

  const isAdmin =
    currentUser?.role === 'admin'


  // Close sidebar with Escape key
  useEffect(() => {

    function handleEscape(event) {

      if (event.key === 'Escape') {
        onClose()
      }

    }

    if (isOpen) {
      window.addEventListener('keydown', handleEscape)
    }

    return () => {
      window.removeEventListener('keydown', handleEscape)
    }

  }, [isOpen, onClose])


  return (

    <>

      {/* Backdrop */}
      {isOpen && (

        <div
          className="fixed inset-0 bg-black/40 z-40"
          onClick={onClose}
          aria-hidden="true"
        />

      )}


      {/* Navigation sidebar */}
      <aside
        id="app-sidebar"
        aria-label="Main navigation"
        aria-hidden={!isOpen}
        inert={!isOpen}
        className={`
          fixed inset-y-0 left-0 z-50
          w-64 max-w-[85vw]
          bg-white border-r shadow-xl
          overflow-y-auto
          transform transition-transform duration-300 ease-in-out
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >

        {/* Logo */}
        <div className="p-4 text-xl font-bold flex justify-between items-center">

          Menu

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="p-2 rounded hover:bg-gray-100"
          >
            ✕
          </button>

        </div>


        <nav className="p-2 space-y-1">

          <div className="px-4 text-xs uppercase text-gray-500">
            Landlord
          </div>


          <NavLink to="/landlord/dashboard" className={({ isActive }) => `${base} ${isActive ? active : ''}`} onClick={onClose}>
            Dashboard
          </NavLink>


          <NavLink to="/landlord/tenants" className={({ isActive }) => `${base} ${isActive ? active : ''}`} onClick={onClose}>
            Tenants
          </NavLink>


          <NavLink to="/landlord/leases" className={({ isActive }) => `${base} ${isActive ? active : ''}`} onClick={onClose}>
            Leases
          </NavLink>


          <NavLink to="/landlord/rent" className={({ isActive }) => `${base} ${isActive ? active : ''}`} onClick={onClose}>
            Rent Bills
          </NavLink>


          <NavLink to="/landlord/water-bills" className={({ isActive }) => `${base} ${isActive ? active : ''}`} onClick={onClose}>
            Water Bills
          </NavLink>


          <NavLink to="/landlord/maintenance" className={({ isActive }) => `${base} ${isActive ? active : ''}`} onClick={onClose}>
            Maintenance
          </NavLink>


          <NavLink to="/landlord/payments" className={({ isActive }) => `${base} ${isActive ? active : ''}`} onClick={onClose}>
            Payments
          </NavLink>


          <NavLink to="/landlord/reports" className={({ isActive }) => `${base} ${isActive ? active : ''}`} onClick={onClose}>
            Reports
          </NavLink>


          <NavLink to="/landlord/caretakers" className={({ isActive }) => `${base} ${isActive ? active : ''}`} onClick={onClose}>
            Caretakers
          </NavLink>


          {/* Administration */}
          {isAdmin && (

            <>
              <div className="px-4 pt-4 text-xs uppercase text-gray-500">
                Administration
              </div>


              <NavLink to="/admin/users" className={({ isActive }) => `${base} ${isActive ? active : ''}`} onClick={onClose}>
                Users
              </NavLink>


              <NavLink to="/admin/audit" className={({ isActive }) => `${base} ${isActive ? active : ''}`} onClick={onClose}>
                Logs
              </NavLink>


              <NavLink to="/admin/config" className={({ isActive }) => `${base} ${isActive ? active : ''}`} onClick={onClose}>
                Settings
              </NavLink>

            </>

          )}


          {/* Account */}
          <div className="px-4 pt-4 text-xs uppercase text-gray-500">
            Account
          </div>


          <NavLink to="/change-password" className={({ isActive }) => `${base} ${isActive ? active : ''}`} onClick={onClose}>
            Change Password
          </NavLink>

        </nav>

      </aside>

    </>

  )

}
