import { Link, useSearchParams } from 'react-router-dom'
import { createPortal, flushSync } from 'react-dom'
import { useState } from 'react'
import api from '@/utils/axiosInstance'
import ReportLink from '../lab/ReportLink'
import { base, timestamp, useClinical, useSave, type Note, type Order } from './clinical'

function Prescription({row}:{row:Note}) {
  return <section className="mt-3">
    <h5>Prescription {row.withdrawn_at && <span className="text-danger">Withdrawn</span>}</h5>
    {row.withdrawn_at && <p className="text-danger">{timestamp(row.withdrawn_at)} · {row.withdrawal_reason}</p>}
    {row.medicines.map((item,i)=><div className="border-top py-2" key={i}>
      <strong>{i+1}. {item.medicine}</strong>{item.units && <span> · Supply {item.units} units</span>}
      <div>{item.dose} · {item.route} · {item.frequency} · {item.duration}</div>
      {item.instructions && <div>{item.instructions}</div>}
    </div>)}
  </section>
}

function Entry({row,rxOnly}:{row:Note,rxOnly:boolean}) {
  const {busy,save,feedback}=useSave()
  const [current,setCurrent]=useState(row)
  const [action,setAction]=useState('')
  const url=base+'/visits/'+row.appointment_id
  function submit(e:React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const body=Object.fromEntries(new FormData(e.currentTarget))
    if (!confirm(action==='withdraw'?'Withdraw this prescription? This action is permanent.':'Append this note permanently?')) return
    save(async()=>{
      await api.post(url+'/'+action,body)
      const {data}=await api.get<{data:Note[]}>(base+'/records?patient='+row.patient_id)
      const updated=data.data.find(n=>n.appointment_id===row.appointment_id)
      if (updated) setCurrent(updated)
      setAction('')
    },action==='withdraw'?'Prescription withdrawn.':'Addendum saved.')
  }
  const [printRow,setPrintRow]=useState<Note>()
  function print() {
    save(async()=>{
      const {data}=await api.get<{data:Note[]}>(base+'/records?patient='+row.patient_id)
      const fresh=data.data.find(item=>item.appointment_id===row.appointment_id)
      if (!fresh || fresh.withdrawn_at) {
        if (fresh) setCurrent(fresh)
        throw new Error('Unavailable')
      }
      flushSync(()=>setPrintRow(fresh))
      try {window.print()} finally {setPrintRow(undefined)}
    },'Print requested.')
  }
  return <article className="card card-body">
    {printRow && createPortal(<div className="printing-prescription" style={{overflowWrap:'anywhere'}}>
      <h2>{printRow.patient} · #{printRow.patient_id}</h2>
      <p>Birth date {printRow.dob || 'unavailable'} · Visit #{printRow.appointment_id} · {printRow.date}</p>
      <Prescription row={printRow} />
      <p className="mt-4">Signed by {printRow.signed_name} · Registration {printRow.registration} · {timestamp(printRow.signed_at!)}</p>
    </div>,document.body)}
    <div style={{overflowWrap:'anywhere'}}>
      <h4>{row.patient} · #{row.patient_id}</h4>
      <p>Birth date {row.dob || 'unavailable'} · Visit #{row.appointment_id} · {row.date}</p>
      {!rxOnly && <div className="hide-on-rx">
        <div className="row g-3 mb-3">
          {([['complaint','Complaint'],['findings','Findings'],['diagnosis','Assessment'],['plan','Care plan']] as const).map(([key,label])=>
            <div className="col-md-6" key={key}><strong>{label}</strong><div style={{whiteSpace:'pre-wrap'}}>{row[key] || '—'}</div></div>)}
        </div>
        {row.follow_up && <p>Follow-up · {row.follow_up}</p>}
        {current.addenda.map((note,i)=><div className="border-start border-primary ps-2 my-2" key={i}>
          <strong>Addendum · {timestamp(note.created_at)}</strong><p style={{whiteSpace:'pre-wrap'}}>{note.note}</p></div>)}
      </div>}
      {!!row.medicines.length && <Prescription row={current} />}
      <div className="text-muted mt-3">Signed by {row.signed_name} · Registration {row.registration} · {timestamp(row.signed_at!)}</div>
    </div>
    <div className="d-flex flex-wrap gap-2 mt-3">
      {!rxOnly && !!row.own && <button className="btn btn-light" onClick={()=>setAction('addenda')}>Add correction</button>}
      {!!row.medicines.length && !current.withdrawn_at && <>
        <button className="btn btn-outline-primary" disabled={busy} onClick={print}>Print prescription</button>
        {!!row.own && <button className="btn btn-outline-danger" onClick={()=>setAction('withdraw')}>Withdraw prescription</button>}
      </>}
      <Link className="btn btn-link" to={'/doctor/lab?patient='+row.patient_id}>Lab orders</Link>
    </div>
    {feedback}
    {action && <form key={action} onSubmit={submit} className="mt-3">
      <label className="w-100">{action==='withdraw'?'Reason for withdrawal':'Addendum'}
        <textarea className="form-control" name={action==='withdraw'?'reason':'note'} required maxLength={action==='withdraw'?500:4000} />
      </label>
      <button disabled={busy} className="btn btn-primary mt-2">Confirm</button>
      <button type="button" className="btn btn-link mt-2" disabled={busy} onClick={()=>setAction('')}>Cancel</button>
    </form>}
  </article>
}

