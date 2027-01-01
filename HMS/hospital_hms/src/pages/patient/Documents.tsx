import {useState} from 'react'
import {Link} from 'react-router-dom'
import {createPortal, flushSync} from 'react-dom'
import api from '@/utils/axiosInstance'
import {timestamp,useResource,useSave} from '@/utils/useResource'
import ReportLink from '../lab/ReportLink'
import type {Item} from '../doctor/clinical'

type RecordRow = {appointment_id:number,date:string,signed_name:string,registration:string,diagnosis:string,
  plan:string,complaint:string,findings:string,follow_up:string,withdrawn_at:string,withdrawal_reason:string,
  medicines:Item[],addenda:{created_at:string,note:string}[]}
type Invoice = {id:number,invoice_number:string,date:string,due:string,total_amount:string,discount:string,tax_amount:string,
  net_amount:string,deposit_amount:string,payments:string,refunds:string,balance_due:string,refund_due:string,
  payment_status:string,needs_review:boolean,items:{description:string,quantity:number,unit_price:string,amount:string}[],
  entries:{id:number,kind:string,method:string,amount:string,created_at:string}[],
  submissions:{id:number,reference_code:string,status:string,amount:string,submitted_at:string}[]}
type Report = {testid:number,testname:string,date:string,testcategory:string,performedby:string,reportlink:string}
type Props = {patient:number,name:string}
const amount=(v:string)=>'Rs. '+Number(v).toFixed(2)

function Print({children,name,refresh}:{children:React.ReactNode,name:string,refresh?:()=>Promise<boolean>}) {
  const [active,setActive]=useState(false)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  async function print() {
    if (refresh) {
      setBusy(true)
      setError('')
      try {
        if (!await refresh()) return
      } catch {
        setError('Could not verify the current record. Refresh before printing.')
        return
      } finally { setBusy(false) }
    }
    flushSync(()=>setActive(true))
    try {window.print()} finally {setActive(false)}
  }
  return <>
    <button className="btn btn-light" type="button" disabled={busy} onClick={print}>Print</button>
    {error && <span role="alert">{error}</span>}
    {active && createPortal(<section className="patient-print">
      <style>{`.patient-print {display:none}
        @media print {
          body > *:not(.patient-print){display:none!important}
          body {height:auto!important;overflow:visible!important}
          .patient-print {display:block;background:white;color:black;overflow-wrap:anywhere}
          .patient-print tr {break-inside:avoid}
        }`}</style>
      <h3>{name}</h3>{children}
    </section>,document.body)}
  </>
}

function Summary({row,rx}:{row:RecordRow,rx:boolean}) {
  return <>
    <h4>{rx?'Prescription':'Visit summary'} · {row.date}</h4>
    <p>{row.signed_name} · Registration {row.registration} · Visit #{row.appointment_id}</p>
    {!rx && <>
      {([['complaint','Reason for visit'],['findings','Findings'],['diagnosis','Assessment'],['plan','Care plan']] as const)
        .map(([key,label])=>row[key] && <div className="mb-3" key={key}><strong>{label}</strong><div style={{whiteSpace:'pre-wrap'}}>{row[key]}</div></div>)}
      {row.follow_up && <p>Follow-up recommended · {row.follow_up}</p>}
      {row.addenda.map((note,i)=><p key={i}>Addendum · {timestamp(note.created_at)}<br/>{note.note}</p>)}
    </>}
    {row.withdrawn_at && <p className="alert alert-danger">Prescription withdrawn · {timestamp(row.withdrawn_at)} · {row.withdrawal_reason}</p>}
    {!!row.medicines.length && !row.withdrawn_at && <div className="table-responsive">
      <table className="table"><thead><tr><th>Medicine</th><th>Dose</th><th>Route</th><th>Frequency</th><th>Duration</th><th>Instructions</th></tr></thead>
        <tbody>{row.medicines.map((m,i)=><tr key={i}><td><span>{m.medicine}</span>{m.units && <div>Supply {m.units} units</div>}</td><td>{m.dose}</td><td>{m.route}</td><td>{m.frequency}</td><td>{m.duration}</td><td>{m.instructions}</td></tr>)}</tbody>
      </table>
    </div>}
  </>
}

export function Records({patient,name,rx}:Props & {rx:boolean}) {
  const path='/api/portal/'+patient+'/records'
  const {data,setData,state,reload}=useResource<RecordRow[]>(path)
  async function refresh(id:number) {
    const result=await api.get<{data:RecordRow[]}>(path)
    const rows=result.data.data
    flushSync(()=>setData(rows))
    return rows.some(r=>r.appointment_id===id && (!rx || (!r.withdrawn_at && r.medicines.length>0)))
  }
  const [search,setSearch]=useState('')
  const rows=data?.filter(row=>(!rx || row.medicines.length) && [row.signed_name,row.date,row.diagnosis,...row.medicines.map(m=>m.medicine)]
    .join(' ').toLowerCase().includes(search.trim().toLowerCase()))
  return <>
    <div className="d-flex gap-2 mb-3">
      <input className="form-control" aria-label="Search records" type="search" value={search} placeholder="Find a doctor, date or medicine" onChange={e=>setSearch(e.target.value)} />
      <button className="btn btn-light" onClick={reload}>Refresh</button>
    </div>
    {state}
    {rows && !rows.length && <p>No matching signed {rx?'prescriptions':'records'}.</p>}
    {rows?.map(row=><article key={row.appointment_id} className="card card-body" style={{overflowWrap:'anywhere'}}>
      <Summary row={row} rx={rx} />
      <div className="d-flex align-items-center gap-3 mt-2">
        {!(rx && row.withdrawn_at) && <Print name={name} refresh={()=>refresh(row.appointment_id)}><Summary row={row} rx={rx}/></Print>}
        <Link to={'/patient/lab?patient='+patient}>Lab reports</Link>
      </div>
    </article>)}
  </>
}

