import React, { useState, useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Doctor } from '../../types'
import { doctorService } from '../../services/doctorService'

const recentAppointments = [
  { id: 'APT-101', patient: 'John Doe', date: '20 Mar 2025', time: '10:00 AM', status: 'Upcoming', type: 'Consultation' },
  { id: 'APT-098', patient: 'Sarah Smith', date: '18 Mar 2025', time: '02:30 PM', status: 'Completed', type: 'Follow-up' },
  { id: 'APT-095', patient: 'Robert Wilson', date: '15 Mar 2025', time: '09:00 AM', status: 'Completed', type: 'Consultation' },
]

function Toast({ message, type, onClose }: { message: string; type: 'success' | 'error'; onClose: () => void }) {
  useEffect(() => {
    const t = setTimeout(onClose, 3500)
    return () => clearTimeout(t)
  }, [onClose])
  return (
    <div style={{
      position: 'fixed', bottom: 24, right: 24, zIndex: 9999,
      background: type === 'success' ? '#22c55e' : '#ef4444',
      color: '#fff', borderRadius: 12, padding: '12px 20px',
      boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
      display: 'flex', alignItems: 'center', gap: 10, minWidth: 220,
    }}>
      <i className={`ti ${type === 'success' ? 'ti-circle-check' : 'ti-alert-circle'} fs-18`}></i>
      <span className="fw-medium fs-14">{message}</span>
      <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', marginLeft: 8 }}>
        <i className="ti ti-x fs-14"></i>
      </button>
    </div>
  )
}

