import { Navigate, Outlet } from 'react-router-dom'
import { useAuthStore, ROLE_HOME } from '../store'
import type { Role } from '../types'

interface Props { allowedRoles?: Role[] }

export default function ProtectedRoute({ allowedRoles }: Props) {
  const { user, isAuthenticated } = useAuthStore()
  if (!isAuthenticated || !user) return <Navigate to="/login" replace />
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to={ROLE_HOME[user.role]} replace />
  return <Outlet />
}
