import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '@/utils/axiosInstance'

type Stay = {
  admission_id: number
  patient_name: string
  doctor_name: string
  status: string
  room_number: string
  bed_number: string
  admission_date: string
  discharge_date?: string
  reason: string
  initial_deposit: string
  charges: { kind: string, name: string, amount: string, date: string }[]
}

export default function AdmissionDetails() {
  const { id } = useParams()
  const [stay, setStay] = useState<Stay>()
  const [error, setError] = useState('')
  const [retry,setRetry] = useState(0)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    setStay(undefined)
    setError('')
    api.get<Stay>('/api/ipd/' + id, { signal: controller.signal })
      .then(res => setStay(res.data))
      .catch(() => { if (!controller.signal.aborted) setError('Unable to load this admission.') })
    return () => controller.abort()
  }, [id,retry])

  async function discharge() {
    if (!stay || busy || !window.confirm('Discharge ' + stay.patient_name + ' and release bed ' + stay.bed_number + '?')) return
    setBusy(true)
    try {
      await api.post('/api/ipd/discharge', { admission_id: stay.admission_id })
      setStay({ ...stay, status: 'DISCHARGED' })
      setError('')
    } catch (e: any) {
      setError(e.response?.data?.message || 'Unable to discharge patient.')
    } finally {
      setBusy(false)
    }
  }

  return <div className="content">
    <Link to="/admin/ipd/admissions">Back to admissions</Link>
    {error && <div role="alert" className="alert alert-danger mt-3">{error} {!stay && <button className="btn btn-link" onClick={()=>setRetry(n=>n+1)}>Retry</button>}</div>}
    {!stay && !error && <p>Loading admission…</p>}
    {stay && <>
      <h2 className="my-3">{stay.patient_name} · Admission #{stay.admission_id}</h2>
      <div className="card card-body">
        <h5>{stay.status} · Room {stay.room_number} · Bed {stay.bed_number}</h5>
        <p>{stay.doctor_name} · Admitted {new Date(stay.admission_date).toLocaleDateString()}</p>
        <p>Reason for admission — {stay.reason || 'Unspecified'}</p>
        <p>Initial deposit — {stay.initial_deposit || '0.00'}</p>
        {stay.status === 'ADMITTED' && <div className="d-flex gap-2 flex-wrap">
          <Link className="btn btn-primary" to={'/admin/ipd/treatments?admission=' + id}>Record treatment</Link>
          <Link className="btn btn-outline-primary" to={'/admin/ipd/services?admission=' + id}>Record service</Link>
          <button disabled={busy} className="btn btn-outline-danger ms-auto" onClick={discharge}>Discharge patient</button>
        </div>}
      </div>
      <h4>Recorded charges</h4>
      <table className="table"><thead><tr><th>Date</th><th>Type</th><th>Name</th><th>Amount</th></tr></thead>
        <tbody>{stay.charges.map((row, i) => <tr key={i}>
          <td>{new Date(row.date).toLocaleDateString()}</td><td>{row.kind}</td><td>{row.name}</td><td>{row.amount}</td>
        </tr>)}</tbody>
      </table>
      {!stay.charges.length && <p>No treatments or services recorded.</p>}
    </>}
  </div>
}
