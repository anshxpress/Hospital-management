import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import api, { setSession } from '@/utils/axiosInstance'

export default function Recovery() {
  const location = useLocation()
  const reset = location.pathname === '/reset-password'
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function submit(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    if (reset && form.get('password') !== form.get('confirm')) return setError('Passwords do not match.')
    setBusy(true)
    setError('')
    try {
      const response = reset
        ? await api.post('/auth/reset-password',{token:location.hash.slice(1), password:form.get('password')})
        : await api.post('/auth/forgot-password',{email:form.get('email')})
      if (reset) {
        setSession(null)
        window.history.replaceState(null,'',location.pathname)
      }
      setMessage(response.data.message)
    } catch (e:any) {
      setError(e.response?.status === 503 ? 'Recovery email is unavailable. Contact your administrator.' :
        e.response?.data?.message || 'Unable to continue. Try again.')
    } finally { setBusy(false) }
  }

  return <main className="container py-5" style={{maxWidth:500}}>
    <div className="card card-body p-4">
      <h2 className="mb-3">{reset ? 'Choose a new password' : 'Recover your account'}</h2>
      {error && <p role="alert" className="text-danger">{error}</p>}
      {message ? <p role="status">{message}</p> : <form onSubmit={submit}>
        {reset ? <>
          <label className="mb-3 w-100">New password<input className="form-control" type="password" name="password" autoComplete="new-password" required minLength={12} /></label>
          <label className="mb-3 w-100">Confirm password<input className="form-control" type="password" name="confirm" autoComplete="new-password" required minLength={12} /></label>
          <p>Use at least 12 characters.</p>
        </> : <label className="mb-3 w-100">Account email<input className="form-control" type="email" autoComplete="email" name="email" required /></label>}
        <button className="btn btn-primary w-100" disabled={busy}>{reset ? 'Update password' : 'Send reset link'}</button>
      </form>}
      <Link className="mt-3" to="/login">Back to sign in</Link>
    </div>
  </main>
}
