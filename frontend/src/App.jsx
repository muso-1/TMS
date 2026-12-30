
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom'

import DashboardLayout from './components/layout/DashboardLayout'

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

import Reports from './pages/landlord/Reports'
import Caretakers from './pages/landlord/Caretakers'
import LeasesPage from './pages/landlord/Leases'

import './App.css'

function App() {

  return (

    <BrowserRouter>

      <Routes>

        {/* =====================================================
            PUBLIC ROUTES
            No sidebar or header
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
            AUTHENTICATED ROUTES
            ===================================================== */}

        <Route element={<ProtectedRoute />}>

          {/* Dashboard layout */}
          <Route element={<DashboardLayout />}>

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

        </Route>

      </Routes>

    </BrowserRouter>

  )

}

export default App
