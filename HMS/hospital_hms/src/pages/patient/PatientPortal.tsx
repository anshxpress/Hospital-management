import {useState} from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import api from '@/utils/axiosInstance'
import {useResource,useSave} from '@/utils/useResource'
import BookingForm,{Appointments,Doctors,Reschedule} from './Appointments'
import {Records,Labs,Billing} from './Documents'

type Person = { patient_id:number,full_name:string,dob:string|null }
type Profiles = { profiles:Person[],default_patient_id:number|null,reminders:number,email:string,full_name:string,today:string }
const titles:Record<string,string> = {appointments:'Appointments',new:'Book appointment',edit:'Reschedule appointment',
  doctors:'My doctors',prescriptions:'Prescriptions',records:'Medical records',lab:'Lab reports',
  invoices:'Invoices',payments:'Payments',notifications:'Notifications',settings:'Profile and preferences'}

function Settings({person,account,onSaved}:{person:Person,account:Profiles,onSaved:(value:Profiles)=>void}) {
  const [reminders,setReminders]=useState(!!account.reminders)
  const {feedback,save,busy}=useSave()
  return <section className="card card-body">
    <h4>{account.full_name}</h4>
    <p>{account.email}</p>
    <p>Selected patient · {person.full_name} · #{person.patient_id} · Birth date {person.dob || 'unavailable'}</p>
    <p>Saving makes the selected patient your default profile. For corrections to hospital records, contact reception.</p>
    <label className="mb-3"><input type="checkbox" className="form-check-input me-2" checked={reminders}
      onChange={e=>setReminders(e.target.checked)} />Show upcoming visits in notifications</label>
    <div><button className="btn btn-primary" disabled={busy} onClick={()=>save(async()=>{
      await api.put('/api/portal/'+person.patient_id+'/preferences',{reminders})
      onSaved({...account,default_patient_id:person.patient_id,reminders:Number(reminders)})
    },'Preferences saved.')}>Save preferences</button></div>
    {feedback}
  </section>
}

function Notifications({patient}:{patient:number}) {
  const {state,data,reload}=useResource<{kind:string,detail:string,target:string}[]>('/api/portal/'+patient+'/notifications')
  return <div className="card card-body">
    <div className="d-flex justify-content-between"><h4>Visits, reports and billing</h4><button className="btn btn-light" onClick={reload}>Refresh</button></div>
    {state}
    {data && !data.length && <p>No updates available.</p>}
    {data?.map((n,i)=><Link key={i} className="py-3 border-bottom" to={'/patient/'+n.target+'?patient='+patient}>
      <strong>{n.kind}</strong><div className="text-muted">{n.detail}</div>
    </Link>)}
  </div>
}

export default function PatientPortal() {
  const {pathname,search}=useLocation()
  const {id}=useParams()
  const [params,setParams]=useSearchParams()
  const page=pathname.split('/').pop() || ''
  const {data,state,setData}=useResource<Profiles>('/api/portal/profiles')
  const selected=params.get('patient') || data?.default_patient_id || data?.profiles[0]?.patient_id
  const person=data?.profiles.find(p=>p.patient_id===Number(selected))
  const patient=person?.patient_id
  return <main className="content" key={pathname+search}>
    <div className="d-flex justify-content-between align-items-center mb-4 gap-3 flex-wrap">
      <h2>{titles[page]}</h2>
      {data && !!data.profiles.length && <label className="d-flex gap-2 align-items-center">
        Patient
        <select className="form-select w-auto" disabled={!!id} value={patient || ''} onChange={e=>setParams({patient:e.target.value})}>
          {!person && <option value="">Select a patient</option>}
          {data.profiles.map(p=><option key={p.patient_id} value={p.patient_id}>{p.full_name} · #{p.patient_id}</option>)}
        </select>
      </label>}
    </div>
    {state}
    {data && !person && <p role="alert" className="alert alert-warning">No linked patient available for this selection. Contact reception or choose another linked profile. <Link to="/patient/dashboard">Dashboard</Link></p>}
    {data && person && patient && <>
      {page==='appointments' && <Appointments patient={patient}/>}
      {page==='new' && <BookingForm patient={patient} today={data.today} doctor={params.get('doctor') || ''}/>}
      {page==='edit' && id && <Reschedule id={id} patient={patient} today={data.today}/>}
      {page==='doctors' && <Doctors patient={patient}/>}
      {(page==='records'||page==='prescriptions') && <Records patient={patient} name={person.full_name} rx={page==='prescriptions'}/>}
      {page==='lab' && <Labs patient={patient} name={person.full_name}/>}
      {(page==='invoices'||page==='payments') && <Billing patient={patient} name={person.full_name} payments={page==='payments'}/>}
      {page==='notifications' && <Notifications patient={patient}/>}
      {page==='settings' && <Settings person={person} account={data} onSaved={setData}/>}
    </>}
  </main>
}