export function Labs({patient}:Props) {
  const {state,data,reload}=useResource<Report[]>('/api/portal/'+patient+'/labs')
  return <section className="card card-body">
    <div className="d-flex justify-content-between mb-3"><h4>Completed tests</h4><button onClick={reload} className="btn btn-light">Refresh</button></div>
    {state}
    {data && !data.length && <p>No reports available yet.</p>}
    {data?.map(r=><div className="border-top d-flex align-items-center justify-content-between gap-2 py-3" key={r.testid}>
      <div><strong>{r.testname} · #{r.testid}</strong><div>{r.testcategory} · {r.date} · {r.performedby}</div></div>
      <ReportLink url={r.reportlink} id={r.testid} patient={patient} />
    </div>)}
  </section>
}

function Balance({bill:b}:{bill:Invoice}) {
  return <strong>{b.needs_review || b.payment_status==='Cancelled'?'Contact billing for details':Number(b.refund_due)>0?'Refund due '+amount(b.refund_due):'Balance due '+amount(b.balance_due)}</strong>
}

function Statement({bill:b}:{bill:Invoice}) {
  return <>
    <h4>Invoice {b.invoice_number}</h4>
    <p>{b.date} · {b.payment_status}{b.due && ' · Due '+b.due}</p>
    <div className="table-responsive">
      <table className="table"><thead><tr><th>Service</th><th>Quantity</th><th>Unit price</th><th>Amount</th></tr></thead>
        <tbody>{b.items.map((item,i)=><tr key={i}><td>{item.description}</td><td>{item.quantity}</td><td>{amount(item.unit_price)}</td><td>{amount(item.amount)}</td></tr>)}</tbody>
      </table>
    </div>
    <p>Subtotal {amount(b.total_amount)} · Discount {amount(b.discount)} · Tax {amount(b.tax_amount)}</p>
    <h5>Total {amount(b.net_amount)}</h5>
    {!b.needs_review && <p>Deposit {amount(b.deposit_amount)} · Payments {amount(b.payments)} · Refunds {amount(b.refunds)}</p>}
  </>
}

function Transfer({patient,bill,reload}:{patient:number,bill:Invoice,reload:()=>void}) {
  const {busy,feedback,save}=useSave()
  const submit=(e:React.FormEvent<HTMLFormElement>)=>{
    e.preventDefault()
    const body=Object.fromEntries(new FormData(e.currentTarget))
    save(async()=>{
      await api.post('/api/portal/'+patient+'/invoices/'+bill.id+'/submissions',body)
      reload()
    },'Transfer submitted for verification.')
  }
  return <details className="mt-3">
    <summary className="text-primary">Report a bank transfer</summary>
    <p className="my-2">Only report a transfer already made to the hospital. Accounting will verify receipt before the balance changes. Never enter a card number, password or PIN.</p>
    <form onSubmit={submit}>
      <fieldset disabled={busy} className="row g-3 align-items-end">
        <label className="col-md-4">Amount transferred<input className="form-control" type="number" name="amount" min="0.01" max={bill.balance_due} step="0.01" required /></label>
        <label className="col-md-5">Transaction reference<input className="form-control" name="reference_code" required minLength={6} maxLength={80} autoComplete="off" /></label>
        <div className="col-auto"><button className="btn btn-primary">Submit reference</button></div>
      </fieldset>
      {feedback}
    </form>
  </details>
}

export function Billing({patient,name,payments}:Props & {payments:boolean}) {
  const {data,state,reload}=useResource<Invoice[]>('/api/portal/'+patient+'/invoices')
  return <>
    <div className="d-flex justify-content-between mb-3">
      <Link to={'/patient/'+(payments?'invoices':'payments')+'?patient='+patient}>{payments?'View invoices':'Payments and receipts'}</Link>
      <button className="btn btn-light" onClick={reload}>Refresh</button>
    </div>
    {state}
    {data && !data.length && <p>No invoices to display.</p>}
    {data?.map(b=><article className="card card-body" key={b.id}>
      {!payments ? <Statement bill={b}/> : <>
        <h4>{b.invoice_number} · {b.date}</h4>
        <p>Total {amount(b.net_amount)} · {b.payment_status}</p>
        {!!Number(b.deposit_amount) && <p>Deposit credited · {amount(b.deposit_amount)}</p>}
        {b.entries.map(e=><div className="py-2 border-top" key={e.id}>#{e.id} · {timestamp(e.created_at)} · {e.kind} · {e.method} · {amount(e.amount)}</div>)}
        {b.submissions.map(s=><div className="py-2 border-top" key={s.id}>Transfer {s.reference_code} · {amount(s.amount)} · {s.status}</div>)}
      </>}
      <div className="d-flex justify-content-between align-items-center mt-2">
        <Balance bill={b}/>
        {!payments && <Print name={name}><Statement bill={b}/><Balance bill={b}/></Print>}
      </div>
      {payments && Number(b.balance_due)>0 && ['Pending','Overdue'].includes(b.payment_status) &&
        !b.submissions.some(s=>s.status==='Pending') && <Transfer patient={patient} bill={b} reload={reload}/>}
    </article>)}
  </>
}
