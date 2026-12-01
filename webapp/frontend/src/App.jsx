import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './hooks/useAuth'

// Layouts
import AdminLayout from './components/layout/AdminLayout'
import ConductorLayout from './components/layout/ConductorLayout'
import CommuterLayout from './components/layout/CommuterLayout'

// Auth
import LoginPage from './pages/LoginPage'

// Admin pages
import DashboardPage from './pages/admin/DashboardPage'
import IncidentsPage from './pages/admin/IncidentsPage'
import FeedbackPage from './pages/admin/FeedbackPage'
import RouteHealthPage from './pages/admin/RouteHealthPage'
import UsersPage from './pages/admin/UsersPage'
import PassesPage from './pages/admin/PassesPage'
import LostFoundPage from './pages/admin/LostFoundPage'
import RoutesPage from './pages/admin/RoutesPage'
import AlertsPage from './pages/admin/AlertsPage'
import AuditLogPage from './pages/admin/AuditLogPage'

// Conductor pages
import ConductorDashboard from './pages/conductor/ConductorDashboard'
import IncidentReport from './pages/conductor/IncidentReport'
import FoundItemLog from './pages/conductor/FoundItemLog'

// Commuter pages
import CommuterDashboard from './pages/commuter/CommuterDashboard'
import GetPassPage from './pages/commuter/GetPassPage'
import ReportIssuePage from './pages/commuter/ReportIssuePage'
import FeedbackPageCommuter from './pages/commuter/FeedbackPage'
import LostFoundPageCommuter from './pages/commuter/LostFoundPage'
import SOSPage from './pages/commuter/SOSPage'
import MyPassesPage from './pages/commuter/MyPassesPage'

import Spinner from './components/ui/Spinner'

// Protected Route component
const ProtectedRoute = ({ children, role }) => {
  const { isAuthenticated, hasRole, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (role && !hasRole(role)) {
    return <Navigate to="/login" replace />
  }

  return children
}

// Root redirect based on role
const RootRedirect = () => {
  const { isAuthenticated, user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    )
  }

  if (!isAuthenticated) return <Navigate to="/login" replace />

  if (user?.role === 'ADMIN') return <Navigate to="/admin" replace />
  if (user?.role === 'CONDUCTOR') return <Navigate to="/conductor" replace />
  if (user?.role === 'STUDENT' || user?.role === 'COMMUTER') return <Navigate to="/commuter" replace />

  return <Navigate to="/login" replace />
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<LoginPage />} />

      {/* Admin routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute role="ADMIN">
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="incidents" element={<IncidentsPage />} />
        <Route path="feedback" element={<FeedbackPage />} />
        <Route path="route-health" element={<RouteHealthPage />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="passes" element={<PassesPage />} />
        <Route path="lost-found" element={<LostFoundPage />} />
        <Route path="routes" element={<RoutesPage />} />
        <Route path="alerts" element={<AlertsPage />} />
        <Route path="audit-log" element={<AuditLogPage />} />
      </Route>

      {/* Conductor routes */}
      <Route
        path="/conductor"
        element={
          <ProtectedRoute role="CONDUCTOR">
            <ConductorLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<ConductorDashboard />} />
        <Route path="report-incident" element={<IncidentReport />} />
        <Route path="found-item" element={<FoundItemLog />} />
      </Route>

      {/* Commuter routes */}
      <Route
        path="/commuter"
        element={
          <ProtectedRoute role={['STUDENT', 'COMMUTER']}>
            <CommuterLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<CommuterDashboard />} />
        <Route path="get-pass" element={<GetPassPage />} />
        <Route path="report-issue" element={<ReportIssuePage />} />
        <Route path="feedback" element={<FeedbackPageCommuter />} />
        <Route path="lost-found" element={<LostFoundPageCommuter />} />
        <Route path="sos" element={<SOSPage />} />
        <Route path="my-passes" element={<MyPassesPage />} />
      </Route>

      {/* Catch all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
