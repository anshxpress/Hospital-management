import { Link, useLocation } from 'react-router-dom'
import { useAuthStore } from '../store'

export default function StarterPage() {
  const { pathname } = useLocation()
  const { user } = useAuthStore()
  const segment = pathname.split('/').filter(Boolean).pop() || 'page'
  const name = segment.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
  const base = user ? `/${user.role}/dashboard` : '/'

  return (
    <div className="content pb-0">
      <div className="page-breadcrumb mb-4">
        <h2 className="fw-bold mb-1">{name}</h2>
        <nav><ol className="breadcrumb mb-0">
          <li className="breadcrumb-item"><Link to={base}><i className="ti ti-smart-home"></i></Link></li>
          <li className="breadcrumb-item active">{name}</li>
        </ol></nav>
      </div>
      <div className="card text-center p-5">
        <div className="card-body">
          <span className="avatar-xl bg-soft-primary rounded-circle d-inline-flex align-items-center justify-content-center mb-4">
            <i className="ti ti-tools fs-36 text-primary"></i>
          </span>
          <h3 className="fw-bold mb-2">{name}</h3>
          <p className="text-muted mb-4 fs-15">This page is ready for development.<br/>Build your components and wire them in.</p>
          <div className="d-flex gap-2 justify-content-center">
            <button onClick={() => window.history.back()} className="btn btn-white">
              <i className="ti ti-arrow-left me-1"></i>Go Back
            </button>
            <Link to={base} className="btn btn-primary">
              <i className="ti ti-smart-home me-1"></i>Dashboard
            </Link>
          </div>
        </div>
      </div>
      <div className="footer text-center bg-white p-3 border-top mt-4">
        <p className="text-dark mb-0">2025 &copy; <a href="#" className="link-primary">Hashedbit Innovations</a>. All Rights Reserved.</p>
      </div>
    </div>
  )
}
