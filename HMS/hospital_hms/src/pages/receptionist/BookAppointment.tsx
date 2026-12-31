import React, { useState, useEffect } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { appointmentService } from '../../services/appointmentService'
import { patientService } from '../../services/patientService'
import { doctorService } from '../../services/doctorService'
import { Doctor, Patient } from '../../types'

export default function BookAppointment() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const root = location.pathname.startsWith('/admin/') ? '/admin' : '/receptionist'
  const [slots, setSlots] = useState<string[]>([])
  const [slotMessage, setSlotMessage] = useState('Select a doctor and date')
  const isEdit = !!id

  const [patients, setPatients] = useState<Patient[]>([])
  const [doctors, setDoctors] = useState<Doctor[]>([])
  const [formData, setFormData] = useState({
    patient_id: new URLSearchParams(location.search).get('patient') || '',
    doctor_id: '',
    date: new Date().toISOString().split('T')[0],
    time: '',
    type: 'General' as any,
    notes: ''
  })
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(isEdit)

  useEffect(() => {
    const loadData = async () => {
      try {
        const [patientsRes, doctorsRes] = await Promise.all([
          patientService.getAllPatients(),
          doctorService.getDoctors()
        ])
        setPatients(patientsRes.data || [])
        setDoctors(doctorsRes || [])

        if (isEdit && id) {
          const appointmentRes = await appointmentService.getAppointmentById(id)
          const appt = appointmentRes.data
          setFormData({
            patient_id: String(appt.patientId),
            doctor_id: String(appt.doctorId),
            date: appt.date,
            time: appt.time,
            type: appt.type || 'General',
            notes: appt.notes || ''
          })
        }
      } catch (err) {
        console.error('Error loading data:', err)
      } finally {
        setInitialLoading(false)
      }
    }
    loadData()
  }, [id, isEdit])

  useEffect(() => {
    let stale = false
    setSlots([])
    if (!formData.doctor_id || !formData.date) {
      setSlotMessage('Select a doctor and date')
      return
    }
    setSlotMessage('Loading times…')
    appointmentService.getSlots(formData.doctor_id, formData.date, id, formData.patient_id)
      .then(times => {
        if (stale) return
        setSlots(times)
        setSlotMessage(times.length ? 'Choose time' : 'No available slots')
      })
      .catch(() => { if (!stale) setSlotMessage('Unable to load slots') })
    return () => { stale = true }
  }, [formData.doctor_id, formData.date, id, formData.patient_id])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.patient_id) return alert('Please select a patient')
    if (!formData.doctor_id) return alert('Please select a doctor')
    
    setLoading(true)
    try {
      if (isEdit && id) {
        await appointmentService.updateAppointment(id, formData)
      } else {
        await appointmentService.createAppointment(formData)
      }
      navigate(root + '/appointments')
    } catch (err) {
      console.error('Error saving appointment:', err)
      alert((err as any).response?.data?.message || 'Failed to save appointment')
    } finally {
      setLoading(false)
    }
  }

  if (initialLoading) {
    return (
      <div className="content d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="content pb-0">
      <div className="d-md-flex d-block align-items-center justify-content-between page-breadcrumb mb-4">
        <div className="my-auto mb-2">
          <h2 className="mb-1 fw-bold">{isEdit ? 'Edit' : 'Book New'} Appointment</h2>
          <nav><ol className="breadcrumb mb-0">
            <li className="breadcrumb-item"><Link to={root + "/dashboard"}><i className="ti ti-smart-home"></i></Link></li>
            <li className="breadcrumb-item"><Link to={root + "/appointments"}>Appointments</Link></li>
            <li className="breadcrumb-item active">{isEdit ? 'Edit' : 'New'} Booking</li>
          </ol></nav>
        </div>
      </div>

      <div className="row justify-content-center">
        <div className="col-lg-9">
          <div className="card border-0 shadow-sm overflow-hidden">
            <div className="card-header bg-primary-gradient py-3">
              <h5 className="card-title mb-0 text-white"><i className="ti ti-calendar-event me-2"></i>Appointment Details</h5>
            </div>
            <div className="card-body p-4">
              <form onSubmit={handleSubmit}>
                <div className="row g-4">
                  {/* Patient Selection */}
                  <div className="col-md-6">
                    <label className="form-label fw-bold"><i className="ti ti-user me-1 text-primary"></i>Select Patient</label>
                    <select 
                      className="form-select border-2" 
                      required
                      value={formData.patient_id}
                      onChange={(e) => setFormData({...formData, patient_id: e.target.value, time: ''})}
                    >
                      <option value="">-- Choose Patient --</option>
                      {patients.map(p => (
                        <option key={p.id} value={p.id}>{p.name} ({p.phone || 'No phone'})</option>
                      ))}
                    </select>
                    {!isEdit && (
                      <div className="mt-2">
                        <Link to={root + "/patients/create"} className="text-primary fs-13 fw-medium">
                          <i className="ti ti-user-plus me-1"></i>Or register a new patient
                        </Link>
                      </div>
                    )}
                  </div>

                  {/* Doctor Selection */}
                  <div className="col-md-6">
                    <label className="form-label fw-bold"><i className="ti ti-stethoscope me-1 text-primary"></i>Select Doctor</label>
                    <select 
                      className="form-select border-2" 
                      required
                      value={formData.doctor_id}
                      onChange={(e) => setFormData({...formData, doctor_id: e.target.value, time: ""})}
                    >
                      <option value="">-- Choose Doctor --</option>
                      {doctors.map(d => (
                        <option key={d.id} value={String(Number(d.id.replace(/^DOC-/, '')))} disabled={!d.available}>{d.name} ({d.specialization})</option>
                      ))}
                    </select>
                  </div>

                  {/* Date & Time */}
                  <div className="col-md-6">
                    <label className="form-label fw-bold"><i className="ti ti-calendar me-1 text-primary"></i>Appointment Date</label>
                    <input 
                      type="date" 
                      className="form-control border-2" 
                      required
                      min={new Date().toISOString().split('T')[0]}
                      value={formData.date}
                      onChange={(e) => setFormData({...formData, date: e.target.value, time: ""})}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-bold"><i className="ti ti-clock me-1 text-primary"></i>Preferred Time</label>
                    <select className="form-select border-2" required value={formData.time}
                      onChange={e => setFormData({ ...formData, time: e.target.value })}>
                      <option value="">{slotMessage}</option>
                      {slots.map(slot => <option key={slot}>{slot}</option>)}
                    </select>
                  </div>

                  {/* Appointment Type */}
                  <div className="col-md-6">
                    <label className="form-label fw-bold"><i className="ti ti-tag me-1 text-primary"></i>Appointment Type</label>
                    <select 
                      className="form-select border-2" 
                      required
                      value={formData.type}
                      onChange={(e) => setFormData({...formData, type: e.target.value as any})}
                    >
                      <option value="General">General Consultation</option>
                      <option value="Follow-up">Follow-up</option>
                      <option value="Emergency">Emergency</option>
                      <option value="Routine">Routine Checkup</option>
                    </select>
                  </div>

                  {/* Notes */}
                  <div className="col-md-12">
                    <label className="form-label fw-bold"><i className="ti ti-notes me-1 text-primary"></i>Reason / Notes (Optional)</label>
                    <textarea 
                      className="form-control border-2" 
                      rows={3}
                      placeholder="Enter symptoms or any specific requirements..."
                      value={formData.notes}
                      onChange={(e) => setFormData({...formData, notes: e.target.value})}
                    ></textarea>
                  </div>

                  <div className="col-12 mt-5 text-end">
                    <button type="button" className="btn btn-light btn-lg me-3 px-4" onClick={() => navigate(-1)}>Cancel</button>
                    <button type="submit" className="btn btn-primary-gradient btn-lg px-5 text-white shadow-sm" disabled={loading}>
                      {loading ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                          Saving...
                        </>
                      ) : (
                        <>{isEdit ? 'Update' : 'Confirm'} Appointment</>
                      )}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
      <style>{`
        .bg-primary-gradient {
          background: linear-gradient(45deg, #2e37a4, #00d2ff);
        }
        .btn-primary-gradient {
          background: linear-gradient(45deg, #2e37a4, #00d2ff);
          border: none;
        }
        .btn-primary-gradient:hover {
          background: linear-gradient(45deg, #242c83, #00b8e0);
          transform: translateY(-2px);
          transition: all 0.3s ease;
        }
        .border-2 {
          border-width: 2px !important;
        }
        .form-select:focus, .form-control:focus {
          border-color: #2e37a4;
          box-shadow: 0 0 0 0.25rem rgba(46, 55, 164, 0.1);
        }
      `}</style>
    </div>
  )
}

