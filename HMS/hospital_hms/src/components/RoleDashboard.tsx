import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '@/utils/axiosInstance'

type Row = Record<string,string|number|null>
type Summary = { counts:Record<string,number>, rows:Row[] }
type Props = {
  title:string, section:string, labels:Record<string,string>, columns:Record<string,string>,
  action?:[string,string], detail?:[string,string]
}

export default function RoleDashboard({title,section,labels,columns,action,detail}:Props) {
  const [summary,setSummary] = useState<Summary>()
  const [failed,setFailed] = useState(false)
  const [version,setVersion] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    setFailed(false)
    setSummary(undefined)
    api.get<{data:Summary}>('/api/dashboard',{signal:controller.signal})
      .then(({data}) => { if (!controller.signal.aborted) setSummary(data.data) })
      .catch(() => { if (!controller.signal.aborted) setFailed(true) })
    return () => controller.abort()
  },[version])
  return <div className="content">
    <div className="d-flex align-items-center justify-content-between mb-4 gap-3 flex-wrap">
      <h2 className="fw-bold mb-0">{title}</h2>
      <div className="d-flex gap-2">
        <button className="btn btn-light" disabled={!failed && !summary} onClick={()=>setVersion(v=>v+1)}>{failed?'Retry':'Refresh'}</button>
        {action && <Link className="btn btn-primary" to={action[0]}>{action[1]}</Link>}
      </div>
    </div>
    {failed ? <div className="alert alert-danger" role="alert">Could not load the dashboard. Retry to get current records.</div> : !summary ?
      <p role="status">Loading dashboard…</p> : <>
      <div className="row">
        {Object.entries(labels).map(([key,label])=><div key={key} className="col-sm-6 col-xl">
          <div className="card card-body"><span className="text-muted mb-2">{label}</span>
            <h3 className="text-primary mb-0">{summary.counts[key]}</h3></div>
        </div>)}
      </div>
      <section className="card">
        <h4 className="card-header">{section}</h4>
        {summary.rows.length ? <div className="table-responsive">
          <table className="table table-hover mb-0">
            <thead><tr>{Object.entries(columns).map(([key,label])=><th key={key}>{label}</th>)}</tr></thead>
            <tbody>{summary.rows.map((row,index)=><tr key={index}>
              {Object.keys(columns).map((key,i)=><td key={key}>
                {!i && detail ? <Link to={detail[0]+row[detail[1]]}>{row[key]}</Link> : row[key] ?? '—'}
              </td>)}
            </tr>)}</tbody>
          </table>
        </div> : <p className="card-body text-muted mb-0">No matching records.</p>}
      </section>
    </>}
  </div>
}
