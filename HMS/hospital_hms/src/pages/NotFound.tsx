import { Link } from 'react-router-dom'
import { useAuthStore, ROLE_HOME } from '../store'

export default function NotFound() {
  const { user, isAuthenticated } = useAuthStore()
  const home = isAuthenticated && user ? ROLE_HOME[user.role] : '/login'
  return (
    <div className="main-wrapper">
      <div className="error-box d-flex align-items-center justify-content-center min-vh-100">
        <div className="text-center">
          <h1 className="display-1 fw-bold text-primary">404</h1>
          <h3 className="h2 mb-3 fw-bold">Page Not Found</h3>
          <p className="text-muted mb-4">The page you requested does not exist.</p>
          <Link to={home} className="btn btn-primary">
            <i className="ti ti-smart-home me-2"></i>Return to Dashboard
          </Link>
        </div>
      </div>
    </div>
  )
}
