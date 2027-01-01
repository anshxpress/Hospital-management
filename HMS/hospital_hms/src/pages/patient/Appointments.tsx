import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '@/utils/axiosInstance'
import { useResource, useSave } from '@/utils/useResource'

type Doctor = { doctor_id:number, full_name:string, qualification:string, specialization:string, department_name:string, known:number, is_opd_available:number }
type Visit = { appointment_id:number, doctor_id:number, doctor:string, type:string, date:string, time:string, status:string, reason:string, editable:number }
type Props = { patient:number, today:string }
const base = '/api/portal/'

export function Doctors({patient}:{patient:number}) {
  const {data,state} = useResource<Doctor[]>(base+patient+'/doctors')
  const [search,setSearch] = useState('')
  const rows = data?.filter(d=>[d.full_name,d.department_name,d.specialization].join(' ').toLowerCase().includes(search.trim().toLowerCase()))
  return <>
    <input className="form-control mb-4" type="search" aria-label="Find a doctor" placeholder="Search by doctor, specialty or department" value={search} onChange={e=>setSearch(e.target.value)} />
    {state}
    {rows && !rows.length && <p>No doctors found.</p>}
    <div className="row">
      {rows?.map(d=><div className="col-xl-4 col-md-6" key={d.doctor_id}>
        <article className="card card-body">
          <div className="d-flex justify-content-between gap-2 mb-2">
            <h4>{d.full_name}</h4>{!!d.known && <span className="small text-primary">My doctor</span>}
          </div>
          <p>{[d.specialization,d.department_name,d.qualification].filter(Boolean).join(' · ')}</p>
          {d.is_opd_available ? <Link className="btn btn-outline-primary" to={'/patient/appointments/new?patient='+patient+'&doctor='+d.doctor_id}>See available times</Link>
            : <span>Unavailable for online booking</span>}
        </article>
      </div>)}
    </div>
  </>
}

export function Appointments({patient}:{patient:number}) {
  const {data,state,reload}=useResource<Visit[]>(base+patient+'/visits')
  const {busy,save,feedback}=useSave()
  const [mode,setMode]=useState('All')
  const rows=data?.filter(v=>mode==='All' || (mode==='Upcoming'?!!v.editable:v.status===mode))
  function cancel(visit:Visit) {
    if (!confirm('Cancel the appointment with '+visit.doctor+' on '+visit.date+' at '+visit.time+'?')) return
    save(async()=>{
      await api.delete(base+patient+'/visits/'+visit.appointment_id)
      reload()
    },'Appointment cancelled.')
  }
  return <section className="card card-body">
    <div className="d-flex flex-wrap gap-2 justify-content-between mb-3">
      <select className="form-select w-auto" aria-label="Appointment filter" value={mode} onChange={e=>setMode(e.target.value)}>
        {['All','Upcoming','Completed','Cancelled'].map(m=><option key={m}>{m}</option>)}
      </select>
      <Link className="btn btn-primary" to={'/patient/appointments/new?patient='+patient}>Book appointment</Link>
    </div>
    {feedback}{state}
    {rows && !rows.length && <p>No matching visits.</p>}
    {rows?.map(v=><article className="border-top py-3 d-flex justify-content-between align-items-center gap-3 flex-wrap" key={v.appointment_id}>
      <div>
        <div className="text-primary mb-1 fw-semibold">{v.date} · {v.time}</div>
        <h5>{v.doctor}</h5>
        <span>{v.type} · Visit #{v.appointment_id} · {v.status}</span>
        {v.reason && <div className="text-muted">{v.reason}</div>}
      </div>
      {!!v.editable && <div className="d-flex gap-2">
        <Link className="btn btn-outline-primary" to={'/patient/appointments/'+v.appointment_id+'/edit?patient='+patient}>Reschedule</Link>
        <button className="btn btn-outline-danger" disabled={busy} onClick={()=>cancel(v)}>Cancel visit</button>
      </div>}
      {v.status==='Completed' && <Link to={'/patient/records?patient='+patient}>Medical records</Link>}
    </article>)}
  </section>
}

