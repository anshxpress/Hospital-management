import { useState } from 'react'
import api from '@/utils/axiosInstance'

export default function ReportLink({url,id,clinical=false,patient}:{url?:string,id:number,clinical?:boolean,patient?:number}) {
  const [busy,setBusy] = useState(false)
  if (!url) return <>—</>
  if (/^https?:\/\//i.test(url)) return <a href={url} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-primary">View</a>
  if (url !== '/api/lab/reports/'+id) return <>Unavailable</>
  async function download() {
    setBusy(true)
    try {
      const res = await api.get((patient ? '/api/portal/'+patient+'/reports/' : clinical ? '/api/clinical/reports/' : '/api/lab/reports/')+id,{responseType:'blob'})
      const link = document.createElement('a')
      link.href = URL.createObjectURL(res.data)
      link.download = 'report-'+id+'.pdf'
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(link.href), 30000)
    } catch { alert('Unable to download this report. Try again.') }
    finally { setBusy(false) }
  }
  return <button type="button" className="btn btn-sm btn-primary" disabled={busy} onClick={download}>Download PDF</button>
}
