
import { useAuth } from '../../auth/auth.context'

export default function Header({ onMenuClick }) {

  const { user, logout } = useAuth()

  return (

    <header className="bg-white border-b px-4 md:px-6 py-3 flex items-center justify-between">

      {/* Left side */}
      <div className="flex items-center gap-3">

        {/* Menu button */}
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          aria-controls="app-sidebar"
          className="p-2 rounded hover:bg-gray-100 transition"
        >

          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
            className="w-6 h-6"
          >

            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4 6h16M4 12h16M4 18h16"
            />

          </svg>

        </button>

        <h1 className="font-semibold text-gray-800">
          TMS
        </h1>

      </div>


      {/* Right side */}
      <div className="flex items-center gap-3 md:gap-4">

        <div className="text-sm text-right">

          <div className="font-medium">
            {user?.email}
          </div>

          <div className="text-gray-500 capitalize">
            {user?.role}
          </div>

        </div>


        <button
          type="button"
          onClick={logout}
          className="px-3 py-2 text-sm border rounded hover:bg-gray-100 transition"
        >
          Logout
        </button>

      </div>

    </header>

  )

}
