import { useAuth } from '../context/AuthContext'

const ROLE_LEVELS = {
  'Viewer': 0,
  'Inventory Operator': 1,
  'Purchasing and Parts Manager': 2,
  'System Administrator': 3,
}

export function useRole() {
  const { profile } = useAuth()
  const role = profile?.role || 'Viewer'
  const level = ROLE_LEVELS[role] ?? 0

  return {
    role,
    isViewer:         level === 0,
    canEdit:          level >= 1,  // Inventory Operator+
    canManageVendors: level >= 2,  // Purchasing & Parts Manager+
    isAdmin:          level === 3, // System Administrator only
  }
}
