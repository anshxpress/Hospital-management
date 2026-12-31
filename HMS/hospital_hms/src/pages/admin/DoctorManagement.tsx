import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Doctor } from '../../types'
import { doctorService } from '../../services/doctorService'

import api from '@/utils/axiosInstance'
const SPECIALIZATIONS = ['Cardiologist', 'Neurologist', 'Orthopedician', 'Pediatrician', 'General Physician', 'Oncologist', 'Radiologist', 'Dermatologist', 'ENT Specialist', 'Psychiatrist']

const emptyForm = {
  name: '',
  specialization: '',
  department: '',
  email: '',
  phone: '',
  experience: 0,
  degree: '',
  licenseNumber: '',
  available: true,
  certifications: [] as string[],
  awards: [] as { title: string; year: string }[],
  avatar: 'default-doctor.jpg',
  rating: 0,
  totalPatients: 0,
}

type DoctorForm = typeof emptyForm

function Toast({ message, type, onClose }: { message: string; type: 'success' | 'error'; onClose: () => void }) {
  useEffect(() => {
    const t = setTimeout(onClose, 3500)
    return () => clearTimeout(t)
  }, [onClose])
  return (
    <div
      style={{
        position: 'fixed', bottom: 24, right: 24, zIndex: 9999,
        background: type === 'success' ? '#22c55e' : '#ef4444',
        color: '#fff', borderRadius: 12, padding: '12px 20px',
        boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
        display: 'flex', alignItems: 'center', gap: 10,
        animation: 'slideUp 0.3s ease',
        minWidth: 220,
      }}
    >
      <i className={`ti ${type === 'success' ? 'ti-circle-check' : 'ti-alert-circle'} fs-18`}></i>
      <span className="fw-medium fs-14">{message}</span>
      <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', marginLeft: 8 }}>
        <i className="ti ti-x fs-14"></i>
      </button>
    </div>
  )
}

