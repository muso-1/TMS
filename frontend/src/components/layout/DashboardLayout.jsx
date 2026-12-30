
import { Outlet } from 'react-router-dom'

import Sidebar from './Sidebar'
import Header from './Header'

export default function DashboardLayout() {

  return (

    <div className="min-h-screen flex bg-gray-50">

      <Sidebar />

      <main className="flex-1 min-w-0">

        <Header />

        <div className="p-6">
          <Outlet />
        </div>

      </main>

    </div>

  )
}
