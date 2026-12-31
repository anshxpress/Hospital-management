import { useState } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import api from '@/utils/axiosInstance'
import {base,ready,useClinical,useSave,VisitBadge,type Profile,type Visit,type Leave,type Order} from './clinical'
import Consultation from './Consultation'
import {Records,Laboratory} from './Records'
import DoctorSchedule from '../admin/DoctorSchedule'
import LeaveRequests from './LeaveRequests'

function Appointments({profile}:{profile:Profile}) {
  const {data,state,reload}=useClinical<Visit[]>('/visits')
  const [params]=useSearchParams()
  const patient=params.get('patient')
  const [mode,setMode]=useState(patient?'All':profile.visit_filter)
  const [search,setSearch]=useState('')
  const rows=data?.filter(v=>(!patient || String(v.patient_id)===patient) &&
    (mode==='All' || (mode==='Today' && v.today) || (mode==='Upcoming' && v.date>=profile.today &&
      !['Cancelled','Completed','No Show'].includes(v.status)) || (mode==='Drafts' && v.version && !v.signed_at)) &&
    (v.patient+' '+v.patient_id).toLowerCase().includes(search.toLowerCase().trim()))
  return <>
    <div className="card card-body">
      <div className="d-flex align-items-center gap-2 flex-wrap mb-3">
        <select aria-label="Visit filter" className="form-select w-auto" value={mode} onChange={e=>setMode(e.target.value)}>
          <option>Today</option><option>Upcoming</option><option>Drafts</option><option>All</option>
        </select>
        <input className="form-control w-auto flex-grow-1" type="search" aria-label="Patient name or ID" placeholder="Patient name or ID" value={search} onChange={e=>setSearch(e.target.value)} />
        {patient && <Link to="/doctor/appointments">All patients</Link>}
        <button className="btn btn-light" onClick={reload}>Refresh</button>
      </div>
      {state}
      {rows && (!rows.length ? <p>No matching visits. Check the filter and patient assignments.</p> :
        <div className="table-responsive"><table className="table align-middle">
          <thead><tr><th>Appointment</th><th>Patient</th><th>Visit type</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>{rows.map(v=><tr key={v.appointment_id}>
            <td>{v.date} · {v.time}<div className="text-muted">#{v.appointment_id}</div></td>
            <td><Link to={'/doctor/patients/'+v.patient_id}>{v.patient} · #{v.patient_id}</Link></td>
            <td>{v.type}<div className="text-muted">{v.reason}</div></td><td><VisitBadge visit={v} /></td>
            <td>{ready(v) ? <Link className="btn btn-primary btn-sm" to={'/doctor/consultations/'+v.appointment_id}>{v.version?'Resume draft':'Start consultation'}</Link> :
              v.signed_at ? <Link to={'/doctor/records?visit='+v.appointment_id}>View record</Link> :
              <Link to={'/doctor/records?patient='+v.patient_id}>Patient history</Link>}</td>
          </tr>)}</tbody>
        </table></div>)}
    </div>
    <p className="text-muted">Reception checks patients in. Start a consultation from a checked-in or waiting visit.</p>
  </>
}

function Settings({profile:p}:{profile:Profile}) {
  const {busy,feedback,save}=useSave()
  const [filter,setFilter]=useState(p.visit_filter)
  return <section className="card card-body">
    <h4>{p.full_name}</h4>
    <p>{p.specialization} · {p.qualification || 'Qualification unavailable'}</p>
    <p>Registration · {p.license_number || 'Contact administration to complete registration'}</p>
    <label className="mb-3">Default appointment view
      <select className="form-select w-auto" value={filter} onChange={e=>setFilter(e.target.value)}>
        <option>Today</option><option>Upcoming</option><option>All</option>
      </select>
    </label>
    {feedback}
    <div><button className="btn btn-primary" disabled={busy} onClick={()=>save(()=>api.put(base+'/preferences',{visit_filter:filter}),'Preferences saved.')}>Save preferences</button></div>
  </section>
}

function Reviews() {
  const {data,state}=useClinical<{rating:number,feedback:string,date:string}[]>('/reviews')
  if(!data) return state
  return <section className="card card-body">
    {!data.length ? <p>No completed visits have received feedback yet.</p> :
      <h4>{(data.reduce((sum,r)=>sum+r.rating,0)/data.length).toFixed(1)} / 5 · {data.length} reviews</h4>}
    {data.map((r,i)=><div className="mt-3 pt-3 border-top" key={i}><b>{r.rating} / 5</b> · {r.date}<p>{r.feedback}</p></div>)}
  </section>
}

function Notifications() {
  const labs=useClinical<Order[]>('/orders')
  const visits=useClinical<Visit[]>('/visits')
  const leaves=useClinical<Leave[]>('/leaves')
  const alerts=[
    ...(labs.data || []).filter(r=>r.teststatus===2 && !r.reviewed_at).map(r=>({link:'/doctor/lab?patient='+r.patient_id,text:'Result ready · '+r.testname+' · '+r.patient})),
    ...(visits.data || []).filter(ready).map(v=>({link:'/doctor/consultations/'+v.appointment_id,text:(v.version?'Unsigned draft':'Ready for consultation')+' · '+v.patient+' · '+v.date+' '+v.time})),
    ...(leaves.data || []).filter(l=>l.status!=='Pending').slice(0,5).map(l=>({link:'/doctor/leaves',text:'Leave '+l.status.toLowerCase()+' · '+l.start_date+' to '+l.end_date}))
  ]
  return <section className="card card-body">
    <div className="d-flex justify-content-between"><h5>Clinical tasks and recent decisions</h5>
      <button className="btn btn-light" onClick={()=>{labs.reload();visits.reload();leaves.reload()}}>Refresh</button>
    </div>
    {labs.state}{visits.state}{leaves.state}
    {!alerts.length && labs.data && visits.data && leaves.data && <p>No updates.</p>}
    {alerts.map((a,i)=><Link className="py-3 border-bottom" key={i} to={a.link}>{a.text}</Link>)}
  </section>
}

const titles:Record<string,string>={appointments:'My appointments',consultations:'Consultation',records:'Medical records',
  prescriptions:'Prescriptions',lab:'Lab orders and reports',schedule:'Weekly hours',leaves:'My leave requests',
  reviews:'Patient reviews',settings:'Profile and preferences',notifications:'Notifications'}

export default function DoctorPortal() {
  const location=useLocation()
  const page=location.pathname.split('/')[2]
  const {id}=useParams()
  const {data:p,state}=useClinical<Profile|null>('/profile')
  return <main key={location.pathname+location.search} className="content">
    <div className="d-flex justify-content-between align-items-center gap-2 mb-4 flex-wrap">
      <h2>{titles[page]}</h2>
      <Link to="/doctor/appointments" className="btn btn-light">Appointment queue</Link>
    </div>
    {state}
    {p===null && <p className="alert alert-warning">Your account needs an active doctor profile. Ask an administrator to link it under Users → Patient access.</p>}
    {p && <>
      {page==='appointments' && <Appointments profile={p} />}
      {page==='consultations' && id && <Consultation id={id} />}
      {(page==='prescriptions'||page==='records') && <Records rxOnly={page==='prescriptions'} />}
      {page==='lab' && <Laboratory />}
      {page==='settings' && <Settings profile={p} />}
      {page==='notifications' && <Notifications />}
      {page==='reviews' && <Reviews />}
      {page==='leaves' && <LeaveRequests today={p.today} />}
      {page==='schedule' && <><DoctorSchedule doctorId={p.doctor_id} self /><Link to="/doctor/leaves">Request time off</Link></>}
    </>}
  </main>
}
