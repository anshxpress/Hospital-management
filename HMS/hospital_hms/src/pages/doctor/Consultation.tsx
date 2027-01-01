import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '@/utils/axiosInstance'
import {base,ready,useClinical,useSave,VisitBadge,type Item,type Note,type Order} from './clinical'
import { LabRows } from './Records'

const blank:Item = {medicine:'',dose:'',route:'',frequency:'',duration:'',instructions:''}
const fields = [
  ['complaint','Presenting complaint'],['findings','History and examination'],
  ['diagnosis','Assessment and diagnosis'],['plan','Care plan and follow-up instructions']
] as const
const rx = [
  ['medicine','Medicine and strength'],['dose','Dose'],['route','Route'],
  ['frequency','Frequency'],['duration','Duration'],['instructions','Additional instructions']
] as const

export default function Consultation({id}:{id:string}) {
  const {data,state} = useClinical<Note>('/visits/'+id)
  if (!data) return state
  if (!ready(data)) return <div className="card card-body">
    <h4>{data.patient} · Visit #{id}</h4>
    {data.signed_at ? <Link to={'/doctor/records?visit='+id}>View signed record</Link> :
      <p>Reception must check this patient in on the appointment date before consultation.</p>}
    <Link to="/doctor/appointments">Back to appointments</Link>
  </div>
  return <Editor visit={data} />
}

function Editor({visit:v}:{visit:Note}) {
  const path='/visits/'+v.appointment_id
  const navigate=useNavigate()
  const [version,setVersion]=useState(v.version || 0)
  const [items,setItems]=useState<Item[]>(v.medicines || [])
  const [dirty,setDirty]=useState(false)
  const {busy,save,feedback}=useSave()
  const orders=useClinical<Order[]>('/orders?patient='+v.patient_id)
  const labs=useSave()
  useEffect(()=>{
    if(!dirty) return
    const warn=(event:BeforeUnloadEvent)=>event.preventDefault()
    window.addEventListener('beforeunload',warn)
    return ()=>window.removeEventListener('beforeunload',warn)
  },[dirty])

  function submit(e:React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const sign=(e.nativeEvent as SubmitEvent).submitter?.getAttribute('value')==='sign'
    const form=Object.fromEntries(new FormData(e.currentTarget))
    if(sign && !confirm('Sign the record for '+v.patient+' (#'+v.patient_id+'), issue '+items.length+' prescription item(s) and complete this visit? Only addenda can be added afterward.')) return
    save(async()=>{
      const result=await api.put(base+path,{...form,version,items,sign})
      setVersion(result.data.data.version)
      setDirty(false)
      if (sign) navigate('/doctor/records?visit='+v.appointment_id,{replace:true})
    },sign?'Consultation signed.':'Draft saved.')
  }
  function order(e:React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form=e.currentTarget
    const body=Object.fromEntries(new FormData(form))
    labs.save(async()=>{
      await api.post(base+path+'/orders',body)
      form.reset()
      orders.reload()
    },'Order sent to the lab.')
  }
  return <>
    <div className="card card-body border-start border-primary border-3">
      <div className="d-flex justify-content-between flex-wrap gap-2">
        <div>
          <h3>{v.patient} <small className="text-muted">#{v.patient_id}</small></h3>
          <p className="mb-2">{v.dob || 'Birth date unavailable'} · {v.gender || 'Gender unavailable'} · {v.date} at {v.time} · Visit #{v.appointment_id}</p>
        </div>
        <div><VisitBadge visit={v} /> <Link className="btn btn-outline-primary ms-2" target="_blank" to={'/doctor/records?patient='+v.patient_id}>Open history</Link></div>
      </div>
      <div className="row">
        <div className="col-md-6"><strong>Allergies</strong> · {v.allergies || 'Not recorded'}</div>
        <div className="col-md-6"><strong>Chronic conditions</strong> · {v.chronic_diseases || 'Not recorded'}</div>
      </div>
      {v.reason && <div className="mt-2">Reason for visit · {v.reason}</div>}
    </div>
    <form onSubmit={submit} onChange={()=>setDirty(true)}>
      <fieldset disabled={busy}>
        <div className="card card-body">
          <h4 className="mb-3">Consultation notes</h4>
          <div className="row g-3">
            {fields.map(([key,label])=><label key={key} className="col-md-6">{label}
              <textarea name={key} className="form-control mt-1" rows={4} maxLength={key==='findings'||key==='plan'?6000:4000}
                defaultValue={v[key] || ''} required={key!=='findings'} />
            </label>)}
            <label className="col-md-4">Follow-up date (optional)<input type="date" className="form-control mt-1" name="follow_up" min={v.date} defaultValue={v.follow_up || ''} /></label>
          </div>
        </div>
        <div className="card card-body">
          <div className="d-flex justify-content-between align-items-center">
            <h4>Prescription</h4>
            <button className="btn btn-outline-primary" type="button" disabled={items.length>=30}
              onClick={()=>{setItems([...items,{...blank}]);setDirty(true)}}>Add medicine</button>
          </div>
          {!items.length && <span className="text-muted">No medicines added.</span>}
          {items.map((item,index)=><div className="border-top mt-3 pt-3" key={index}>
            <div className="d-flex justify-content-between"><b>Medicine {index+1}</b>
              <button type="button" className="btn btn-link text-danger" onClick={()=>{setItems(items.filter((_,i)=>i!==index));setDirty(true)}}>Remove</button>
            </div>
            <div className="row g-2">{rx.map(([key,label])=><label key={key} className={key==='instructions'?'col-md-6':'col-md-3'}>{label}
              <input className="form-control" required={key!=='instructions'} value={item[key]}
                onChange={e=>setItems(items.map((line,i)=>i===index?{...line,[key]:e.target.value}:line))} />
            </label>)}
              <label className="col-md-3">Total units to supply (optional)
                <input type="number" min={1} max={2147483647} className="form-control" value={item.units || ''}
                  onChange={e=>setItems(items.map((line,i)=>i===index?{...line,units:e.target.value}:line))}/>
              </label>
            </div>
          </div>)}
        </div>
        {feedback}
        <div className="d-flex flex-wrap align-items-center gap-2 mb-4">
          <span className="me-auto text-muted">{dirty?'Unsaved changes':version?'Draft saved · revision '+version:'New consultation'}</span>
          <button type="submit" value="draft" formNoValidate className="btn btn-outline-primary">Save draft</button>
          <button type="submit" value="sign" disabled={labs.busy} className="btn btn-primary">Sign and complete visit</button>
        </div>
      </fieldset>
    </form>
    <section className="card card-body">
      <h4>Laboratory orders</h4>
      {!version ? <p>Save a draft before ordering tests.</p> :
        <form onSubmit={order} className="mb-3">
          <fieldset className="row g-2 align-items-end" disabled={busy || labs.busy}>
            <label className="col-md-4">Test name<input className="form-control" name="testname" required maxLength={150} /></label>
            <label className="col-md-3">Category<input className="form-control" name="testcategory" required maxLength={150} /></label>
            <label className="col-md-2">Priority<select name="priority" className="form-select"><option>Normal</option><option>Urgent</option></select></label>
            <div className="col-auto"><button className="btn btn-primary">Order test</button></div>
          </fieldset>
        </form>}
      {labs.feedback}{orders.state}
      <LabRows rows={orders.data?.filter(row=>row.appointment_id===v.appointment_id)} reload={orders.reload} />
    </section>
  </>
}
