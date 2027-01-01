import { useResource } from '@/utils/useResource'
export { message, timestamp, useSave } from '@/utils/useResource'

export const base = '/api/clinical'
export type Profile = {doctor_id:number,full_name:string,specialization:string,license_number:string,qualification:string,today:string,visit_filter:string}
export type Visit = {appointment_id:number, patient_id:number, patient:string, date:string, time:string, status:string,
  reason:string, type:string, today:number, version:number|null, signed_at:string|null}
export type Item = {units?:string,medicine:string,dose:string,route:string,frequency:string,duration:string,instructions:string}
export type Note = Visit & {complaint:string,findings:string,diagnosis:string,plan:string,follow_up:string,
  medicines:Item[],signed_name:string,registration:string,withdrawn_at:string,withdrawal_reason:string,dob:string,
  own:number,addenda:{note:string,created_at:string}[],allergies:string,chronic_diseases:string,gender:string,blood_group:string}
export type Order = {testid:number,testname:string,testcategory:string,priority:string,teststatus:number,patient:string,
  patient_id:number,appointment_id:number,ordered:string,reported:string,reportlink:string,performedby:string,reviewed_at:string}
export type Leave = {id:number,doctor:string,start_date:string,end_date:string,reason:string,status:string}
export function useClinical<T>(path:string) { return useResource<T>(base+path) }
export const ready = (v:Visit) => ['Checked In','Waiting'].includes(v.status) && !!(v.today || v.version)
export function VisitBadge({visit}:{visit:Visit}) {
  const active = ready(visit)
  return <span className={'badge '+(active?'bg-primary':visit.signed_at?'bg-success':'bg-light text-dark')}>
    {visit.signed_at?'Signed':active && visit.version?'Draft':visit.status}
  </span>
}
