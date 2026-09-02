import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import AppShell from './components/AppShell'

import Login          from './pages/Login'
import Register       from './pages/Register'
import ResetPassword  from './pages/ResetPassword'
import Dashboard      from './pages/Dashboard'
import MasterInventory from './pages/MasterInventory'
import TransactionLog  from './pages/TransactionLog'
import CoresOverhaul   from './pages/CoresOverhaul'
import ReorderAlerts   from './pages/ReorderAlerts'
import VendorStock     from './pages/VendorStock'
import Profile         from './pages/Profile'
import UserManagement  from './pages/UserManagement'

function ProtectedShell({ children }) {
  return (
    <ProtectedRoute>
      <AppShell>{children}</AppShell>
    </ProtectedRoute>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login"          element={<Login />} />
          <Route path="/register"       element={<Register />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/dashboard"      element={<ProtectedShell><Dashboard /></ProtectedShell>} />
          <Route path="/inventory"      element={<ProtectedShell><MasterInventory /></ProtectedShell>} />
          <Route path="/transactions"   element={<ProtectedShell><TransactionLog /></ProtectedShell>} />
          <Route path="/cores"          element={<ProtectedShell><CoresOverhaul /></ProtectedShell>} />
          <Route path="/reorder"        element={<ProtectedShell><ReorderAlerts /></ProtectedShell>} />
          <Route path="/vendor"         element={<ProtectedShell><VendorStock /></ProtectedShell>} />
          <Route path="/profile"        element={<ProtectedShell><Profile /></ProtectedShell>} />
          <Route path="/users"          element={<ProtectedShell><UserManagement /></ProtectedShell>} />
          <Route path="*"               element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
