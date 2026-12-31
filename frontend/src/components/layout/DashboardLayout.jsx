
import { useState } from 'react'

import { Outlet } from 'react-router-dom'

import Sidebar from './Sidebar'
import Header from './Header'

export default function DashboardLayout() {

  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (

    <div className="min-h-screen bg-gray-50">

      {/* Sidebar */}
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* Main content */}
      <main className="min-h-screen min-w-0">

        <Header
          onMenuClick={() => setSidebarOpen(true)}
        />

        <div className="p-4 md:p-6">
          <Outlet />
        </div>

      </main>

    </div>

  )

}
