import {useState} from 'react'
import {Link,useLocation} from 'react-router-dom'
import api from '@/utils/axiosInstance'
import {timestamp,useResource,useSave} from '@/utils/useResource'
import {Field,Form,Section,Sheet,Preferences,Notifications} from '@/components/Department'
import type {Item} from '../doctor/clinical'

const base='/api/pharmacy'
type Line=Item & {appointment_id:number,line_number:number,patient_id:number,full_name:string,signed_name:string,registration:string,signed_at:string}
type Medicine={medicine_id:number,medicine_name:string,dosage_forms?:string}
type Batch=Medicine & {batch_id:number,batch_number:string,quantity_available:number,selling_price:string,expiry:string}
type Order=Medicine & {id:number,supplier:string,quantity:number,unit_cost:string,total:string,status:string,batch_number:string,created_at:string}
type Sale={id:number,appointment_id:number,line_number:number,patient_id:number,full_name:string,staff:string,batch_number:string,
  prescribed:string,quantity:number,unit_price:string,total:string,method:string,created_at:string,withdrawn_at:string,sale_date:string}
const normalize=(value:string)=>value.trim().toLowerCase().replace(/\s+/g,' ')
const currency=(value:string|number)=>'Rs. '+Number(value).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})

function Prescriptions() {
  const {data,state,reload}=useResource<{lines:Line[],batches:Batch[]}>(base+'/prescriptions')
  const [search,setSearch]=useState('')
  const {busy,feedback,save}=useSave()
  const lines=data?.lines.filter(l=>normalize([l.full_name,l.patient_id,l.medicine,l.appointment_id].join(' ')).includes(normalize(search)))
  return <>
    <Section title="Signed prescriptions" actions={<button className="btn btn-light" onClick={reload}>Refresh</button>}>
      <input className="form-control" type="search" placeholder="Find a patient, visit or medicine" aria-label="Search prescriptions" value={search} onChange={e=>setSearch(e.target.value)}/>
      <p className="mt-3 mb-0">Record each line once, in full. Confirm the quantity against the signed order and verify the patient before handing over stock. Record only payments already received.</p>
      {state}{feedback}
      {lines && !lines.length && <p className="mt-2">No matching unfilled items.</p>}
    </Section>
    {lines?.map(l=>{
      const matches=data!.batches.filter(b=>normalize([b.medicine_name,b.dosage_forms].filter(Boolean).join(' '))===normalize(l.medicine))
      return <Section key={l.appointment_id+'-'+l.line_number} title={l.full_name+' (#'+l.patient_id+')'}
        actions={<span>Visit #{l.appointment_id} · Line {l.line_number}</span>}>
        <p>Signed by {l.signed_name} · {l.registration} · {timestamp(l.signed_at)}</p>
        <h5>{l.medicine}</h5>
        <div>{l.units?'Prescribed supply · '+l.units+' units':'No unit count on record. Verify the full quantity with the prescriber before supplying.'}</div><p>{[l.dose,l.route,l.frequency,l.duration,l.instructions].filter(Boolean).join(' · ')}</p>
        {!matches.length ? <p className="alert alert-warning mb-0">No available priced batch matches the signed name and strength. <Link to="/pharmacy/stock">Review inventory</Link></p> :
          <Dispense line={l} matches={matches} disabled={busy} post={async fields=>{
            await save(async()=>{
              await api.post(base+'/dispense',{...fields,appointment_id:l.appointment_id,line_number:l.line_number})
              reload()
            },'Dispensed. The sale and stock movement were recorded.')
          }}/>}
      </Section>
    })}
  </>
}

function Dispense({line,matches,disabled,post}:{line:Line,matches:Batch[],disabled:boolean,post:(values:object)=>Promise<void>}) {
  const [batchId,choose]=useState('')
  const [quantity,setQuantity]=useState(line.units || '')
  const selected=matches.find(b=>String(b.batch_id)===batchId)
  const total=selected && quantity ? currency(Number(selected.selling_price)*Number(quantity)) : ''
  return <form onSubmit={e=>{
    e.preventDefault()
    if(!selected || !confirm('Confirm full supply of '+quantity+' × '+line.medicine+' from '+selected.batch_number+' to '+line.full_name+' (#'+line.patient_id+') for '+total+'?')) return
    const method=new FormData(e.currentTarget).get('method')
    post({batch_id:batchId,quantity,method,unit_price:selected.selling_price,verified:true})
  }}>
    <fieldset disabled={disabled} className="row g-3 align-items-end">
      <label className="col-md-6">Batch<select required name="batch_id" className="form-select" value={batchId} onChange={e=>choose(e.target.value)}>
        <option value="">Choose a lot</option>
        {matches.map(b=><option key={b.batch_id} value={b.batch_id}>{b.batch_number} · {b.dosage_forms} · {b.quantity_available} left · {b.expiry} · {currency(b.selling_price)}</option>)}
      </select></label>
      <Field label="Units to supply" name="quantity" type="number" min={1} max={selected?.quantity_available} readOnly={!!line.units} value={quantity} onChange={e=>setQuantity(e.target.value)}/>
      <label className="col-md-3">Payment<select className="form-select" name="method" required key={batchId}>
        {selected && !Number(selected.selling_price)?<option>No charge</option>:<>
          <option value="">Choose method</option><option>Cash</option><option>Card</option><option>Transfer</option>
        </>}
      </select></label>
      <label className="col-md-8"><input type="checkbox" required className="form-check-input me-2" key={batchId+':'+quantity}/>I verified the patient, item, strength, quantity and payment.</label>
      <div className="col-md-4 text-end"><button className="btn btn-primary" disabled={!selected || Number(quantity)>selected.quantity_available}>Dispense {total}</button></div>
    </fieldset>
  </form>
}

function History({sales}:{sales:boolean}) {
  const {data,state,reload}=useResource<Sale[]>(base+'/dispense')
  const [day,setDay]=useState('')
  const [search,setSearch]=useState('')
  const rows=data?.filter(s=>(!day || s.sale_date===day) && normalize([s.id,s.full_name,s.prescribed,s.batch_number,s.patient_id,s.method].join(' ')).includes(normalize(search)))
  const cents=rows?.reduce((n,row)=>n+Math.round(Number(row.total)*100),0) || 0
  return <Section title={sales?'Recorded sales':'Dispensed items'} actions={<button className="btn btn-light" onClick={reload}>Refresh</button>}>
    <div className="d-flex gap-2 mb-3 flex-wrap">
      <input className="form-control w-auto flex-grow-1" type="search" aria-label="Search transactions" placeholder="Search receipts, medicines, batches or patients" value={search} onChange={e=>setSearch(e.target.value)}/>
      <input className="form-control w-auto" aria-label="Transaction date" type="date" value={day} onChange={e=>setDay(e.target.value)}/>
    </div>
    {state}
    {rows && <p>{rows.length} transactions {sales && <strong>· {currency(cents/100)}</strong>}</p>}
    {!!rows?.length && <Sheet columns={['Receipt','Patient','Item and lot','Units',...(sales?['Price','Method','Total']:['Visit / line']),'Recorded by']}>
      {rows.map(s=><tr key={s.id}>
        <td>#{s.id}<div className="small">{timestamp(s.created_at)}</div></td>
        <td>{s.full_name} (#{s.patient_id})</td>
        <td>{s.prescribed}<div className="text-muted">{s.batch_number}</div>{s.withdrawn_at && <span className="text-danger">Prescription later withdrawn</span>}</td>
        <td>{s.quantity}</td>
        {sales?<><td>{currency(s.unit_price)}</td><td>{s.method}</td><td>{currency(s.total)}</td></>:<td>#{s.appointment_id} / {s.line_number}</td>}
        <td>{s.staff}</td>
      </tr>)}
    </Sheet>}
    <Link className="mt-3" to={sales?'/pharmacy/dispense':'/pharmacy/sales'}>{sales?'Dispense log':'View sales'}</Link>
  </Section>
}

function Orders(){
  const orders=useResource<Order[]>(base+'/orders')
  const catalog=useResource<Medicine[]>('/api/medicines')
  const {save,busy,feedback}=useSave()
  const [selected,setSelected]=useState<number>()
  const order=orders.data?.find(o=>o.id===selected && o.status==='Open')
  return <>
    <Section title="New purchase order">
      {catalog.state}
      <Form label="Place order" success="Purchase order recorded." submit={async fields=>{
        await api.post(base+'/orders',fields)
        orders.reload()
      }}>
        <label className="col-md-3">Medicine<select className="form-select" required name="medicine_id">
          <option value="">Choose a medicine</option>{catalog.data?.map(m=><option key={m.medicine_id} value={m.medicine_id}>{m.medicine_name} {m.dosage_forms}</option>)}
        </select></label>
        <Field label="Supplier" name="supplier" maxLength={150}/>
        <Field label="Units" name="quantity" type="number" min={1}/>
        <Field label="Unit cost (Rs.)" name="unit_cost" type="number" step="0.01" min={0}/>
      </Form>
      <small>Orders are recorded internally. Contact the supplier separately.</small>
    </Section>
    {order && <Section key={order.id} title={'Receive order #'+order.id+' · '+order.quantity+' × '+order.medicine_name}
      actions={<button className="btn btn-light" onClick={()=>setSelected(undefined)}>Close</button>}>
      <Form label="Receive full order" success="Received." submit={async fields=>{
        await api.put(base+'/orders/'+order.id,{...fields,status:'Received'})
        setSelected(undefined)
        orders.reload()
      }}>
        <Field label="Batch number" name="batch_number" maxLength={80}/>
        <Field label="Expiry" name="expiry_date" type="date"/>
        <Field label="Final unit price (Rs.)" name="selling_price" type="number" step="0.01" min={0}/>
      </Form>
    </Section>}
    <Section title="Purchase history" actions={<button className="btn btn-light" onClick={orders.reload}>Refresh</button>}>
      {feedback}{orders.state}
      {orders.data && !orders.data.length && <p>No orders recorded.</p>}
      {!!orders.data?.length && <Sheet columns={['Order','Medicine','Supplier','Units','Cost','Status','Receipt']}>
        {orders.data.map(o=><tr key={o.id}><td>#{o.id}<div className="small">{timestamp(o.created_at)}</div></td><td>{o.medicine_name}</td><td>{o.supplier}</td>
          <td>{o.quantity}</td><td>{currency(o.total)}</td><td>{o.status}</td>
          <td>{o.status==='Open'?<>
            <button className="btn btn-sm btn-primary me-2" disabled={busy} onClick={()=>setSelected(o.id)}>Receive</button>
            <button className="btn btn-sm btn-outline-danger" disabled={busy} onClick={()=>{
              if(confirm('Cancel order #'+o.id+'?')) save(async()=>{
                await api.put(base+'/orders/'+o.id,{status:'Cancelled'})
                orders.reload()
              },'Order cancelled.')
            }}>Cancel</button>
          </>:o.batch_number}</td>
        </tr>)}
      </Sheet>}
    </Section>
  </>
}

const screens:Record<string,[string,React.ReactNode]>={
  prescriptions:['Prescriptions',<Prescriptions/>],dispense:['Dispense log',<History sales={false}/>],
  sales:['Sales',<History sales/>],orders:['Purchase orders',<Orders/>],
  notifications:['Pharmacy notifications',<Notifications area="pharmacy"/>],
  settings:['Pharmacy settings',<Preferences area="pharmacy"/>]
}
export default function Operations(){
  const page=useLocation().pathname.split('/').filter(Boolean).pop()!
  const [title,view]=screens[page]
  return <main className="content" key={page}><h2 className="mb-4">{title}</h2>{view}</main>
}
