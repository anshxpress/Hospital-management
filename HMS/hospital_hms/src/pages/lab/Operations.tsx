import {useState} from 'react'
import {Link,useLocation} from 'react-router-dom'
import api from '@/utils/axiosInstance'
import {timestamp,useResource} from '@/utils/useResource'
import {Field,Form,Section,Sheet,Preferences,Notifications} from '@/components/Department'

const base='/api/lab'
type Lot={id:number,item:string,unit:string,lot:string,quantity:number,reorder_level:number,expiry:string,days:number,version:number}
type Movement={id:number,created_at:string,item:string,lot:string,delta:number,balance:number,unit:string,staff:string,reason:string}
type Asset={id:number,asset_tag:string,name:string,location:string,status:string,service_due:string,days:number,version:number}
type Service=Asset & {created_at:string,note:string,staff:string}
type Summary={category:string,total:number,pending:string,active:string,completed:string,urgent:string,days:string|null}

function Stock(){
  const {data,state,reload}=useResource<{lots:Lot[],history:Movement[]}>(base+'/stock')
  const [selected,choose]=useState<Lot>()
  const [filter,setFilter]=useState('')
  const refresh=()=>{choose(undefined);reload()}
  const lots=data?.lots.filter(l=>[l.item,l.lot].join(' ').toLowerCase().includes(filter.trim().toLowerCase()))
  return <>
    <Section title={selected?'Adjust '+selected.item+' / '+selected.lot:'Receive a new lot'}
      actions={selected && <button className="btn btn-light" onClick={()=>choose(undefined)}>Cancel</button>}>
      <Form key={selected?.id || 0} label={selected?'Record movement':'Receive lot'} success="Stock saved." submit={async fields=>{
        if(selected) await api.post(base+'/stock/'+selected.id,{...fields,version:selected.version})
        else await api.post(base+'/stock',fields)
        refresh()
      }}>
        {selected?<>
          <label className="col-md-3">Movement<select className="form-select" name="action" required>
            <option value="">Choose movement</option>
            {selected.days>0 && <><option>Used</option><option>Received</option></>}<option>Discarded</option>
          </select></label>
          <Field label="Reason or reference" name="note" maxLength={180}/>
        </>:<>
          <Field label="Supply or reagent" name="item" maxLength={120}/>
          <Field label="Lot number" name="lot" maxLength={80}/>
          <Field label="Unit" placeholder="e.g. box" name="unit" maxLength={32}/>
          <Field label="Expiry date" name="expiry" type="date"/>
          <Field label="Reorder at" name="reorder_level" type="number" min={0}/>
        </>}
        <Field label="Quantity" name="quantity" type="number" min={1}/>
      </Form>
    </Section>
    <Section title="Reagents and supplies" actions={<button className="btn btn-light" onClick={refresh}>Refresh</button>}>
      <input type="search" className="form-control mb-3" aria-label="Filter stock" placeholder="Find a supply or lot" value={filter} onChange={e=>setFilter(e.target.value)}/>
      {state}
      {lots && !lots.length && <p>No matching lots.</p>}
      {!!lots?.length && <Sheet columns={['Supply','Lot','Expiry','On hand','Reorder at','Action']}>
        {lots.map(l=><tr key={l.id}><td>{l.item}</td><td>{l.lot}</td>
          <td>{l.expiry} {l.days<=0 && <b className="text-danger">Expired</b>}</td>
          <td>{l.quantity} {l.unit} {l.quantity<=l.reorder_level && <b className="text-warning">Low stock</b>}</td><td>{l.reorder_level}</td>
          <td><button className="btn btn-sm btn-outline-primary" onClick={()=>choose(l)}>Adjust</button></td>
        </tr>)}
      </Sheet>}
    </Section>
    {!!data?.history.length && <Section title="Movement history">
      <Sheet columns={['Recorded','Supply / lot','Change','Balance','Reason','Staff']}>
        {data.history.map(m=><tr key={m.id}><td>{timestamp(m.created_at)}</td><td>{m.item} / {m.lot}</td>
          <td>{m.delta}</td><td>{m.balance} {m.unit}</td><td>{m.reason}</td><td>{m.staff}</td></tr>)}
      </Sheet>
    </Section>}
  </>
}