export default function DoctorManagement() {
  const [departments, setDepartments] = useState<string[]>([])
  useEffect(() => {
    api.get('/api/departments').then(res => setDepartments(res.data.data.map((d: {department_name:string}) => d.department_name)))
      .catch(() => setDepartments([]))
  }, [])
  const [doctors, setDoctors] = useState<Doctor[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterDept, setFilterDept] = useState('All Departments')

  // Modal state
  const [showAddModal, setShowAddModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  // Form state
  const [form, setForm] = useState<DoctorForm>(emptyForm)
  const [certInput, setCertInput] = useState('')
  const [awardInput, setAwardInput] = useState({ title: '', year: '' })

  // Toast
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null)

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type })
  }

  const fetchDoctors = async () => {
    try {
      setLoading(true)
      const data = await doctorService.getDoctors()
      setDoctors(data)
    } catch (err) {
      showToast('Failed to load doctors', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDoctors()
  }, [])

  const filtered = doctors.filter(doc => {
    const matchesSearch = doc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.specialization.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesDept = filterDept === 'All Departments' || doc.department === filterDept
    return matchesSearch && matchesDept
  })

  // ----- ADD -----
  const openAddModal = () => {
    setForm(emptyForm)
    setCertInput('')
    setAwardInput({ title: '', year: '' })
    setShowAddModal(true)
  }

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim() || !form.email.trim() || !form.specialization) {
      showToast('Please fill in Name, Email, and Specialization', 'error')
      return
    }
    try {
      setSaving(true)
      await doctorService.createDoctor(form)
      setShowAddModal(false)
      showToast('Doctor added successfully!')
      await fetchDoctors()
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Failed to add doctor', 'error')
    } finally {
      setSaving(false)
    }
  }

  // ----- EDIT -----
  const openEditModal = (doc: Doctor) => {
    setSelectedDoctor(doc)
    setForm({
      name: doc.name,
      specialization: doc.specialization,
      department: doc.department,
      email: doc.email,
      phone: doc.phone,
      experience: doc.experience,
      degree: doc.degree || '',
      licenseNumber: doc.licenseNumber || '',
      available: doc.available,
      certifications: doc.certifications || [],
      awards: doc.awards || [],
      avatar: doc.avatar || 'default-doctor.jpg',
      rating: doc.rating,
      totalPatients: doc.totalPatients,
    })
    setCertInput('')
    setAwardInput({ title: '', year: '' })
    setShowEditModal(true)
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedDoctor) return
    if (!form.name.trim() || !form.email.trim() || !form.specialization) {
      showToast('Please fill in Name, Email, and Specialization', 'error')
      return
    }
    try {
      setSaving(true)
      await doctorService.updateDoctor(selectedDoctor.id, form)
      setShowEditModal(false)
      showToast('Doctor updated successfully!')
      await fetchDoctors()
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Failed to update doctor', 'error')
    } finally {
      setSaving(false)
    }
  }

  // ----- DELETE -----
  const openDeleteModal = (doc: Doctor) => {
    setSelectedDoctor(doc)
    setShowDeleteModal(true)
  }

  const handleDelete = async () => {
    if (!selectedDoctor) return
    try {
      setDeleting(true)
      await doctorService.deleteDoctor(selectedDoctor.id)
      setShowDeleteModal(false)
      showToast('Doctor deleted successfully!')
      await fetchDoctors()
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Failed to delete doctor', 'error')
    } finally {
      setDeleting(false)
    }
  }

  // ----- Certifications helpers -----
  const addCert = () => {
    if (!certInput.trim()) return
    setForm(f => ({ ...f, certifications: [...f.certifications, certInput.trim()] }))
    setCertInput('')
  }
  const removeCert = (idx: number) => {
    setForm(f => ({ ...f, certifications: f.certifications.filter((_, i) => i !== idx) }))
  }

  // ----- Awards helpers -----
  const addAward = () => {
    if (!awardInput.title.trim()) return
    setForm(f => ({ ...f, awards: [...f.awards, { ...awardInput }] }))
    setAwardInput({ title: '', year: '' })
  }
  const removeAward = (idx: number) => {
    setForm(f => ({ ...f, awards: f.awards.filter((_, i) => i !== idx) }))
  }

  const stats = [
    { label: 'Total Doctors', value: doctors.length, icon: 'ti-user-plus', bg: 'bg-soft-primary', text: 'text-primary' },
    { label: 'Available Now', value: doctors.filter(d => d.available).length, icon: 'ti-calendar-check', bg: 'bg-soft-success', text: 'text-success' },
    { label: 'Unavailable', value: doctors.filter(d => !d.available).length, icon: 'ti-user-pause', bg: 'bg-soft-warning', text: 'text-warning' },
    { label: 'Departments', value: [...new Set(doctors.map(d => d.department))].length, icon: 'ti-building-hospital', bg: 'bg-soft-info', text: 'text-info' },
  ]

  return (
    <div className="content pb-0">
      {/* Toast */}
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* Header */}
      <div className="d-md-flex d-block align-items-center justify-content-between page-breadcrumb mb-4">
        <div className="my-auto mb-2">
          <h2 className="mb-1 fw-bold">Doctor Management</h2>
          <nav>
            <ol className="breadcrumb mb-0">
              <li className="breadcrumb-item"><Link to="/admin/dashboard"><i className="ti ti-smart-home"></i></Link></li>
              <li className="breadcrumb-item active">Doctors</li>
            </ol>
          </nav>
        </div>
        <div className="d-flex my-xl-auto right-content align-items-center flex-wrap gap-2">
          <button className="btn btn-primary d-flex align-items-center" onClick={openAddModal}>
            <i className="ti ti-circle-plus me-2"></i>Add Doctor
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="row mb-4">
        {stats.map((s, i) => (
          <div key={i} className="col-xl-3 col-sm-6">
            <div className="card hover-shadow border-0 shadow-sm overflow-hidden">
              <div className="card-body">
                <div className="d-flex align-items-center justify-content-between">
                  <div>
                    <p className="text-muted mb-1 fs-14 fw-medium">{s.label}</p>
                    <h3 className="mb-0 fw-bold">{loading ? '—' : s.value}</h3>
                  </div>
                  <div className={`avatar-md ${s.bg} rounded-circle d-flex align-items-center justify-content-center`}>
                    <i className={`ti ${s.icon} fs-24 ${s.text}`}></i>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body p-3">
          <div className="row g-3 align-items-center">
            <div className="col-md-5">
              <div className="input-group">
                <span className="input-group-text bg-white border-end-0"><i className="ti ti-search text-muted"></i></span>
                <input type="text" className="form-control border-start-0" placeholder="Search by name or specialization…"
                  value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
              </div>
            </div>
            <div className="col-md-4">
              <select className="form-select" value={filterDept} onChange={e => setFilterDept(e.target.value)}>
                <option>All Departments</option>
                {departments.map(d => <option key={d}>{d}</option>)}
              </select>
            </div>
            <div className="col-md-3 text-md-end">
              <span className="text-muted fs-13 fw-medium">
                {loading ? 'Loading…' : `${filtered.length} doctor${filtered.length !== 1 ? 's' : ''} found`}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Doctor Grid */}
      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status"></div>
          <p className="text-muted mt-3">Loading doctors…</p>
        </div>
      ) : (
        <div className="row">
          {filtered.map(doc => (
            <div key={doc.id} className="col-xl-3 col-lg-4 col-md-6 mb-4">
              <div className="card doctor-card border-0 shadow-sm h-100 hover-translate">
                <div className="card-body text-center p-4">
                  {/* Actions dropdown */}
                  <div className="dropdown position-absolute end-0 top-0 p-3">
                    <button className="btn btn-icon btn-sm" data-bs-toggle="dropdown">
                      <i className="ti ti-dots-vertical fs-18"></i>
                    </button>
                    <ul className="dropdown-menu dropdown-menu-end border-0 shadow-sm">
                      <li>
                        <button className="dropdown-item" onClick={() => openEditModal(doc)}>
                          <i className="ti ti-edit me-2"></i>Edit Profile
                        </button>
                      </li>
                      <li>
                        <Link className="dropdown-item" to={`/admin/doctors/${doc.id}`}>
                          <i className="ti ti-eye me-2"></i>View Details
                        </Link>
                      </li>
                      <li><hr className="dropdown-divider" /></li>
                      <li>
                        <button className="dropdown-item text-danger" onClick={() => openDeleteModal(doc)}>
                          <i className="ti ti-trash me-2"></i>Delete
                        </button>
                      </li>
                    </ul>
                  </div>

                  <div className="avatar avatar-xxl mb-3 position-relative mx-auto">
                    <img
                      src={`/assets/img/doctors/${doc.avatar}`}
                      className="rounded-circle border border-2 border-white shadow-sm"
                      alt={doc.name}
                      onError={e => { (e.target as HTMLImageElement).src = '/assets/img/doctors/default-doctor.jpg' }}
                    />
                    <span className={`position-absolute bottom-0 end-0 translate-middle p-2 border border-2 border-white rounded-circle ${doc.available ? 'bg-success' : 'bg-secondary'}`}></span>
                  </div>

                  <h5 className="mb-1 fw-bold">{doc.name}</h5>
                  {doc.licenseNumber
                    ? <p className="text-muted fs-13 mb-1">Registration {doc.licenseNumber}</p>
                    : <p className="text-danger fs-13 mb-1">Registration needs review</p>}
                  <p className="text-primary mb-2 fs-14 fw-medium">{doc.specialization}</p>
                  <p className="text-muted fs-13 mb-2">{doc.department}</p>

                  <div className="d-flex align-items-center justify-content-center mb-3">
                    <div className="me-3 text-center border-end pe-3">
                      <h6 className="mb-0 fw-bold">{doc.experience}</h6>
                      <small className="text-muted fs-12">Exp (Yrs)</small>
                    </div>
                    <div className="text-center">
                      <h6 className="mb-0 fw-bold">{doc.totalPatients}</h6>
                      <small className="text-muted fs-12">Patients</small>
                    </div>
                  </div>

                  <div className="mb-3">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <i key={i} className={`ti ti-star${i < Math.round(doc.rating) ? '-filled text-warning' : ' text-muted'} fs-14`}></i>
                    ))}
                    <span className="ms-2 fs-13 text-muted">{doc.rating ? doc.rating.toFixed(1) : 'Unrated'}</span>
                  </div>

                  <div className="d-grid gap-2">
                    <Link to={`/admin/doctors/${doc.id}`} className="btn btn-soft-primary btn-sm rounded-pill fw-medium">
                      View Profile
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {filtered.length === 0 && (
            <div className="col-12 text-center py-5">
              <div className="avatar avatar-xl bg-soft-secondary rounded-circle mb-3 mx-auto">
                <i className="ti ti-search-off fs-32 text-muted"></i>
              </div>
              <h4>No Doctors Found</h4>
              <p className="text-muted">We couldn't find any doctors matching your search.</p>
              <button className="btn btn-primary btn-sm" onClick={() => { setSearchTerm(''); setFilterDept('All Departments') }}>
                Clear All Filters
              </button>
            </div>
          )}
        </div>
      )}

      {/* ===== ADD DOCTOR MODAL ===== */}
      {showAddModal && (
        <div className="modal fade show d-block" tabIndex={-1} style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
            <div className="modal-content border-0 shadow">
              <div className="modal-header border-0 pb-0">
                <h5 className="modal-title fw-bold"><i className="ti ti-user-plus text-primary me-2"></i>Add New Doctor</h5>
                <button className="btn-close" onClick={() => setShowAddModal(false)}></button>
              </div>
              <form onSubmit={handleAdd}>
                <div className="modal-body">
                  <DoctorFormFields departments={departments} form={form} setForm={setForm}
                    certInput={certInput} setCertInput={setCertInput} addCert={addCert} removeCert={removeCert}
                    awardInput={awardInput} setAwardInput={setAwardInput} addAward={addAward} removeAward={removeAward}
                  />
                </div>
                <div className="modal-footer border-0">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setShowAddModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? <><span className="spinner-border spinner-border-sm me-2"></span>Saving…</> : 'Add Doctor'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ===== EDIT DOCTOR MODAL ===== */}
      {showEditModal && selectedDoctor && (
        <div className="modal fade show d-block" tabIndex={-1} style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
            <div className="modal-content border-0 shadow">
              <div className="modal-header border-0 pb-0">
                <h5 className="modal-title fw-bold"><i className="ti ti-edit text-warning me-2"></i>Edit Doctor — {selectedDoctor.name}</h5>
                <button className="btn-close" onClick={() => setShowEditModal(false)}></button>
              </div>
              <form onSubmit={handleEdit}>
                <div className="modal-body">
                  <DoctorFormFields departments={departments} form={form} setForm={setForm}
                    certInput={certInput} setCertInput={setCertInput} addCert={addCert} removeCert={removeCert}
                    awardInput={awardInput} setAwardInput={setAwardInput} addAward={addAward} removeAward={removeAward}
                  />
                </div>
                <div className="modal-footer border-0">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-warning text-white" disabled={saving}>
                    {saving ? <><span className="spinner-border spinner-border-sm me-2"></span>Updating…</> : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ===== DELETE CONFIRM MODAL ===== */}
      {showDeleteModal && selectedDoctor && (
        <div className="modal fade show d-block" tabIndex={-1} style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-sm modal-dialog-centered">
            <div className="modal-content border-0 shadow">
              <div className="modal-body text-center p-4">
                <div className="avatar-lg bg-soft-danger rounded-circle mx-auto mb-3 d-flex align-items-center justify-content-center" style={{ width: 64, height: 64 }}>
                  <i className="ti ti-trash text-danger fs-28"></i>
                </div>
                <h5 className="fw-bold mb-2">Delete Doctor?</h5>
                <p className="text-muted fs-14 mb-0">Are you sure you want to delete <strong>{selectedDoctor.name}</strong>? This action cannot be undone.</p>
              </div>
              <div className="modal-footer border-0 justify-content-center gap-2 pt-0 pb-4">
                <button className="btn btn-outline-secondary px-4" onClick={() => setShowDeleteModal(false)}>Cancel</button>
                <button className="btn btn-danger px-4" onClick={handleDelete} disabled={deleting}>
                  {deleting ? <><span className="spinner-border spinner-border-sm me-2"></span>Deleting…</> : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .doctor-card { transition: all 0.3s ease; }
        .hover-translate:hover { transform: translateY(-5px); }
        .avatar-xxl { width: 100px; height: 100px; }
        .avatar-xxl img { width: 100%; height: 100%; object-fit: cover; }
        .bg-soft-primary { background-color: rgba(var(--bs-primary-rgb), 0.1); }
        .bg-soft-success { background-color: rgba(var(--bs-success-rgb), 0.1); }
        .bg-soft-warning { background-color: rgba(var(--bs-warning-rgb), 0.1); }
        .bg-soft-info { background-color: rgba(var(--bs-info-rgb), 0.1); }
        .bg-soft-secondary { background-color: rgba(var(--bs-secondary-rgb), 0.1); }
        .bg-soft-danger { background-color: rgba(var(--bs-danger-rgb), 0.1); }
        @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  )
}

// ===== Shared form fields component =====
function DoctorFormFields({
  departments,
  form, setForm,
  certInput, setCertInput, addCert, removeCert,
  awardInput, setAwardInput, addAward, removeAward,
}: {
  departments: string[]
  form: DoctorForm
  setForm: React.Dispatch<React.SetStateAction<DoctorForm>>
  certInput: string
  setCertInput: (v: string) => void
  addCert: () => void
  removeCert: (i: number) => void
  awardInput: { title: string; year: string }
  setAwardInput: React.Dispatch<React.SetStateAction<{ title: string; year: string }>>
  addAward: () => void
  removeAward: (i: number) => void
}) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target
    setForm(f => ({
      ...f,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked
        : name === 'experience' || name === 'rating' || name === 'totalPatients' ? Number(value)
        : value
    }))
  }

  return (
    <div className="row g-3">
      <div className="col-md-6">
        <label className="form-label fw-medium">Full Name <span className="text-danger">*</span></label>
        <input name="name" className="form-control" placeholder="Dr. John Smith" value={form.name} onChange={handleChange} required />
      </div>
      <div className="col-md-6">
        <label className="form-label fw-medium">Email <span className="text-danger">*</span></label>
        <input name="email" type="email" className="form-control" placeholder="doctor@hospital.com" value={form.email} onChange={handleChange} required />
      </div>
      <div className="col-md-6">
        <label className="form-label fw-medium">Specialization <span className="text-danger">*</span></label>
        <select name="specialization" className="form-select" value={form.specialization} onChange={handleChange} required>
          <option value="">Select Specialization</option>
          {['Cardiologist','Neurologist','Orthopedician','Pediatrician','General Physician','Oncologist','Radiologist','Dermatologist','ENT Specialist','Psychiatrist'].map(s => <option key={s}>{s}</option>)}
        </select>
      </div>
      <div className="col-md-6">
        <label className="form-label fw-medium">Department</label>
        <select name="department" required className="form-select" value={form.department} onChange={handleChange}>
          <option value="">Select Department</option>
          {departments.map(d => <option key={d}>{d}</option>)}
        </select>
      </div>
      <div className="col-md-6">
        <label className="form-label fw-medium">Phone</label>
        <input name="phone" className="form-control" placeholder="+91 98765 43210" value={form.phone} onChange={handleChange} />
      </div>
      <div className="col-md-6">
        <label className="form-label fw-medium" htmlFor="doctor-registration">Registration number *</label>
        <input id="doctor-registration" name="licenseNumber" required maxLength={100} className="form-control" value={form.licenseNumber} onChange={handleChange} />
        <small>Enter the number on the doctor's registration certificate.</small>
      </div>
      <div className="col-md-3">
        <label className="form-label fw-medium">Experience (Years)</label>
        <input name="experience" type="number" min={0} className="form-control" value={form.experience} onChange={handleChange} />
      </div>
      <div className="col-md-3">
        <label className="form-label fw-medium">Degree / Qualification</label>
        <input name="degree" className="form-control" placeholder="MBBS, MD" value={form.degree} onChange={handleChange} />
      </div>
      <div className="col-md-12">
        <div className="form-check form-switch">
          <input className="form-check-input" type="checkbox" id="availableSwitch" name="available" checked={form.available}
            onChange={e => setForm(f => ({ ...f, available: e.target.checked }))} />
          <label className="form-check-label fw-medium" htmlFor="availableSwitch">Available for OPD</label>
        </div>
      </div>

      {/* Certifications */}
      <div className="col-12">
        <label className="form-label fw-medium">Certifications</label>
        <div className="input-group mb-2">
          <input className="form-control" placeholder="Add certification name…" value={certInput}
            onChange={e => setCertInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCert() } }} />
          <button type="button" className="btn btn-outline-primary" onClick={addCert}>Add</button>
        </div>
        {form.certifications.length > 0 && (
          <div className="d-flex flex-wrap gap-2">
            {form.certifications.map((c, i) => (
              <span key={i} className="badge bg-soft-info text-info px-3 py-2 d-flex align-items-center gap-2" style={{ fontSize: 13 }}>
                {c}
                <button type="button" onClick={() => removeCert(i)} style={{ background: 'none', border: 'none', color: 'inherit', padding: 0, cursor: 'pointer', lineHeight: 1 }}>
                  <i className="ti ti-x fs-12"></i>
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Awards */}
      <div className="col-12">
        <label className="form-label fw-medium">Awards</label>
        <div className="row g-2 mb-2">
          <div className="col-7">
            <input className="form-control" placeholder="Award title…" value={awardInput.title}
              onChange={e => { const val = e.target.value; setAwardInput(a => ({ ...a, title: val })) }} />
          </div>
          <div className="col-3">
            <input className="form-control" placeholder="Year" value={awardInput.year}
              onChange={e => { const val = e.target.value; setAwardInput(a => ({ ...a, year: val })) }} />
          </div>
          <div className="col-2">
            <button type="button" className="btn btn-outline-warning w-100" onClick={addAward}>Add</button>
          </div>
        </div>
        {form.awards.length > 0 && (
          <ul className="list-group list-group-flush">
            {form.awards.map((a, i) => (
              <li key={i} className="list-group-item d-flex align-items-center justify-content-between px-0 py-1">
                <span className="fs-14"><i className="ti ti-trophy text-warning me-2"></i>{a.title} <span className="text-muted">({a.year})</span></span>
                <button type="button" className="btn btn-sm btn-soft-danger" onClick={() => removeAward(i)}>
                  <i className="ti ti-trash fs-13"></i>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}