export default function DoctorProfile() {
  const { id } = useParams<{ id: string }>()
  const [activeTab, setActiveTab] = useState('overview')
  const [doctor, setDoctor] = useState<Doctor | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Edit state
  const [showEditModal, setShowEditModal] = useState(false)
  const [editForm, setEditForm] = useState<Partial<Doctor>>({})
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null)

  // Deactivate state
  const [showDeactivateModal, setShowDeactivateModal] = useState(false)
  const [deactivating, setDeactivating] = useState(false)

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type })
  }

  useEffect(() => {
    if (!id) return
    setLoading(true)
    doctorService.getDoctorById(id)
      .then(data => {
        if (data) {
          setDoctor(data)
        } else {
          setError('Doctor not found')
        }
      })
      .catch(() => setError('Failed to load doctor profile'))
      .finally(() => setLoading(false))
  }, [id])

  const openEditModal = () => {
    if (!doctor) return
    setEditForm({
      name: doctor.name,
      specialization: doctor.specialization,
      department: doctor.department,
      email: doctor.email,
      phone: doctor.phone,
      experience: doctor.experience,
      degree: doctor.degree,
      available: doctor.available,
      certifications: doctor.certifications || [],
      awards: doctor.awards || [],
    })
    setShowEditModal(true)
  }

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!doctor || !id) return
    try {
      setSaving(true)
      await doctorService.updateDoctor(id, editForm)
      setDoctor(prev => prev ? { ...prev, ...editForm } : prev)
      setShowEditModal(false)
      showToast('Doctor updated successfully!')
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Failed to update doctor', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleDeactivate = async () => {
    if (!doctor || !id) return
    try {
      setDeactivating(true)
      const newAvailable = !doctor.available
      await doctorService.updateDoctor(id, { available: newAvailable })
      setDoctor(prev => prev ? { ...prev, available: newAvailable } : prev)
      setShowDeactivateModal(false)
      showToast(`Doctor ${newAvailable ? 'activated' : 'deactivated'} successfully!`)
    } catch (err: any) {
      showToast('Failed to update doctor status', 'error')
    } finally {
      setDeactivating(false)
    }
  }

  if (loading) return (
    <div className="content d-flex align-items-center justify-content-center" style={{ minHeight: 300 }}>
      <div className="text-center">
        <div className="spinner-border text-primary mb-3" role="status"></div>
        <p className="text-muted">Loading doctor profile…</p>
      </div>
    </div>
  )

  if (error || !doctor) return (
    <div className="content text-center py-5">
      <i className="ti ti-alert-circle fs-48 text-danger mb-3 d-block"></i>
      <h4>{error || 'Doctor not found'}</h4>
      <Link to="/admin/doctors" className="btn btn-primary mt-3">Back to Doctors</Link>
    </div>
  )

  return (
    <div className="content pb-0">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* Header */}
      <div className="d-md-flex d-block align-items-center justify-content-between page-breadcrumb mb-4">
        <div className="my-auto mb-2">
          <h2 className="mb-1 fw-bold">Doctor Profile</h2>
          <nav>
            <ol className="breadcrumb mb-0">
              <li className="breadcrumb-item"><Link to="/admin/dashboard"><i className="ti ti-smart-home"></i></Link></li>
              <li className="breadcrumb-item"><Link to="/admin/doctors">Doctors</Link></li>
              <li className="breadcrumb-item active">{doctor.name}</li>
            </ol>
          </nav>
        </div>
        <div className="d-flex my-xl-auto right-content align-items-center flex-wrap gap-2">
          <button className="btn btn-primary d-flex align-items-center" onClick={openEditModal}>
            <i className="ti ti-edit me-2"></i>Edit Profile
          </button>
        </div>
      </div>

      <div className="row">
        {/* Main Content */}
        <div className="col-xl-8">
          {/* Profile Card */}
          <div className="card border-0 shadow-sm mb-4">
            <div className="card-body p-0">
              <div className="profile-header-banner bg-soft-primary rounded-top"></div>
              <div className="px-4 pb-4 mt-n4">
                <div className="d-sm-flex align-items-end mb-3">
                  <div className="avatar avatar-xxl border border-4 border-white shadow-sm mb-2 mb-sm-0">
                    <img
                      src={`/assets/img/doctors/${doctor.avatar}`}
                      className="rounded-circle" alt={doctor.name}
                      onError={e => { (e.target as HTMLImageElement).src = '/assets/img/doctors/default-doctor.jpg' }}
                    />
                  </div>
                  <div className="ms-sm-4 flex-grow-1">
                    <h3 className="mb-0 fw-bold">{doctor.name}</h3>
                    <p className="text-primary fs-16 mb-0 fw-medium">{doctor.specialization}</p>
                    <p className="text-muted fs-13 mb-0">{doctor.department}</p>
                  </div>
                  <div>
                    <span className={`badge ${doctor.available ? 'bg-success' : 'bg-secondary'} px-3 py-2`}>
                      {doctor.available ? '● Available' : '○ Unavailable'}
                    </span>
                  </div>
                </div>

                <div className="row g-3">
                  <div className="col-sm-3 col-6">
                    <div className="p-3 bg-light rounded text-center">
                      <h4 className="mb-0 fw-bold">{doctor.experience}y</h4>
                      <small className="text-muted">Experience</small>
                    </div>
                  </div>
                  <div className="col-sm-3 col-6">
                    <div className="p-3 bg-light rounded text-center">
                      <h4 className="mb-0 fw-bold">{doctor.totalPatients}</h4>
                      <small className="text-muted">Total Patients</small>
                    </div>
                  </div>
                  <div className="col-sm-3 col-6">
                    <div className="p-3 bg-light rounded text-center">
                      <h4 className="mb-0 fw-bold">{doctor.rating}.0</h4>
                      <small className="text-muted">Avg Rating</small>
                    </div>
                  </div>
                  <div className="col-sm-3 col-6">
                    <div className="p-3 bg-light rounded text-center">
                      <h4 className="mb-0 fw-bold">{(doctor.certifications || []).length}</h4>
                      <small className="text-muted">Certifications</small>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="card-footer bg-white border-top-0 p-0">
              <ul className="nav nav-tabs nav-tabs-bottom px-4">
                {['overview', 'appointments', 'experience', 'reviews'].map(tab => (
                  <li className="nav-item" key={tab}>
                    <button
                      className={`nav-link text-capitalize py-3 ${activeTab === tab ? 'active border-primary text-primary fw-bold' : 'text-muted'}`}
                      style={{ background: 'none' }}
                      onClick={() => setActiveTab(tab)}
                    >
                      {tab}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Tab Content */}
          <div className="card border-0 shadow-sm mb-4">
            <div className="card-body">
              {activeTab === 'overview' && (
                <div className="animate-fade-in">
                  <h5 className="fw-bold mb-3">About {doctor.name}</h5>
                  <p className="text-muted lh-base">
                    {doctor.name.split(' ').slice(1).join(' ')} is a highly skilled {doctor.specialization} specialist with over {doctor.experience} years of experience.
                    Specializing deeply in complex medical procedures and diagnostic assessments.
                  </p>

                  <div className="row mt-3">
                    <div className="col-md-6 mb-3">
                      <h6 className="fw-bold text-dark border-start border-3 border-primary ps-2 mb-3">Education & Degree</h6>
                      <ul className="list-unstyled ps-3">
                        <li>
                          <span className="fw-bold fs-14">{doctor.degree || 'Degree not specified'}</span>
                          <p className="mb-0 fs-13 text-muted">Major Medical Institute</p>
                        </li>
                      </ul>

                      {(doctor.awards || []).length > 0 && (
                        <>
                          <h6 className="fw-bold text-dark border-start border-3 border-warning ps-2 mb-3 mt-4">Awards</h6>
                          <ul className="list-unstyled ps-3">
                            {(doctor.awards || []).map((award, idx) => (
                              <li key={idx} className="mb-2 d-flex align-items-center">
                                <i className="ti ti-trophy text-warning me-2 fs-16"></i>
                                <div>
                                  <span className="fw-bold fs-13 text-dark">{award.title}</span>
                                  <span className="text-muted fs-12 ms-2">({award.year})</span>
                                </div>
                              </li>
                            ))}
                          </ul>
                        </>
                      )}
                    </div>
                    <div className="col-md-6 mb-3">
                      <h6 className="fw-bold text-dark border-start border-3 border-success ps-2 mb-3">Skills</h6>
                      <div className="d-flex flex-wrap gap-2 mb-4">
                        {['Clinical Research', 'Diagnostic Skills', 'Patient Care', 'Medical Ethics'].map(skill => (
                          <span key={skill} className="badge bg-soft-primary text-primary px-3 py-2 rounded-pill">{skill}</span>
                        ))}
                      </div>

                      {(doctor.certifications || []).length > 0 && (
                        <>
                          <h6 className="fw-bold text-dark border-start border-3 border-info ps-2 mb-3">Certifications</h6>
                          <div className="d-flex flex-wrap gap-2">
                            {(doctor.certifications || []).map(cert => (
                              <span key={cert} className="badge bg-soft-info text-info px-3 py-2 rounded-pill">{cert}</span>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'appointments' && (
                <div className="animate-fade-in">
                  <h5 className="fw-bold mb-3">Recent Appointments</h5>
                  <div className="table-responsive">
                    <table className="table table-hover align-middle">
                      <thead className="table-light">
                        <tr>
                          <th>Appt ID</th><th>Patient</th><th>Type</th><th>Time</th><th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {recentAppointments.map(a => (
                          <tr key={a.id}>
                            <td className="fw-bold text-primary">{a.id}</td>
                            <td>{a.patient}</td>
                            <td><span className="badge bg-soft-info text-info">{a.type}</span></td>
                            <td className="fs-13">{a.date}<br />{a.time}</td>
                            <td>
                              <span className={`badge ${a.status === 'Completed' ? 'bg-soft-success text-success' : 'bg-soft-warning text-warning'}`}>
                                {a.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {activeTab === 'experience' && (
                <div className="animate-fade-in py-3">
                  <div className="timeline-container px-3">
                    {[
                      { role: 'Senior Consultant', hospital: 'Mayo Clinic', period: '2018 - Present' },
                      { role: 'Visiting Faculty', hospital: 'Stanford Medicine', period: '2015 - 2018' },
                      { role: 'Junior Resident', hospital: 'Mass General Hospital', period: '2010 - 2015' }
                    ].map((exp, idx) => (
                      <div key={idx} className="mb-4 position-relative ps-4 border-start border-2 border-primary">
                        <span className="position-absolute start-0 top-0 translate-middle-x bg-primary rounded-circle" style={{ width: 12, height: 12, marginLeft: -1 }}></span>
                        <h6 className="fw-bold mb-1">{exp.role}</h6>
                        <p className="mb-0 fs-13 text-primary fw-medium">{exp.hospital}</p>
                        <span className="text-muted fs-12">{exp.period}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'reviews' && (
                <div className="animate-fade-in">
                  <div className="mb-4 p-3 bg-light rounded d-flex align-items-center justify-content-between">
                    <div>
                      <h2 className="mb-0 fw-bold">{doctor.rating}.0</h2>
                      <div className="mb-1 text-warning">
                        {Array.from({ length: 5 }).map((_, i) => <i key={i} className="ti ti-star-filled"></i>)}
                      </div>
                      <span className="text-muted fs-13">Based on 124 reviews</span>
                    </div>
                    <button className="btn btn-primary btn-sm">Write a Review</button>
                  </div>

                  {[1, 2].map(r => (
                    <div key={r} className="mb-3 pb-3 border-bottom">
                      <div className="d-flex align-items-center mb-2">
                        <div className="avatar avatar-sm me-2 bg-soft-secondary rounded-circle d-flex align-items-center justify-content-center fw-bold text-secondary">JD</div>
                        <div>
                          <h6 className="mb-0 fw-bold fs-14">Jane Done</h6>
                          <small className="text-muted">Mar {14 + r}, 2025</small>
                        </div>
                      </div>
                      <div className="text-warning mb-1 fs-12">
                        <i className="ti ti-star-filled"></i><i className="ti ti-star-filled"></i><i className="ti ti-star-filled"></i><i className="ti ti-star-filled"></i><i className="ti ti-star-filled"></i>
                      </div>
                      <p className="text-muted fs-13 mb-0">"Excellent communicator and very professional. Highly recommended!"</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="col-xl-4">
          <div className="card border-0 shadow-sm mb-4">
            <div className="card-header bg-white"><h5 className="card-title mb-0 fw-bold">Contact Details</h5></div>
            <div className="card-body">
              <div className="mb-3 d-flex align-items-start">
                <div className="avatar-sm bg-soft-primary rounded p-2 me-3"><i className="ti ti-mail text-primary fs-18"></i></div>
                <div><label className="text-muted fs-12 mb-0">Email</label><p className="fw-medium mb-0">{doctor.email}</p></div>
              </div>
              <div className="mb-3 d-flex align-items-start">
                <div className="avatar-sm bg-soft-success rounded p-2 me-3"><i className="ti ti-phone text-success fs-18"></i></div>
                <div><label className="text-muted fs-12 mb-0">Phone</label><p className="fw-medium mb-0">{doctor.phone}</p></div>
              </div>
              <div className="d-flex align-items-start">
                <div className="avatar-sm bg-soft-warning rounded p-2 me-3"><i className="ti ti-map-pin text-warning fs-18"></i></div>
                <div><label className="text-muted fs-12 mb-0">Department</label><p className="fw-medium mb-0">{doctor.department || 'General'}</p></div>
              </div>
            </div>
          </div>

          <div className="card border-0 shadow-sm mb-4">
            <div className="card-header bg-white d-flex justify-content-between align-items-center">
              <h5 className="card-title mb-0 fw-bold">Availability</h5>
              <span className={`badge ${doctor.available ? 'bg-success' : 'bg-secondary'}`}>{doctor.available ? 'Available' : 'Offline'}</span>
            </div>
            <div className="card-body p-0">
              <ul className="list-group list-group-flush">
                {[
                  { day: 'Monday', time: '09:00 AM - 05:00 PM' },
                  { day: 'Tuesday', time: '09:00 AM - 05:00 PM' },
                  { day: 'Wednesday', time: '09:00 AM - 05:00 PM' },
                  { day: 'Thursday', time: '09:00 AM - 05:00 PM' },
                  { day: 'Friday', time: '09:00 AM - 02:00 PM' },
                ].map(slot => (
                  <li key={slot.day} className="list-group-item d-flex justify-content-between fs-14">
                    <span className="text-muted">{slot.day}</span>
                    <span className="fw-semibold">{slot.time}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="card border-0 shadow-sm">
            <div className="card-body p-3">
              <button
                className={`btn w-100 mb-2 ${doctor.available ? 'btn-soft-danger' : 'btn-soft-success'}`}
                onClick={() => setShowDeactivateModal(true)}
              >
                <i className={`ti ${doctor.available ? 'ti-user-off' : 'ti-user-check'} me-2`}></i>
                {doctor.available ? 'Deactivate Doctor' : 'Activate Doctor'}
              </button>
              <Link to="/admin/doctors" className="btn btn-outline-secondary w-100">
                <i className="ti ti-arrow-left me-2"></i>Back to Doctors
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* ===== EDIT MODAL ===== */}
      {showEditModal && (
        <div className="modal fade show d-block" tabIndex={-1} style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
            <div className="modal-content border-0 shadow">
              <div className="modal-header border-0">
                <h5 className="modal-title fw-bold"><i className="ti ti-edit text-primary me-2"></i>Edit Doctor Profile</h5>
                <button className="btn-close" onClick={() => setShowEditModal(false)}></button>
              </div>
              <form onSubmit={handleEditSave}>
                <div className="modal-body">
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label fw-medium">Full Name</label>
                      <input className="form-control" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} required />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fw-medium">Email</label>
                      <input type="email" className="form-control" value={editForm.email || ''} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} required />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fw-medium">Specialization</label>
                      <select className="form-select" value={editForm.specialization || ''} onChange={e => setEditForm(f => ({ ...f, specialization: e.target.value }))}>
                        <option value="">Select</option>
                        {['Cardiologist', 'Neurologist', 'Orthopedician', 'Pediatrician', 'General Physician', 'Oncologist', 'Radiologist', 'Dermatologist', 'ENT Specialist', 'Psychiatrist'].map(s => <option key={s}>{s}</option>)}
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fw-medium">Department</label>
                      <select className="form-select" value={editForm.department || ''} onChange={e => setEditForm(f => ({ ...f, department: e.target.value }))}>
                        <option value="">Select</option>
                        {['Cardiology', 'Neurology', 'Orthopedics', 'Pediatrics', 'General Medicine', 'Oncology', 'Radiology', 'Dermatology', 'ENT', 'Psychiatry'].map(d => <option key={d}>{d}</option>)}
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fw-medium">Phone</label>
                      <input className="form-control" value={editForm.phone || ''} onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))} />
                    </div>
                    <div className="col-md-3">
                      <label className="form-label fw-medium">Experience (Years)</label>
                      <input type="number" min={0} className="form-control" value={editForm.experience || 0} onChange={e => setEditForm(f => ({ ...f, experience: Number(e.target.value) }))} />
                    </div>
                    <div className="col-md-3">
                      <label className="form-label fw-medium">Degree</label>
                      <input className="form-control" value={editForm.degree || ''} onChange={e => setEditForm(f => ({ ...f, degree: e.target.value }))} />
                    </div>
                    <div className="col-12">
                      <div className="form-check form-switch">
                        <input className="form-check-input" type="checkbox" id="editAvailable" checked={editForm.available ?? true}
                          onChange={e => setEditForm(f => ({ ...f, available: e.target.checked }))} />
                        <label className="form-check-label fw-medium" htmlFor="editAvailable">Available for OPD</label>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="modal-footer border-0">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? <><span className="spinner-border spinner-border-sm me-2"></span>Saving…</> : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ===== DEACTIVATE CONFIRM MODAL ===== */}
      {showDeactivateModal && (
        <div className="modal fade show d-block" tabIndex={-1} style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-sm modal-dialog-centered">
            <div className="modal-content border-0 shadow">
              <div className="modal-body text-center p-4">
                <div className="mb-3 mx-auto d-flex align-items-center justify-content-center rounded-circle" style={{ width: 64, height: 64, background: doctor.available ? 'rgba(239,68,68,0.1)' : 'rgba(34,197,94,0.1)' }}>
                  <i className={`ti ${doctor.available ? 'ti-user-off text-danger' : 'ti-user-check text-success'} fs-28`}></i>
                </div>
                <h5 className="fw-bold mb-2">{doctor.available ? 'Deactivate Doctor?' : 'Activate Doctor?'}</h5>
                <p className="text-muted fs-14 mb-0">
                  {doctor.available
                    ? `${doctor.name} will be marked as unavailable and won't appear in OPD schedules.`
                    : `${doctor.name} will be marked as available for OPD appointments.`}
                </p>
              </div>
              <div className="modal-footer border-0 justify-content-center gap-2 pt-0 pb-4">
                <button className="btn btn-outline-secondary px-4" onClick={() => setShowDeactivateModal(false)}>Cancel</button>
                <button className={`btn ${doctor.available ? 'btn-danger' : 'btn-success'} px-4`} onClick={handleDeactivate} disabled={deactivating}>
                  {deactivating ? <><span className="spinner-border spinner-border-sm me-2"></span>Processing…</> : (doctor.available ? 'Deactivate' : 'Activate')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .profile-header-banner { height: 80px; }
        .avatar-xxl { width: 120px; height: 120px; }
        .avatar-xxl img { width: 100%; height: 100%; object-fit: cover; }
        .bg-soft-primary { background-color: rgba(var(--bs-primary-rgb), 0.1); }
        .bg-soft-success { background-color: rgba(var(--bs-success-rgb), 0.1); }
        .bg-soft-warning { background-color: rgba(var(--bs-warning-rgb), 0.1); }
        .bg-soft-info { background-color: rgba(var(--bs-info-rgb), 0.1); }
        .bg-soft-secondary { background-color: rgba(var(--bs-secondary-rgb), 0.1); }
        .bg-soft-danger { background-color: rgba(var(--bs-danger-rgb), 0.1); }
        .animate-fade-in { animation: fadeIn 0.4s ease-out; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .nav-tabs-bottom .nav-link { border: none; border-bottom: 3px solid transparent; }
        .nav-tabs-bottom .nav-link.active { color: var(--bs-primary); border-bottom-color: var(--bs-primary); }
      `}</style>
    </div>
  )
}