export function Records({rxOnly=false}:{rxOnly?:boolean}) {
  const [params]=useSearchParams()
  const patient=params.get('patient')
  const visit=params.get('visit')
  const {data,state}=useClinical<Note[]>('/records'+(patient?'?patient='+encodeURIComponent(patient):''))
  const [search,setSearch]=useState('')
  if(!data) return state
  const rows=data.filter(row=>(!visit || String(row.appointment_id)===visit) && (!rxOnly || row.medicines.length) &&
    [row.patient,row.patient_id,row.diagnosis,...row.medicines.map(i=>i.medicine)].join(' ').toLowerCase().includes(search.trim().toLowerCase()))
  return <>
    <style>{`
      .printing-prescription {display:none}
      @media print {
        body:has(.printing-prescription)>*:not(.printing-prescription) {display:none!important}
        body:has(.printing-prescription) {height:auto!important;overflow:visible!important}
        .printing-prescription {display:block;color:black;background:white}
        .printing-prescription .border-top {break-inside:avoid}
      }
    `}</style>
    {(patient || visit) && <Link className="d-block mb-3" to={rxOnly?'/doctor/prescriptions':'/doctor/records'}>Show all assigned records</Link>}
    <label className="w-100 mb-3">Search by patient, diagnosis or medicine<input type="search" className="form-control" value={search} onChange={e=>setSearch(e.target.value)} /></label>
    {!rows.length && <p>No matching signed records.</p>}
    {rows.map(row=><Entry row={row} key={row.appointment_id} rxOnly={rxOnly} />)}
  </>
}

export function LabRows({rows,reload}:{rows?:Order[],reload:()=>void}) {
  const {busy,save,feedback}=useSave()
  return <>{feedback}
    {!rows ? null : !rows.length ? <p>No matching lab orders.</p> : <div className="table-responsive">
      <table className="table align-middle">
        <thead><tr><th>Patient</th><th>Test</th><th>Ordered</th><th>Status</th><th>Report</th><th>Review</th></tr></thead>
        <tbody>{rows.map(r=><tr key={r.testid}>
          <td><Link to={'/doctor/patients/'+r.patient_id}>{r.patient} · #{r.patient_id}</Link><div>Visit #{r.appointment_id}</div></td>
          <td>{r.testname} · #{r.testid}<div className="text-muted">{r.testcategory} · {r.priority}</div></td>
          <td>{r.ordered}</td><td>{['Pending','In progress','Completed','Cancelled'][r.teststatus]}</td>
          <td>{r.teststatus===2 && <><ReportLink url={r.reportlink} id={r.testid} clinical /><div>{r.reported} · {r.performedby}</div></>}</td>
          <td>{r.reviewed_at?'Reviewed · '+timestamp(r.reviewed_at):r.teststatus===2 && <button type="button" className="btn btn-sm btn-outline-primary" disabled={busy}
            onClick={()=>save(async()=>{await api.put(base+'/orders/'+r.testid+'/review');reload()},'Review recorded.')}>Mark reviewed</button>}</td>
        </tr>)}</tbody>
      </table>
    </div>}
  </>
}

export function Laboratory() {
  const [params]=useSearchParams()
  const patient=params.get('patient')
  const {state,data,reload}=useClinical<Order[]>('/orders'+(patient?'?patient='+encodeURIComponent(patient):''))
  const [mode,setMode]=useState('All')
  return <div className="card card-body">
    <div className="d-flex align-items-center gap-2 mb-3">
      <select aria-label="Lab status" className="form-select w-auto" value={mode} onChange={e=>setMode(e.target.value)}>
        <option>All</option><option>Pending</option><option>Awaiting review</option><option>Reviewed</option>
      </select>
      <button className="btn btn-light" onClick={reload}>Refresh</button>
      {patient && <Link to="/doctor/lab">Show all patients</Link>}
    </div>
    {state}
    <LabRows reload={reload} rows={data?.filter(o=>mode==='All' || (mode==='Pending'?o.teststatus<2:
      mode==='Reviewed'?!!o.reviewed_at:o.teststatus===2 && !o.reviewed_at))} />
  </div>
}
