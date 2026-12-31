import { useEffect, useState } from 'react'
import api from '@/utils/axiosInstance'

export const base = '/api/clinical'
export type Profile = {doctor_id:number,full_name:string,specialization:string,license_number:string,qualification:string,today:string,visit_filter:string}
export type Visit = {appointment_id:number, patient_id:number, patient:string, date:string, time:string, status:string,
  reason:string, type:string, today:number, version:number|null, signed_at:string|null}
export type Item = {medicine:string,dose:string,route:string,frequency:string,duration:string,instructions:string}
export type Note = Visit & {complaint:string,findings:string,diagnosis:string,plan:string,follow_up:string,
  medicines:Item[],signed_name:string,registration:string,withdrawn_at:string,withdrawal_reason:string,dob:string,
  own:number,addenda:{note:string,created_at:string}[],allergies:string,chronic_diseases:string,gender:string,blood_group:string}
export type Order = {testid:number,testname:string,testcategory:string,priority:string,teststatus:number,patient:string,
  patient_id:number,appointment_id:number,ordered:string,reported:string,reportlink:string,performedby:string,reviewed_at:string}
export type Leave = {id:number,doctor:string,start_date:string,end_date:string,reason:string,status:string}
export const message = (err:unknown) => (err as {response?:{data?:{message?:string}}})?.response?.data?.message || 'Could not save. Check the record before retrying.'
export const timestamp = (s:string) => new Date(s).toLocaleString()
export function useClinical<T>(path:string) {
  const [data,setData] = useState<T>()
  const [error,setError] = useState('')
  const [revision,setRevision] = useState(0)
  useEffect(()=>{
    const controller = new AbortController()
    setData(undefined)
    setError('')
    api.get<{data:T}>(base+path,{signal:controller.signal})
      .then(res=>{if (!controller.signal.aborted) setData(res.data.data)})
      .catch(err=>{if (!controller.signal.aborted) setError(err.response?.data?.message || 'Unable to load this view.')})
    return ()=>controller.abort()
  },[path,revision])
  const reload = ()=>setRevision(n=>n+1)
  const state = error ? <div className="alert alert-danger" role="alert">{error}
      <button className="btn btn-link" onClick={reload} type="button">Retry</button></div>
    : data===undefined ? <p role="status">Loading…</p> : null
  return {data,reload,state}
}

export function useSave() {
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  const [notice,setNotice] = useState('')
  async function save(action:()=>Promise<unknown>,success:string) {
    if (busy) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await action()
      setNotice(success)
    } catch(e) { setError(message(e)) }
    finally {setBusy(false)}
  }
  const feedback = error ? <p className="alert alert-danger" role="alert">{error}</p> :
    notice ? <p className="alert alert-success" role="status">{notice}</p> : null
  return {busy,save,feedback}
}
export const ready = (v:Visit) => ['Checked In','Waiting'].includes(v.status) && !!(v.today || v.version)
export function VisitBadge({visit}:{visit:Visit}) {
  const active = ready(visit)
  return <span className={'badge '+(active?'bg-primary':visit.signed_at?'bg-success':'bg-light text-dark')}>
    {visit.signed_at?'Signed':active && visit.version?'Draft':visit.status}
  </span>
}
