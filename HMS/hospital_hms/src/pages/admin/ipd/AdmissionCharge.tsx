import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import api from '@/utils/axiosInstance'
import toast from 'react-hot-toast'

type Admission = {
  admission_id: number
  patient_name: string
  doctor_name: string
  doctor_id: number
  status: string
}

export default function AdmissionCharge({ kind }: { kind: 'treatment' | 'service' }) {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [rows, setRows] = useState<Admission[]>([])
  const [id, setId] = useState(params.get('admission') || '')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const current = rows.find(row => String(row.admission_id) === id)
  const service = kind === 'service'

  const [retry,setRetry] = useState(0)
  useEffect(() => {
    setLoading(true)
    setError("")
    api.get<Admission[]>('/api/ipd/list')
      .then(({ data }) => setRows(data.filter(row => row.status === 'ADMITTED')))
      .catch(() => setError('Unable to load active admissions.'))
      .finally(() => setLoading(false))
  }, [retry])

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!current || saving) return
    const form = new FormData(event.currentTarget)
    const common = { admission_id: current.admission_id, doctor_id: current.doctor_id }
    const body = service ? {
      ...common, service_id: Number(form.get('code')), service_name: form.get('name'),
      quantity: Number(form.get('quantity')), total_amount: form.get('amount'), service_date: form.get('date')
    } : {
      ...common, treatment_name: form.get('name'), treatment_date: form.get('date'),
      cost: form.get('amount'), notes: form.get('notes')
    }
    setSaving(true)
    setError('')
    try {
      await api.post('/api/ipd/add-' + kind, body)
      toast.success(service ? 'Service recorded' : 'Treatment recorded')
      navigate('/admin/ipd/' + current.admission_id)
    } catch (err: any) {
      setError(err.response?.data?.message || 'Could not save this entry.')
    } finally {
      setSaving(false)
    }
  }

  return <div className="content">
    <h2 className="mb-3">{service ? 'Record service' : 'Record treatment'}</h2>
    <form className="card card-body col-xl-8" onSubmit={save}>
      {error && <div role="alert" className="alert alert-danger">{error} {!rows.length && <button className="btn btn-link" type="button" onClick={()=>setRetry(n=>n+1)}>Retry</button>}</div>}
      <label className="form-label mb-3">Active admission
        <select className="form-select" required value={id} onChange={e => setId(e.target.value)}>
          <option value="">{loading ? 'Loading…' : rows.length ? 'Select admission' : 'No active admissions'}</option>
          {rows.map(row => <option key={row.admission_id} value={row.admission_id}>
            #{row.admission_id} · {row.patient_name} · {row.doctor_name}
          </option>)}
        </select>
      </label>
      <fieldset disabled={!current || saving} key={id} className="row g-3">
        <label className="col-sm-8">{service ? 'Service' : 'Treatment'} name
          <input className="form-control" name="name" required maxLength={150} />
        </label>
        <label className="col-sm-4">Date<input className="form-control" type="date" name="date" required /></label>
        {service && <>
          <label className="col-sm-4">Service ID<input className="form-control" type="number" min="1" name="code" required /></label>
          <label className="col-sm-4">Quantity<input className="form-control" type="number" min="1" defaultValue="1" name="quantity" required /></label>
        </>}
        <label className="col-sm-4">Total charge<input className="form-control" name="amount" type="number" min="0" step="0.01" required /></label>
        {!service && <label>Notes<textarea className="form-control" name="notes" /></label>}
        <div><button className="btn btn-primary" disabled={!current || saving}>{saving ? 'Saving…' : 'Save ' + kind}</button></div>
      </fieldset>
      <Link className="mt-3" to="/admin/ipd/admissions">Back to admissions</Link>
    </form>
  </div>
}