function Times({path,selected,onSelect}:{path:string,selected:string,onSelect:(value:string)=>void}) {
  const {data,state}=useResource<string[]>(path)
  return <div className="mt-4">
    <h5 className="mb-2">Available times</h5>
    {state}
    {data?.length===0 && <p>No open times on this date. Try a different date or doctor.</p>}
    <div className="d-flex flex-wrap gap-2">{data?.map(time=>
      <button key={time} type="button" aria-pressed={selected===time} className={selected===time?'btn btn-primary':'btn btn-outline-primary'} onClick={()=>onSelect(time)}>{time}</button>)}</div>
  </div>
}

function BookingForm({patient,today,visit,doctor}:{visit?:Visit,doctor?:string} & Props) {
  const navigate=useNavigate()
  const doctors=useResource<Doctor[]>(base+patient+'/doctors')
  const [doctorId,setDoctor]=useState(visit?String(visit.doctor_id):doctor || '')
  const [date,setDate]=useState(visit?.date || today)
  const [time,setTime]=useState('')
  const [revision,setRevision]=useState(0)
  const {busy,save,feedback}=useSave()
  const path=base+patient+'/slots?doctor='+encodeURIComponent(doctorId)+'&date='+date+(visit?'&exclude='+visit.appointment_id:'')
  const selected=doctors.data?.find(d=>String(d.doctor_id)===doctorId && d.is_opd_available)
  const back='/patient/appointments?patient='+patient
  function submit(e:React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!time || !selected || busy) return
    const fields=Object.fromEntries(new FormData(e.currentTarget))
    if (!confirm((visit?'Move visit to ':'Book ')+selected.full_name+' on '+date+' at '+time+'?')) return
    save(async()=>{
      const body={...fields,doctor_id:doctorId,patient_id:patient,date,time}
      try {
        if (visit) await api.put(base+'visits/'+visit.appointment_id,body)
        else await api.post(base+'visits',body)
        navigate(back,{replace:true})
      } catch(err) {
        setRevision(n=>n+1)
        setTime('')
        throw err
      }
    },'Saved.')
  }
  return <form className="card card-body" onSubmit={submit}>
    {visit && <p>Current appointment · {visit.doctor} · {visit.date} · {visit.time}</p>}
    {doctors.state}
    <fieldset disabled={busy}>
      <div className="row g-3">
        <label className="col-lg-6">Doctor<select className="form-select" value={doctorId} onChange={e=>{setDoctor(e.target.value);setTime('')}} required>
          <option value="">Choose a doctor</option>
          {doctors.data?.filter(d=>d.is_opd_available).map(d=><option key={d.doctor_id} value={d.doctor_id}>{d.full_name} · {d.specialization}</option>)}
        </select></label>
        <label className="col-lg-3">Visit date<input type="date" className="form-control" required min={today} value={date} onChange={e=>{setDate(e.target.value);setTime('')}} /></label>
        <label className="col-lg-3">Visit type<select className="form-select" name="type" defaultValue={visit?.type || 'General'}>
          {['General','Consultation','Follow-up','Routine'].map(type=><option key={type}>{type}</option>)}
        </select></label>
      </div>
      {selected && date && <Times key={path+':'+revision} path={path} selected={time} onSelect={setTime} />}
      <label className="w-100 mt-4">Reason for visit (optional)<textarea className="form-control" maxLength={1000} name="notes" defaultValue={visit?.reason || ''} /></label>
      {feedback}
      <div className="d-flex align-items-center gap-3 mt-3">
        <button type="submit" disabled={!selected || !date || !time} className="btn btn-primary">{visit?'Save new time':'Confirm booking'}</button>
        <Link to={back}>Back to appointments</Link>
      </div>
    </fieldset>
  </form>
}

export function Reschedule({patient,today,id}:Props & {id:string}) {
  const {data,state}=useResource<Visit[]>(base+patient+'/visits')
  if (!data) return state
  const visit=data.find(v=>String(v.appointment_id)===id && v.editable)
  return visit ? <BookingForm patient={patient} today={today} visit={visit} /> : <p role="alert">This visit cannot be rescheduled.</p>
}
export default BookingForm
