import api from '@/utils/axiosInstance'
import {base,useClinical,useSave} from '../doctor/clinical'

export default function VisitFeedback(){
  const {data,state,reload}=useClinical<{appointment_id:number,doctor:string,patient:string,date:string}[]>('/feedback')
  const {save,feedback,busy}=useSave()
  function submit(e:React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const body=new FormData(e.currentTarget)
    save(async()=>{
      await api.post(base+'/feedback/'+body.get('visit'),{rating:Number(body.get('rating')),feedback:body.get('feedback')})
      reload()
    },'Thank you for your feedback.')
  }
  return <section className="content pt-0">
    {state}{feedback}
    {!!data?.length && <form onSubmit={submit} className="card card-body">
      <h4 className="mb-3">Review a completed visit</h4>
      <fieldset disabled={busy} className="row g-3 align-items-end">
        <label className="col-md-5">Visit<select name="visit" className="form-select" required>{data.map(v=>
          <option value={v.appointment_id} key={v.appointment_id}>{v.date} · {v.doctor} · {v.patient} · #{v.appointment_id}</option>)}</select></label>
        <label className="col-md-2">Rating<select name="rating" className="form-select" required><option value="">Choose</option>
          {[1,2,3,4,5].map(n=><option key={n} value={n}>{n} / 5</option>)}</select></label>
        <label className="col-md-3">Feedback (optional)<input name="feedback" className="form-control" maxLength={1000} /></label>
        <div className="col-auto"><button className="btn btn-primary">Submit review</button></div>
      </fieldset>
    </form>}
  </section>
}