function Equipment(){
  const {data,state,reload}=useResource<{assets:Asset[],history:Service[]}>(base+'/equipment')
  const [asset,choose]=useState<Asset>()
  const refresh=()=>{choose(undefined);reload()}
  return <>
    <Section title={asset?'Service update · '+asset.asset_tag:'Register equipment'}
      actions={asset && <button className="btn btn-light" onClick={()=>choose(undefined)}>Cancel</button>}>
      <Form label={asset?'Save service update':'Register asset'} key={asset?.id || 0} success="Equipment registered." submit={async fields=>{
        if(asset) {
          if(fields.status==='Retired' && !confirm('Permanently retire '+asset.asset_tag+'?')) return false
          await api.put(base+'/equipment/'+asset.id,{...fields,version:asset.version})
        } else await api.post(base+'/equipment',fields)
        refresh()
      }}>
        {!asset && <><Field label="Asset tag" name="asset_tag" maxLength={60}/><Field label="Equipment name" name="name" maxLength={120}/></>}
        <Field label="Location" name="location" maxLength={100} defaultValue={asset?.location}/>
        <label className="col-md-3">Status<select className="form-select" name="status" defaultValue={asset?.status}>
          <option>Available</option><option>Maintenance</option><option>Out of service</option>
          {asset && <option>Retired</option>}
        </select></label>
        <Field label="Service due" type="date" name="service_due" defaultValue={asset?.service_due}/>
        <Field label="Log entry" name="note" maxLength={300}/>
      </Form>
    </Section>
    <Section title="Equipment register" actions={<button className="btn btn-light" onClick={refresh}>Refresh</button>}>
      {state}
      {data && !data.assets.length && <p>No equipment registered.</p>}
      {!!data?.assets.length && <Sheet columns={['Tag','Name','Location','Status','Service due','Action']}>
        {data.assets.map(a=><tr key={a.id}><td>{a.asset_tag}</td><td>{a.name}</td><td>{a.location}</td><td>{a.status}</td>
          <td>{a.status!=='Retired' && <span className={a.days<=0?'text-danger':''}>{a.service_due} {a.days<=0 && '· Due'}</span>}</td>
          <td>{a.status!=='Retired' && <button className="btn btn-outline-primary btn-sm" onClick={()=>choose(a)}>Update</button>}</td></tr>)}
      </Sheet>}
    </Section>
    {!!data?.history.length && <Section title="Service history">
      <Sheet columns={['Recorded','Tag','Location','Status','Service due','Entry','Staff']}>
        {data.history.map(h=><tr key={h.id}><td>{timestamp(h.created_at)}</td><td>{h.asset_tag}</td><td>{h.location}</td>
          <td>{h.status}</td><td>{h.service_due}</td><td>{h.note}</td><td>{h.staff}</td></tr>)}
      </Sheet>
    </Section>}
  </>
}

function ReportTable({query}:{query:string}){
  const {data,state,reload}=useResource<Summary[]>(base+'/reports?'+query)
  const total=(key:'total'|'completed'|'urgent')=>data?.reduce((n,row)=>n+Number(row[key]),0)
  const range=new URLSearchParams(query)
  return <Section title="Workload by test category" actions={<div className="d-flex gap-2 d-print-none">
    <button className="btn btn-light" onClick={reload}>Refresh</button>
    <button className="btn btn-primary" disabled={!data?.length} onClick={()=>window.print()}>Print report</button>
  </div>}>
    <p>Request dates · {range.get('from') || 'Beginning'} through {range.get('to') || 'Latest'}. Cancelled tests are excluded.</p>
    {state}
    {data && !data.length && <p>No tests for this period.</p>}
    {!!data?.length && <>
      <div className="row g-3 mb-4">
        {([['Total requests','total'],['Completed','completed'],['Urgent outstanding','urgent']] as const).map(([label,key])=>
          <div className="col-sm-4" key={key}><div className="border rounded p-3">{label}<h3>{total(key)}</h3></div></div>)}
      </div>
      <Sheet columns={['Category','Requests','Pending','Processing','Completed','Urgent open','Avg. days']}>
        {data.map(r=><tr key={r.category}><td>{r.category || 'Other'}</td><td>{r.total}</td><td>{r.pending}</td>
          <td>{r.active}</td><td>{r.completed}</td><td>{r.urgent}</td><td>{r.days??'—'}</td></tr>)}
      </Sheet>
      <small>Average days measures calendar days from request to report for completed tests with valid dates.</small>
    </>}
  </Section>
}

function Reports(){
  const [query,setQuery]=useState('')
  return <>
    <div className="d-print-none">
      <Section title="Filter requests" actions={<Link to="/lab/results">Individual results and PDFs</Link>}>
        <form className="row g-3 align-items-end" onSubmit={e=>{
          e.preventDefault()
          setQuery(new URLSearchParams(Object.fromEntries(new FormData(e.currentTarget)) as Record<string,string>).toString())
        }} onReset={()=>setQuery('')}>
          <Field label="From" type="date" name="from" required={false}/>
          <Field label="Through" type="date" name="to" required={false}/>
          <div className="col-auto"><button className="btn btn-primary">Apply dates</button> <button className="btn btn-light" type="reset">Clear</button></div>
        </form>
      </Section>
    </div>
    <ReportTable key={query} query={query}/>
  </>
}

const screens:Record<string,[string,React.ReactNode]>={
  stock:['Lab stock',<Stock/>],equipment:['Lab equipment',<Equipment/>],reports:['Lab reports',<Reports/>],
  notifications:['Lab notifications',<Notifications area="lab"/>],settings:['Lab settings',<Preferences area="lab"/>]
}
export default function Operations(){
  const page=useLocation().pathname.split('/').filter(Boolean).pop()!
  const [title,view]=screens[page]
  return <main className="content" key={page}><h2 className="mb-4">{title}</h2>{view}</main>
}
