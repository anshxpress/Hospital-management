import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import api from '@/utils/axiosInstance'

type Medicine = { medicine_id:number, medicine_name:string, generic_name?:string, dosage_forms?:string, manufacturer?:string }
type Batch = Medicine & { batch_id:number, batch_number:string, expiry:string, days_left:number, quantity_available:number, quantity_total:number, selling_price?:string,rack_location?:string }
type Movement = { medicine_name:string, batch_number:string, id:number, quantity_delta:number, reason:string, created_at:string, recorded_by:number }
const base = '/api/medicines'

export default function Inventory() {
  const {pathname} = useLocation()
  const catalog = pathname.endsWith('/medicines')
  const alerts = pathname.endsWith('/alerts')
  const [medicines,setMedicines] = useState<Medicine[]>([])
  const [batches,setBatches] = useState<Batch[]>([])
  const [moves,setMoves] = useState<Movement[]>([])
  const [edit,setEdit] = useState<Medicine>()
  const [batch,setBatch] = useState<Batch>()
  const [search,setSearch] = useState('')
  const [error,setError] = useState('')
  const [failed,setFailed] = useState(false)
  const [busy,setBusy] = useState(true)
  const [notice,setNotice] = useState('')

  async function load() {
    setBusy(true)
    setFailed(false)
    try {
      const [list,stock,history] = await Promise.all([api.get(base),api.get(base+'/batches'),api.get(base+'/movements')])
      setMedicines(list.data.data)
      setBatches(stock.data.data)
      setMoves(history.data.data)
    } catch { setFailed(true) }
    finally { setBusy(false) }
  }
  useEffect(() => { load() }, [])

  async function save(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = Object.fromEntries(new FormData(form))
    setError('')
    setNotice('')
    setBusy(true)
    try {
      if (catalog) {
        if (edit) await api.put(base+'/editMedicine/'+edit.medicine_id,data)
        else await api.post(base,data)
      } else if (batch) {
        await api.post(base+'/batches/'+batch.batch_id+'/adjust',{
          reason:data.reason,quantity_delta:Number(data.quantity_delta),expected_quantity:batch.quantity_available
        })
      } else await api.post(base+'/batches',data)
      form.reset()
      setEdit(undefined)
      setBatch(undefined)
      setNotice(catalog ? 'Medicine saved.' : batch ? 'Adjustment recorded.' : 'Batch received.')
      await load()
    } catch (e:any) {
      setError(e.response?.data?.message || 'Could not save. Check stock before retrying.')
      setBusy(false)
    }
  }

  async function setPrice(row:Batch) {
    const amount=prompt('Final selling price per unit for '+row.medicine_name+' / '+row.batch_number+' (Rs.)',row.selling_price || '')
    if(amount===null) return
    if(!/^(0|[1-9]\d{0,7})(\.\d{1,2})?$/.test(amount.trim())) {setError('Enter a price with up to two decimal places.');return}
    setBusy(true)
    setError('')
    try {
      await api.put(base+'/editMedicineBatch/'+row.batch_id,{selling_price:amount.trim()})
      await load()
    } catch {setError('Unable to update price.');setBusy(false)}
  }

  async function archive(row:Medicine) {
    if (!confirm('Archive '+row.medicine_name+'?')) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await api.delete(base+'/deleteMedicine/'+row.medicine_id)
      setEdit(undefined)
      await load()
    } catch (e:any) { setError(e.response?.data?.message || 'Unable to archive.'); setBusy(false) }
  }

  const match = (s:string) => s.toLowerCase().includes(search.trim().toLowerCase())
  const list = medicines.filter(m => match(m.medicine_name+' '+(m.generic_name || '')))
  const stock = batches.filter(b => match(b.medicine_name+' '+b.batch_number) &&
    (!alerts || b.quantity_available <= 10 || b.days_left <= 30))

  return <div className="content">
    <div className="d-flex justify-content-between flex-wrap gap-2 mb-4">
      <h2>{catalog ? 'Medicines' : alerts ? 'Stock alerts' : 'Batch inventory'}</h2>
      <nav className="d-flex gap-3"><Link to="/pharmacy/medicines">Medicines</Link><Link to="/pharmacy/stock">Stock</Link><Link to="/pharmacy/alerts">Alerts</Link></nav>
    </div>
    {failed && <div role="alert" className="alert alert-danger">Unable to load inventory. <button className="btn btn-link" onClick={load}>Retry</button></div>}
    {error && <div role="alert" className="alert alert-danger">{error} <button className="btn btn-link" onClick={() => {setBatch(undefined);setError('');load()}}>Refresh</button></div>}
    {notice && !failed && <p role="status" className="alert alert-success">{notice}</p>}
    {!failed && !alerts && <form className="card card-body" onSubmit={save} key={edit?.medicine_id || batch?.batch_id || 0}>
      <h4 className="mb-3">{catalog ? edit ? 'Edit medicine' : 'Add medicine' : batch ? 'Adjust '+batch.medicine_name+' / '+batch.batch_number : 'Receive batch'}</h4>
      <fieldset disabled={busy} className="row g-3 align-items-end">
        {catalog ? <>
          <label className="col-md-3">Medicine name<input name="medicine_name" className="form-control" required maxLength={150} defaultValue={edit?.medicine_name} /></label>
          <label className="col-md-3">Generic name<input name="generic_name" className="form-control" maxLength={150} defaultValue={edit?.generic_name} /></label>
          <label className="col-md-3">Form and strength<input name="dosage_forms" className="form-control" maxLength={150} defaultValue={edit?.dosage_forms} /></label>
          <label className="col-md-3">Manufacturer<input name="manufacturer" className="form-control" maxLength={150} defaultValue={edit?.manufacturer} /></label>
        </> : batch ? <>
          <label className="col-md-4">Quantity change (signed)<input name="quantity_delta" className="form-control" type="number" required min={-batch.quantity_available} max={batch.quantity_total-batch.quantity_available} /></label>
          <label className="col-md-5">Reason<input name="reason" className="form-control" required maxLength={200} /></label>
        </> : <>
          <label className="col-md-3">Medicine<select className="form-select" required name="medicine_id"><option value="">Select medicine</option>{medicines.map(m=><option key={m.medicine_id} value={m.medicine_id}>{m.medicine_name} {m.dosage_forms}</option>)}</select></label>
          <label className="col-md-2">Batch number<input className="form-control" required name="batch_number" maxLength={80} /></label>
          <label className="col-md-2">Expiry date<input className="form-control" required name="expiry_date" type="date" /></label>
          <label className="col-md-2">Quantity<input className="form-control" required name="quantity_total" min="1" type="number" /></label>
          <label className="col-md-3">Final unit price (Rs.)<input className="form-control" type="number" step="0.01" min={0} name="selling_price"/></label>
          <label className="col-md-3">Rack<input className="form-control" name="rack_location" maxLength={100} /></label>
        </>}
        <div className="col-auto"><button className="btn btn-primary">{catalog ? 'Save medicine' : batch ? 'Record adjustment' : 'Receive stock'}</button>
          {(batch || edit) && <button type="button" className="btn btn-link" onClick={()=>{setBatch(undefined);setEdit(undefined)}}>Cancel</button>}
        </div>
      </fieldset>
    </form>}
    {!failed && <div className="card card-body">
      {alerts && <p>Showing batches with 10 or fewer units or expiring within 30 days, including expired stock.</p>}
      <label className="mb-3">Search inventory<input className="form-control" type="search" value={search} onChange={e=>setSearch(e.target.value)} /></label>
      {busy ? <p>Loading…</p> : <div className="table-responsive">
        {catalog ? <table className="table"><thead><tr><th>Medicine</th><th>Generic</th><th>Form</th><th>Manufacturer</th><th>Actions</th></tr></thead>
          <tbody>{list.map(m=><tr key={m.medicine_id}><td>{m.medicine_name}</td><td>{m.generic_name}</td><td>{m.dosage_forms}</td><td>{m.manufacturer}</td>
            <td><button className="btn btn-sm btn-light" onClick={()=>setEdit(m)}>Edit</button> <button className="btn btn-sm btn-outline-danger" onClick={()=>archive(m)}>Archive</button></td></tr>)}</tbody>
        </table> : <table className="table"><thead><tr><th>Medicine</th><th>Batch</th><th>Expiry</th><th>Unit price</th><th>Rack</th><th>Remaining / received</th><th>Action</th></tr></thead>
          <tbody>{stock.map(b=><tr key={b.batch_id}><td>{b.medicine_name} {b.dosage_forms}</td><td>{b.batch_number}</td>
            <td>{b.expiry} {b.days_left<=30 && <span className="text-danger">{b.days_left<=0?'Expired':'Expiring soon'}</span>}</td>
            <td>{b.selling_price!=null?'Rs. '+b.selling_price:'Unpriced'} {!alerts && <button className="btn btn-sm btn-link" onClick={()=>setPrice(b)}>Edit price</button>}</td>
            <td>{b.rack_location}</td><td>{b.quantity_available} / {b.quantity_total} {b.quantity_available<=10 && <span className="text-warning">Low</span>}</td>
            <td>{alerts ? <Link to="/pharmacy/stock">View stock</Link> : <button className="btn btn-sm btn-outline-primary" onClick={()=>setBatch(b)}>Adjust</button>}</td></tr>)}</tbody>
        </table>}
        {!(catalog ? list : stock).length && <p>No matching {alerts ? 'alerts' : 'records'}.</p>}
      </div>}
    </div>}
    {!failed && !catalog && !alerts && !!moves.length && <div className="card card-body table-responsive">
      <h4 className="mb-3">Recent stock movements</h4>
      <table className="table"><thead><tr><th>Recorded</th><th>Medicine</th><th>Batch</th><th>Change</th><th>Reason</th><th>User ID</th></tr></thead>
        <tbody>{moves.map(m=><tr key={m.id}><td>{new Date(m.created_at).toLocaleString()}</td><td>{m.medicine_name}</td><td>{m.batch_number}</td><td>{m.quantity_delta}</td><td>{m.reason}</td><td>{m.recorded_by}</td></tr>)}</tbody>
      </table>
    </div>}
  </div>
}
