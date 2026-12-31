import {useEffect, useState} from 'react'
import {doctorService} from '@/services/doctorService'
import type {Doctor} from '@/types'
import api from '@/utils/axiosInstance'
import {base,useClinical,useSave} from '@/pages/doctor/clinical'

export default function DoctorLink({userId,changed}:{userId:number,changed:()=>void}) {
  const path='/accounts/'+userId
  const link=useClinical<{doctor_id:number}|null>(path)
  const [options,setOptions]=useState<Doctor[]>([])
  const [selected,setSelected]=useState('')
  const [failed,setFailed]=useState(false)
  const {busy,feedback,save}=useSave()
  useEffect(()=>{doctorService.getDoctors().then(setOptions).catch(()=>setFailed(true))},[])
  const current=link.data?.doctor_id
  const update=(next:number|null)=>{
    if (!confirm(current ? 'Changing this link clears all patient assignments and signs this doctor out. Continue?' :
      'Confirm the selected profile belongs to this user. Link it now?')) return
    save(async()=>{
      await api.put(base+path,{doctor_id:next})
      link.reload()
      if(current) changed()
      setSelected('')
    },next?'Profile linked.':'Profile unlinked.')
  }
  return <div className="border-bottom mb-3 pb-3">
    <h6>Doctor profile {current ? ' · #'+current : ''}</h6>
    {link.state}{feedback}
    {failed && <p role="alert">Could not load doctor profiles.</p>}
    <div className="d-flex gap-2 flex-wrap">
      <select aria-label="Doctor profile" className="form-select w-auto" disabled={busy || link.data===undefined}
        value={selected || current || ''} onChange={e=>setSelected(e.target.value)}>
        <option value="">Select doctor</option>
        {options.map(d=><option key={d.id} value={Number(d.id.replace('DOC-',''))}>{d.id} · {d.name} · {d.licenseNumber || 'Registration needs review'}</option>)}
      </select>
      <button type="button" className="btn btn-outline-primary" disabled={!selected || Number(selected)===current || busy}
        onClick={()=>update(Number(selected))}>Link profile</button>
      {current && <button className="btn btn-outline-danger" disabled={busy} onClick={()=>update(null)}>Unlink profile</button>}
    </div>
  </div>
}
