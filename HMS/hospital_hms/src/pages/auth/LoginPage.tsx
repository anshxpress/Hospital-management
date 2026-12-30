import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore, ROLE_HOME, DEMO_CREDENTIALS } from '../../store'
import type { Role } from '../../types'

const demoRoles: { email: string; label: string; icon: string; color: string }[] = [
  { email: 'admin@hbi.com', label: 'Admin', icon: 'ti-shield-check', color: 'primary' },
  { email: 'doctor@hbi.com', label: 'Doctor', icon: 'ti-stethoscope', color: 'success' },
  { email: 'patient@hbi.com', label: 'Patient', icon: 'ti-user-heart', color: 'info' },
  { email: 'receptionist@hbi.com', label: 'Receptionist', icon: 'ti-headset', color: 'warning' },
  { email: 'pharmacy@hbi.com', label: 'Pharmacy', icon: 'ti-pill', color: 'danger' },
  { email: 'accountant@hbi.com', label: 'Accountant', icon: 'ti-calculator', color: 'secondary' },
  { email: 'lab@hbi.com', label: 'Lab Tech', icon: 'ti-microscope', color: 'teal' },
  { email: 'hr@hbi.com', label: 'HR Manager', icon: 'ti-users', color: 'indigo' },
  { email: 'insurance@hbi.com', label: 'Insurance', icon: 'ti-shield-half', color: 'orange' },
]

export default function LoginPage() {
  const { login, isLoading, error, isAuthenticated, user, clearError } = useAuthStore()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({})

  useEffect(() => {
    if (isAuthenticated && user) navigate(ROLE_HOME[user.role], { replace: true })
  }, [isAuthenticated, user, navigate])

  const validate = () => {
    const e: typeof fieldErrors = {}
    if (!email) e.email = 'Email is required'
    else if (!/\S+@\S+\.\S+/.test(email)) e.email = 'Enter a valid email'
    if (!password) e.password = 'Password is required'
    setFieldErrors(e)
    return !Object.keys(e).length
  }

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault()
    clearError()
    if (!validate()) return
    const ok = await login(email, password)
    if (ok) {
      const fresh = useAuthStore.getState().user
      if (fresh) navigate(ROLE_HOME[fresh.role], { replace: true })
    }
  }

  const fillDemo = (demoEmail: string) => {
    clearError(); setFieldErrors({})
    setEmail(demoEmail)
    setPassword(DEMO_CREDENTIALS[demoEmail].password)
  }

  return (
    <div className="main-wrapper" style={{ minHeight: '100vh', background: '#f1f5f9' }}>
      <div className="d-flex align-items-center justify-content-center min-vh-100 p-3">
        <div className="card shadow-lg border-0" style={{ width: '100%', maxWidth: 480, borderRadius: 16 }}>
          <div className="card-body p-4 p-md-5">

            {/* Logo */}
            <div className="text-center mb-4">
              <img src="/assets/img/logo.svg" alt="Hashedbit Innovations" style={{ maxHeight: 44 }} />
              <h3 className="fw-bold mt-3 mb-1">Sign In</h3>
              <p className="text-muted fs-14">Choose a role below or enter your credentials</p>
            </div>

            {/* Role grid */}
            <div className="mb-4">
              <p className="text-muted fw-semibold fs-12 text-uppercase letter-space mb-2">Quick Demo Login</p>
              <div className="row g-2">
                {demoRoles.map(r => (
                  <div key={r.email} className="col-4">
                    <button
                      type="button"
                      onClick={() => fillDemo(r.email)}
                      className="btn btn-sm w-100 d-flex flex-column align-items-center py-2 gap-1 border"
                      style={{
                        background: email === r.email ? '#3b82f6' : '#fff',
                        color: email === r.email ? '#fff' : '#374151',
                        borderColor: email === r.email ? '#3b82f6' : '#e5e7eb',
                        borderRadius: 10, fontSize: 11, transition: 'all .15s'
                      }}
                    >
                      <i className={`ti ${r.icon} fs-18`}></i>
                      {r.label}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {error && (
              <div className="alert alert-danger d-flex align-items-center py-2 mb-3">
                <i className="ti ti-alert-circle me-2"></i>
                <span className="fs-14">{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="mb-3">
                <label className="form-label fw-medium fs-14">Email <span className="text-danger">*</span></label>
                <div className="input-group">
                  <span className="input-group-text"><i className="ti ti-mail text-muted"></i></span>
                  <input type="email" className={`form-control ${fieldErrors.email ? 'is-invalid' : ''}`}
                    placeholder="your@email.com" value={email}
                    onChange={e => { setEmail(e.target.value); setFieldErrors(p => ({ ...p, email: undefined })) }} />
                  {fieldErrors.email && <div className="invalid-feedback">{fieldErrors.email}</div>}
                </div>
              </div>

              <div className="mb-4">
                <div className="d-flex justify-content-between mb-1">
                  <label className="form-label fw-medium fs-14 mb-0">Password <span className="text-danger">*</span></label>
                  <a href="#" className="text-primary fs-13">Forgot?</a>
                </div>
                <div className="input-group">
                  <span className="input-group-text"><i className="ti ti-lock text-muted"></i></span>
                  <input type={showPass ? 'text' : 'password'}
                    className={`form-control ${fieldErrors.password ? 'is-invalid' : ''}`}
                    placeholder="Password" value={password}
                    onChange={e => { setPassword(e.target.value); setFieldErrors(p => ({ ...p, password: undefined })) }} />
                  <button type="button" className="input-group-text border-0 bg-transparent" onClick={() => setShowPass(!showPass)}>
                    <i className={`ti ${showPass ? 'ti-eye-off' : 'ti-eye'} text-muted`}></i>
                  </button>
                  {fieldErrors.password && <div className="invalid-feedback">{fieldErrors.password}</div>}
                </div>
              </div>

              <button type="submit" className="btn btn-primary w-100 btn-lg fw-semibold" disabled={isLoading}>
                {isLoading
                  ? <><span className="spinner-border spinner-border-sm me-2"></span>Signing in...</>
                  : <><i className="ti ti-login me-2"></i>Sign In</>
                }
              </button>
            </form>

            {/* Credentials hint */}
            <div className="mt-4 p-3 bg-light rounded-3">
              <p className="fw-semibold fs-12 mb-2 text-uppercase text-muted">Demo Credentials</p>
              <div style={{ maxHeight: 180, overflowY: 'auto' }}>
                {demoRoles.map(r => (
                  <div key={r.email} className="d-flex justify-content-between align-items-center py-1 border-bottom">
                    <span className="badge bg-soft-primary text-primary fs-11">{r.label}</span>
                    <span className="font-monospace fs-11 text-muted">{DEMO_CREDENTIALS[r.email]?.password}</span>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  )
}
