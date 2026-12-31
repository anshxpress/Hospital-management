import { useEffect, useState } from 'react'
import DoctorLink from './DoctorLink'
import api from '@/utils/axiosInstance'

export type Account = { user_id: number, full_name: string, user_type: string, email: string }
type Person = { id: number, name: string, phone: string }

export default function PatientAccess({ account, close }: { account: Account, close: () => void }) {
  const [people, setPeople] = useState<Person[]>([])
  const [assigned, setAssigned] = useState<number[]>([])
  const [selected, setSelected] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(true)
  const url = '/users/' + account.user_id + '/patients'

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    Promise.all([api.get(url, { signal }), api.get('/api/patients', { signal })])
      .then(([access, list]) => {
        setPeople(list.data.data)
        setAssigned(access.data.data.map(Number))
      })
      .catch(() => { if (!signal.aborted) setError('Unable to load assignments.') })
      .finally(() => { if (!signal.aborted) setBusy(false) })
    return () => controller.abort()
  }, [url])

  async function change(person: Person, grant: boolean) {
    const action = grant ? 'Grant access to' : 'Remove access to'
    if (!window.confirm(action + ' patient #' + person.id + ' (' + person.name + ') for ' + account.email + '?')) return
    setBusy(true)
    setError('')
    try {
      const path = url + '/' + person.id
      if (grant) await api.put(path, {})
      else await api.delete(path)
      setAssigned(prev => grant ? [...prev, person.id] : prev.filter(id => id !== person.id))
      setSelected('')
    } catch {
      setError('Could not change access. Refresh before retrying.')
    } finally {
      setBusy(false)
    }
  }

  const current = people.find(row => String(row.id) === selected)
  return <section className="card card-body border mb-3">
    <div className="d-flex justify-content-between mb-2">
      <h5>Patient access · {account.full_name} ({account.user_type})</h5>
      <button className="btn-close" aria-label="Close access settings" onClick={close} />
    </div>
    <p>{account.email}</p>
    {account.user_type==='DOCTOR' && <DoctorLink userId={account.user_id} changed={()=>setAssigned([])} />}
    {error && <p role="alert" className="text-danger">{error}</p>}
    <div className="d-flex gap-2 mb-3">
      <select disabled={busy} aria-label="Patient to assign" className="form-select" value={selected} onChange={e => setSelected(e.target.value)}>
        <option value="">Select a patient</option>
        {people.filter(row => !assigned.includes(row.id)).map(row =>
          <option key={row.id} value={row.id}>#{row.id} · {row.name} · {row.phone}</option>)}
      </select>
      <button disabled={!current || busy} className="btn btn-primary text-nowrap" onClick={() => current && change(current, true)}>Grant access</button>
    </div>
    {people.filter(row => assigned.includes(row.id)).map(row =>
      <div key={row.id} className="d-flex justify-content-between py-1 align-items-center">
        <span>#{row.id} · {row.name}</span>
        <button disabled={busy} className="btn btn-sm btn-outline-danger" onClick={() => change(row, false)}>Remove access</button>
      </div>)}
    {!busy && !error && !assigned.length && <p className="text-muted mb-0">No patient records assigned.</p>}
  </section>
}
