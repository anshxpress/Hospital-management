import { useEffect, useState } from 'react'
import api from '@/utils/axiosInstance'

type Schedule = {
  id: number, doctorId: number, day: string, startTime: string, endTime: string,
  slotDuration: number, isOPD: boolean
}

export default function DoctorSchedule({ doctorId, self=false }: { doctorId: number, self?:boolean }) {
  const [rows, setRows] = useState<Schedule[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function load() {
    if (self) {
      const {data}=await api.get('/api/clinical/schedule')
      setRows(data.data.filter((s:{is_opd:number,is_ipd:number})=>s.is_opd && !s.is_ipd)
        .map((s:{schedule_id:number,day_of_week:string,start_time:string,end_time:string,slot_duration:number})=>({
          id:s.schedule_id,doctorId,day:s.day_of_week,startTime:s.start_time,endTime:s.end_time,slotDuration:s.slot_duration,isOPD:true
        })))
      return
    }
    const { data } = await api.get<{data: Schedule[]}>('/api/schedules')
    setRows(data.data.filter(row => row.doctorId === doctorId && row.isOPD))
  }

  useEffect(() => {
    load().catch(() => setError('Could not load schedule.'))
  }, [doctorId])

  async function update(action: () => Promise<unknown>) {
    setBusy(true)
    setError('')
    try {
      await action()
      await load()
    } catch (err: any) {
      setError(err.response?.data?.message || 'Schedule update failed.')
    } finally {
      setBusy(false)
    }
  }

  function add(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    update(() => api.post('/api/schedules', {
      ...fields, doctor_id: doctorId, is_opd: 1, is_ipd: 0,
      break_start: fields.break_start || null, break_end: fields.break_end || null,
      max_patients: fields.max_patients || null
    }))
  }

  return <div className="card card-body">
    <h5>Outpatient hours</h5>
    {error && <div role="alert" className="alert alert-danger">{error}</div>}
    {!rows.length && !error && <p>No weekly hours scheduled.</p>}
    {rows.map(row => <div key={row.id} className="d-flex align-items-center justify-content-between py-2 border-bottom">
      <span>{row.day} · {row.startTime.slice(0,5)}–{row.endTime.slice(0,5)}<br />{row.slotDuration} min slots</span>
      <button className="btn btn-sm btn-light" disabled={busy} onClick={() => {
        if (confirm('Remove weekly hours? Existing appointments will be kept.')) update(() => api.delete('/api/schedules/' + row.id))
      }}>Remove</button>
    </div>)}
    <details className="mt-3">
      <summary>Add weekly hours</summary>
      <form onSubmit={add} className="row g-2 mt-2">
        <label>Day<select name="day_of_week" className="form-select">
          {['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].map(day => <option key={day}>{day}</option>)}
        </select></label>
        {Object.entries({start_time:'From',end_time:'Until',break_start:'Break start',break_end:'Break end'}).map(([name,label]) =>
          <label key={name} className="col-6">{label}<input type="time" name={name} className="form-control" required={!name.startsWith('break')} /></label>)}
        <label className="col-6">Minutes per slot<input className="form-control" type="number" min="1" name="slot_duration" defaultValue="15" required /></label>
        <label className="col-6">Patient limit<input className="form-control" type="number" min="1" name="max_patients" /></label>
        <button disabled={busy} className="btn btn-primary mt-3">Save hours</button>
      </form>
    </details>
  </div>
}
