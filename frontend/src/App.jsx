import { useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Sidebar from './components/layout/Sidebar'
import Header from './components/layout/Header'
import Dashboard from './pages/landlord/Dashboard'
import Tenants from './pages/landlord/Tenants'

import WaterBills from './pages/landlord/WaterBills'
import Rent from './pages/landlord/Rent'
import Maintenance from './pages/landlord/Maintenance'
import Payments from './pages/landlord/Payments'

import Login from './pages/Login'
import ProtectedRoute from './auth/ProtectedRoute'
import RequireRole from './components/auth/RequireRole'
import Users from './pages/admin/Users'
import ChangePassword from './pages/ChangePassword'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import Audit from './pages/admin/Audit'
import SystemConfig from './pages/admin/systemConfig'

// placeholders
import Reports from './pages/landlord/Reports'
import Caretakers from './pages/landlord/Caretakers'
import LeasesPage from './pages/landlord/Leases'
import './App.css'

function App() {
  const [count, setCount] = useState(0)

  return (
    <BrowserRouter>
      <div className="min-h-screen flex bg-gray-50">
        <Sidebar />
        <main className="flex-1">
          <Header />
          <div className="p-6">
            <Routes>

              {/* =====================================================
                  PUBLIC ROUTES
                  ===================================================== */}

              <Route
                path="/login"
                element={<Login />}
              />

              <Route
                path="/forgot-password"
                element={<ForgotPassword />}
              />

              <Route
                path="/reset-password/:token"
                element={<ResetPassword />}
              />


              {/* =====================================================
                  AUTHENTICATED / PROTECTED ROUTES
                  ===================================================== */}

              <Route element={<ProtectedRoute />}>

                {/* Root redirect */}

                <Route
                  path="/"
                  element={
                    <Navigate
                      to="/landlord/dashboard"
                      replace
                    />
                  }
                />


                {/* =================================================
                    LANDLORD ROUTES
                    ================================================= */}

                <Route
                  path="/landlord/dashboard"
                  element={<Dashboard />}
                />

                <Route
                  path="/landlord/tenants"
                  element={<Tenants />}
                />

                <Route
                  path="/landlord/water-bills"
                  element={<WaterBills />}
                />

                <Route
                  path="/landlord/rent"
                  element={<Rent />}
                />

                <Route
                  path="/landlord/maintenance"
                  element={<Maintenance />}
                />

                <Route
                  path="/landlord/payments"
                  element={<Payments />}
                />

                <Route
                  path="/landlord/reports"
                  element={<Reports />}
                />

                <Route
                  path="/landlord/caretakers"
                  element={<Caretakers />}
                />

                <Route
                  path="/landlord/leases"
                  element={<LeasesPage />}
                />


                {/* =================================================
                    ACCOUNT ROUTES
                    Available to every authenticated user
                    ================================================= */}

                <Route
                  path="/change-password"
                  element={<ChangePassword />}
                />


                {/* =================================================
                    ADMIN-ONLY ROUTES
                    ================================================= */}

                <Route element={<RequireRole role="admin" />}>

                  <Route
                    path="/admin/users"
                    element={<Users />}
                  />

                  <Route
                    path="/admin/audit"
                    element={<Audit />}
                  />

                  <Route
                    path="/admin/config"
                    element={<SystemConfig />}
                  />

                </Route>


                {/* =================================================
                    FUTURE CARETAKER / TENANT ROUTES
                    ================================================= */}

                {/*

                <Route
                  path="/caretaker/dashboard"
                  element={<CaretakerDashboard />}
                />

                <Route
                  path="/tenant/dashboard"
                  element={<TenantDashboard />}
                />

                */}

              </Route>

            </Routes>
          </div>
        </main>
      </div>
    </BrowserRouter>
  )
}

export default App
