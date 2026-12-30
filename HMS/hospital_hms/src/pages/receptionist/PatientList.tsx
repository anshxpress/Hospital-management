import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { patientService } from '../../services/patientService'

export default function PatientList() {
  const [patients, setPatients] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    fetchPatients()
  }, [])

  const fetchPatients = async () => {
    try {
      const data = await patientService.getAllPatients()
      setPatients(data.data || [])
    } catch (err) {
      console.error('Error fetching patients:', err)
    } finally {
      setLoading(false)
    }
  }

  const filteredPatients = patients.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.phone?.includes(searchTerm) ||
    p.email?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const stats = [
    { label: 'Total Patients', value: patients.length.toString(), icon: 'ti-users', bg: 'bg-soft-primary', text: 'text-primary' },
    { label: 'Today Registrations', value: patients.filter(p => new Date(p.created_at).toDateString() === new Date().toDateString()).length.toString(), icon: 'ti-user-plus', bg: 'bg-soft-success', text: 'text-success' },
    { label: 'Active Cases', value: '24', icon: 'ti-activity', bg: 'bg-soft-warning', text: 'text-warning' },
    { label: 'Verified', value: patients.length.toString(), icon: 'ti-user-check', bg: 'bg-soft-info', text: 'text-info' },
  ]

  return (
    <div className="content pb-0">
      <div className="d-md-flex d-block align-items-center justify-content-between page-breadcrumb mb-4">
        <div className="my-auto mb-2">
          <h2 className="mb-1 fw-bold">Patient Management</h2>
          <nav><ol className="breadcrumb mb-0">
            <li className="breadcrumb-item"><Link to="/receptionist/dashboard"><i className="ti ti-smart-home"></i></Link></li>
            <li className="breadcrumb-item active">Patients</li>
          </ol></nav>
        </div>
        <div className="d-flex gap-2">
          <Link to="/receptionist/patients/create" className="btn btn-primary d-flex align-items-center">
            <i className="ti ti-user-plus me-2"></i>Register New Patient
          </Link>
        </div>
      </div>

      <div className="row mb-4">
        {stats.map((s, i) => (
          <div key={i} className="col-xl-3 col-sm-6">
            <div className="card border-0 shadow-sm">
              <div className="card-body">
                <div className="d-flex align-items-center justify-content-between">
                  <div><p className="text-muted mb-1 fs-14 fw-medium">{s.label}</p><h3 className="mb-0 fw-bold">{s.value}</h3></div>
                  <div className={`avatar-md ${s.bg} rounded-circle d-flex align-items-center justify-content-center`}>
                    <i className={`ti ${s.icon} fs-24 ${s.text}`}></i>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body p-3">
          <div className="row g-3 align-items-center">
            <div className="col-md-6">
              <div className="input-group">
                <span className="input-group-text bg-white border-end-0"><i className="ti ti-search text-muted"></i></span>
                <input 
                  type="text" 
                  className="form-control border-start-0" 
                  placeholder="Search by Name, Phone or Email..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="card-body p-0">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="thead-light">
                <tr>
                  <th>Patient ID</th>
                  <th>Patient Name</th>
                  <th>Phone No</th>
                  <th>Email</th>
                  <th>Registered Date</th>
                  <th>Status</th>
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={7} className="text-center py-5">Loading patients...</td></tr>
                ) : filteredPatients.length === 0 ? (
                  <tr><td colSpan={7} className="text-center py-5">No patients found</td></tr>
                ) : filteredPatients.map((p) => (
                  <tr key={p.id}>
                    <td><span className="badge bg-soft-primary text-primary">PAT-{String(p.id).padStart(4, '0')}</span></td>
                    <td className="fw-bold">{p.name}</td>
                    <td>{p.phone || 'N/A'}</td>
                    <td>{p.email}</td>
                    <td>{new Date(p.created_at).toLocaleDateString()}</td>
                    <td><span className={`badge ${p.isactive ? 'bg-soft-success text-success' : 'bg-soft-danger text-danger'}`}>{p.isactive ? 'Active' : 'Inactive'}</span></td>
                    <td className="text-end">
                      <div className="d-flex justify-content-end gap-1">
                        <button className="btn btn-icon btn-sm btn-soft-primary"><i className="ti ti-edit"></i></button>
                        <button className="btn btn-icon btn-sm btn-soft-danger"><i className="ti ti-trash"></i></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <style>{`
        .bg-soft-primary { background-color: rgba(var(--bs-primary-rgb), 0.1); }
        .bg-soft-success { background-color: rgba(var(--bs-success-rgb), 0.1); }
        .bg-soft-warning { background-color: rgba(var(--bs-warning-rgb), 0.1); }
        .bg-soft-info { background-color: rgba(var(--bs-info-rgb), 0.1); }
        .bg-soft-danger { background-color: rgba(var(--bs-danger-rgb), 0.1); }
      `}</style>
    </div>
  )
}
