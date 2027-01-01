import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore, ROLE_HOME } from '../../store'
const demoLogin = 'http://127.0.0.1:5184/login'
const isDemo = import.meta.env.VITE_HMS_DEMO === '1'
const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)

export default function LoginPage() {
  const { login, isLoading, error, isAuthenticated, user, clearError } = useAuthStore()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const demoOnly = !isDemo && email.trim().toLowerCase().endsWith('@demo.invalid')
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
    if (demoOnly || !validate()) return
    const ok = await login(email, password)
    if (ok) {
      const fresh = useAuthStore.getState().user
      if (fresh) navigate(ROLE_HOME[fresh.role], { replace: true })
    }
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
              {isDemo && <div className="alert alert-info">Local demo · Use synthetic information only. Data resets on restart.</div>}
              <p className="text-muted fs-14">Enter your email and password</p>
            </div>

            {demoOnly && (
              <div role="alert" className="alert alert-info">
                This account only works in the local demo.{' '}
                {isLocal && <a className="alert-link" href={demoLogin}>Open local demo</a>}
              </div>
            )}

            {!demoOnly && error && (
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

              <button type="submit" className="btn btn-primary w-100 btn-lg fw-semibold" disabled={isLoading || demoOnly}>
                {isLoading
                  ? <><span className="spinner-border spinner-border-sm me-2"></span>Signing in...</>
                  : <><i className="ti ti-login me-2"></i>Sign In</>
                }
              </button>
            </form>
            <Link to="/forgot-password" className="d-block text-center mt-3">Forgot password?</Link>

          </div>
        </div>
      </div>
    </div>
  )
}
