import { Link, useNavigate } from "react-router-dom"
import { useEffect, useState } from "react"
import axios from '@/utils/axiosInstance'

export default function AdmitPatient() {

  const navigate = useNavigate()


  const [wards, setWards] = useState<any[]>([])
  const [rooms, setRooms] = useState<any[]>([])
  const [beds, setBeds] = useState<any[]>([])  
  const [doctors, setDoctors] = useState<any[]>([])
  const [patients, setPatients] = useState<any[]>([])
  const [patientQuery, setPatientQuery] = useState("")

  const [form, setForm] = useState({
    patient_id: "",
    doctor_id: "",
    admission_type: "EMERGENCY",
    reason: "",
    ward_id: "",
    room_id: "",
    bed_id: "",
    attendant_name: "",
    attendant_phone: "",
    initial_deposit: ""
  })

  const [retry, setRetry] = useState(0)
  const [initialError, setInitialError] = useState(false)
  const [locationError, setLocationError] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    const config = { signal:controller.signal }
    setInitialError(false)
    Promise.all([axios.get('/api/patients',config), axios.get('/api/ipd/wards',config), axios.get('/api/ipd/ipd-doctors',config)])
      .then(([people, units, clinicians]) => {
        if (controller.signal.aborted) return
        const lists = [people,units,clinicians].map(({data})=>Array.isArray(data) ? data : data.data)
        if (!lists.every(Array.isArray)) throw new Error('Missing admission data')
        setPatients(lists[0])
        setWards(lists[1])
        setDoctors(lists[2])
      }).catch(()=>{ if (!controller.signal.aborted) setInitialError(true) })
    return () => controller.abort()
  }, [retry])

  useEffect(() => {
    const controller = new AbortController()
    setLocationError(false)
    if (!form.ward_id) return
    const path = form.room_id ? '/api/ipd/available-beds/'+form.room_id : '/api/ipd/rooms/'+form.ward_id
    axios.get(path,{signal:controller.signal}).then(({data})=>{
      const rows = Array.isArray(data) ? data : data.data
      if (!Array.isArray(rows)) throw new Error('Missing locations')
      if (!controller.signal.aborted) (form.room_id ? setBeds : setRooms)(rows)
    }).catch(()=>{ if (!controller.signal.aborted) setLocationError(true) })
    return () => controller.abort()
  }, [form.ward_id,form.room_id,retry])

  const handleWardChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setForm({...form,ward_id:e.target.value,room_id:'',bed_id:''})
    setRooms([])
    setBeds([])
  }
  const handleRoomChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setForm({...form,room_id:e.target.value,bed_id:''})
    setBeds([])
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {

    e.preventDefault()

    try {

      await axios.post("/api/ipd/admit", form)

      alert("Patient admitted successfully")

      navigate("/admin/ipd/admissions")

    } catch (err) {
      console.error(err)
      alert((err as any).response?.data?.message || "Error admitting patient")
    }
  }

  return (
    <div className="content pb-0">

      {/* Header */}
      <div className="d-md-flex d-block align-items-center justify-content-between page-breadcrumb mb-4">
        <div className="my-auto mb-2">
          <h2 className="mb-1 fw-bold">Admit Patient</h2>
          <nav>
            <ol className="breadcrumb mb-0">
              <li className="breadcrumb-item">
                <Link to="/admin/dashboard">
                  <i className="ti ti-smart-home"></i>
                </Link>
              </li>
              <li className="breadcrumb-item active">Admit Patient</li>
            </ol>
          </nav>
        </div>
      </div>

      <div className="row">

        <div className="col-12">

          <div className="card">

            <div className="card-header">
              <h5 className="card-title mb-0">Admission Details</h5>
            </div>

            <div className="card-body">

              {(initialError || locationError) && <div role="alert" className="alert alert-danger">
                {initialError ? 'Unable to load patients, wards or doctors.' : 'Unable to load rooms or beds.'}
                <button className="btn btn-link" onClick={() => setRetry(n=>n+1)}>Retry</button>
              </div>}
              <form onSubmit={handleSubmit}>

                <div className="row">

                  <div className="col-md-6 mb-3">
                    <label className="form-label">Patient</label>
                    <input type="search" className="form-control mb-1" placeholder="Search by name, ID or phone"
                      value={patientQuery} onChange={e => { setPatientQuery(e.target.value); setForm({ ...form, patient_id: '' }) }} />
                    <select required name="patient_id" className="form-select" value={form.patient_id} onChange={handleChange}>
                      <option value="">Select a patient</option>
                      {patients.filter(row => [row.name,row.phone,row.id].some(value => String(value).toLowerCase().includes(patientQuery.toLowerCase())))
                        .map(row => <option key={row.id} value={row.id}>#{row.id} · {row.name} · {row.phone}</option>)}
                    </select>
                  </div>

                  <div className="col-md-6 mb-3">
                    <label className="form-label">Doctor</label>
                    <select
                      className="form-control"
                      name="doctor_id"
                      onChange={handleChange}
                      required
                    >
                      <option value="">Select Doctor</option>

                      {Array.isArray(doctors) && doctors.map(d => (
                        <option key={d.doctor_id} value={d.doctor_id}>
                          {d.full_name}
                        </option>
                      ))}

                    </select>
                  </div>

                  <div className="col-md-6 mb-3">
                    <label className="form-label">Admission Type</label>
                    <select
                      className="form-control"
                      name="admission_type"
                      onChange={handleChange}
                    >
                      <option value="EMERGENCY">Emergency</option>
                      <option value="SCHEDULED">Scheduled</option>
                    </select>
                  </div>

                  <div className="col-md-6 mb-3">
                    <label className="form-label">Initial Deposit</label>
                    <input
                      type="number"
                      name="initial_deposit" min="0" step="0.01" max="99999999.99"
                      className="form-control"
                      onChange={handleChange}
                    />
                  </div>

                  <div className="col-12 mb-3">
                    <label className="form-label">Reason</label>
                    <textarea
                      name="reason"
                      className="form-control"
                      rows={2}
                      onChange={handleChange}
                    />
                  </div>

                </div>

                <hr />

                <h6 className="fw-bold mb-3">Room Allocation</h6>

                <div className="row">

                  <div className="col-md-4 mb-3">
                    <label className="form-label">Ward</label>
                    <select
                      className="form-control"
                      name="ward_id"
                      value={form.ward_id}
                      onChange={handleWardChange}
                      required
                    >
                      <option value="">Select Ward</option>

                      {Array.isArray(wards) && wards.map((w) => (
                        <option key={w.ward_id} value={w.ward_id}>
                            {w.ward_name} (Floor {w.floor_number})
                        </option>
                        ))}
                    </select>
                  </div>

                  <div className="col-md-4 mb-3">
                    <label className="form-label">Room</label>
                    <select
                      className="form-control"
                      value={form.room_id}
                      onChange={handleRoomChange}
                      disabled={!form.ward_id}
                      required
                    >
                      <option value="">Select Room</option>

                      {rooms.map(r => (
                        <option key={r.room_id} value={r.room_id}>
                          {r.room_number}
                        </option>
                      ))}

                    </select>
                  </div>

                  <div className="col-md-4 mb-3">
                    <label className="form-label">Bed</label>
                    <select
                      className="form-control"
                      name="bed_id" value={form.bed_id}
                      onChange={handleChange}
                      disabled={!form.room_id}
                      required
                    >
                      <option value="">Select Bed</option>

                      {beds.map(b => (
                        <option key={b.bed_id} value={b.bed_id}>
                          {b.bed_number}
                        </option>
                      ))}

                    </select>
                  </div>

                </div>

                <hr />

                <h6 className="fw-bold mb-3">Attendant Details</h6>

                <div className="row">

                  <div className="col-md-6 mb-3">
                    <label className="form-label">Attendant Name</label>
                    <input
                      type="text"
                      name="attendant_name"
                      className="form-control"
                      onChange={handleChange}
                    />
                  </div>

                  <div className="col-md-6 mb-3">
                    <label className="form-label">Attendant Phone</label>
                    <input
                      type="text"
                      name="attendant_phone"
                      className="form-control"
                      onChange={handleChange}
                    />
                  </div>

                </div>

                <div className="d-flex gap-2 mt-4">

                  <button type="submit" className="btn btn-primary">
                    <i className="ti ti-check me-2"></i>
                    Admit Patient
                  </button>

                  <Link
                    to="/admin/ipd/admissions"
                    className="btn btn-light"
                  >
                    Cancel
                  </Link>

                </div>

              </form>

            </div>

          </div>

        </div>

      </div>

    </div>
  )
}