import type {ReactNode} from 'react'
import {Link} from 'react-router-dom'
import api from '@/utils/axiosInstance'
import {useResource,useSave} from '@/utils/useResource'

export function Section({title,children,actions}:{title:string,children:ReactNode,actions?:ReactNode}) {
  return <section className="card card-body">
    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
      <h4 className="mb-0">{title}</h4>{actions}
    </div>
    {children}
  </section>
}

export function Sheet({columns,children}:{columns:string[],children:ReactNode}) {
  return <div className="table-responsive">
    <table className="table align-middle"><thead><tr>{columns.map(name=><th key={name}>{name}</th>)}</tr></thead>
      <tbody>{children}</tbody>
    </table>
  </div>
}

export function Field({label,...props}:{label:string}&React.InputHTMLAttributes<HTMLInputElement>) {
  return <label className="col-md-4 col-lg-3">{label}
    <input className="form-control" required {...props}/>
  </label>
}

export function Form({submit,label,success,children}:{submit:(fields:Record<string,string>)=>Promise<void|false>,label:string,success:string,children:ReactNode}) {
  const {save,busy,feedback}=useSave()
  return <form onSubmit={e=>{
    e.preventDefault()
    const form=e.currentTarget
    const fields=Object.fromEntries(new FormData(form)) as Record<string,string>
    save(async()=>{
      if (await submit(fields)===false) return false
      form.reset()
    },success)
  }}>
    <fieldset disabled={busy} className="row align-items-end g-3 mb-3">
      {children}
      <div className="col-auto"><button className="btn btn-primary">{label}</button></div>
    </fieldset>
    {feedback}
  </form>
}

export function Preferences({area}:{area:'pharmacy'|'lab'}) {
  const path='/api/'+area+'/settings'
  const {data,state,setData}=useResource<{warning_days:number,show_queue:number}>(path)
  const {save,feedback,busy}=useSave()
  return <Section title="Notification preferences">
    {state}
    {data && <form onSubmit={e=>{
      e.preventDefault()
      const fields=new FormData(e.currentTarget)
      const warning_days=Number(fields.get('warning_days')), show_queue=fields.has('show_queue')
      save(async()=>{
        await api.put(path,{warning_days,show_queue})
        setData({warning_days,show_queue:Number(show_queue)})
      },'Notification preferences saved.')
    }}>
      <p>Choose which in-app reminders appear for your account. These settings do not change expiry or stock rules.</p>
      <fieldset disabled={busy}>
        <Field name="warning_days" label="Days of advance warning" type="number" min={1} max={365} defaultValue={data.warning_days}/>
        <p className="mt-2 text-muted">{area==='lab'?'For lot expiry and equipment service dates.':'For medicine batch expiry.'}</p>
        <label className="mb-3"><input type="checkbox" className="form-check-input me-2" name="show_queue" defaultChecked={!!data.show_queue}/>
          {area==='lab'?'Include open test requests':'Include open orders and unfilled prescriptions'}
        </label>
        <div><button className="btn btn-primary">Save preferences</button></div>
      </fieldset>
      {feedback}
    </form>}
  </Section>
}

export function Notifications({area}:{area:'pharmacy'|'lab'}) {
  const {data,state,reload}=useResource<{title:string,target:string,detail:string}[]>('/api/'+area+'/notifications')
  return <Section title="Current reminders" actions={<button className="btn btn-light" onClick={reload}>Refresh</button>}>
    {state}
    {data && !data.length && <p>No alerts at the moment.</p>}
    {data?.map((a,i)=><Link key={i} to={'/'+area+'/'+a.target} className="d-flex align-items-center gap-3 border-top py-3">
      <i className="ti ti-bell fs-20"/><div className="flex-grow-1"><strong>{a.title}</strong><div className="text-muted">{a.detail}</div></div><i className="ti ti-chevron-right"/>
    </Link>)}
    <Link to={'/'+area+'/settings'} className="mt-3">Notification preferences</Link>
  </Section>
}
