import { useAuth } from '../../auth/auth.context'

export default function Header() {
  const { user, logout } = useAuth()

  return (
    <header className="bg-white border-b px-6 py-3 flex items-center justify-between">
      
      {/* Left side */}
      <div className="font-semibold"></div>

      {/* Right side */}
      <div className="flex items-center gap-4">

        <div className="text-sm text-right">
          <div className="font-medium">
            {user?.email}
          </div>

          <div className="text-gray-500 capitalize">
            {user?.role}
          </div>
        </div>

        <button
          onClick={logout}
          className="px-3 py-2 text-sm border rounded"
        >
          Logout
        </button>

      </div>
    </header>
  )
}