import api from '@/utils/axiosInstance'
import {base,useClinical,useSave,type Leave} from './clinical'

export default function LeaveRequests({today}:{today?:string}) {
  const admin=!today
  const {data,state,reload}=useClinical<Leave[]>('/leaves')
  const {busy,save,feedback}=useSave()
  function submit(e:React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form=e.currentTarget
    save(async()=>{
      await api.post(base+'/leaves',Object.fromEntries(new FormData(form)))
      form.reset()
      reload()
    },'Leave requested.')
  }
  function decide(row:Leave,status:string) {
    if (!confirm('Set leave for '+row.doctor+' from '+row.start_date+' to '+row.end_date+' to '+status+'?')) return
    save(async()=>{await api.put(base+'/leaves/'+row.id,{status});reload()},'Leave updated.')
  }
  return <div className={admin?'content':''}>
    {admin && <h2 className="mb-4">Doctor leave requests</h2>}
    {!admin && <form className="card card-body" onSubmit={submit}>
      <fieldset disabled={busy} className="row g-3 align-items-end">
        <label className="col-md-3">Start date<input type="date" name="start_date" className="form-control" required min={today} /></label>
        <label className="col-md-3">End date<input type="date" name="end_date" className="form-control" required min={today} /></label>
        <label className="col-md-4">Reason<input className="form-control" name="reason" required maxLength={500} /></label>
        <div className="col-auto"><button className="btn btn-primary">Request leave</button></div>
      </fieldset>
    </form>}
    {feedback}{state}
    <div className="card card-body table-responsive">
      {data && !data.length && <p>No leave requests.</p>}
      {!!data?.length && <table className="table align-middle">
        <thead><tr><th>Doctor</th><th>Dates</th><th>Reason</th><th>Status</th><th>Decision</th></tr></thead>
        <tbody>{data.map(row=><tr key={row.id}>
          <td>{row.doctor}</td><td>{row.start_date} to {row.end_date}</td><td>{row.reason}</td><td>{row.status}</td>
          <td>{row.status==='Pending' && admin ? <>
            <button className="btn btn-sm btn-primary" disabled={busy} onClick={()=>decide(row,'Approved')}>Approve</button>
            <button className="btn btn-sm btn-light" disabled={busy} onClick={()=>decide(row,'Declined')}>Decline</button>
          </> : ((row.status==='Approved' && admin) || row.status==='Pending') &&
            <button className="btn btn-sm btn-light" disabled={busy} onClick={()=>decide(row,'Cancelled')}>Cancel leave</button>}</td>
        </tr>)}</tbody>
      </table>}
    </div>
  </div>
}
