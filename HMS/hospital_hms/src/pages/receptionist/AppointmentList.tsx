import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { appointmentService } from '../../services/appointmentService'
import { Appointment } from '../../types'

export default function AppointmentList() {
  const navigate = useNavigate()
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [history, setHistory] = useState(false)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('All')
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    fetchAppointments()
  }, [history])

  const fetchAppointments = async () => {
    setLoading(true)
    try {
      const data = await appointmentService.getAllAppointments(history ? 'history' : 'upcoming')
      // Note: Backend might return different structures, adapting to common patterns
      const list = Array.isArray(data) ? data : (data.data || [])
      setAppointments(list)
    } catch (err) {
      console.error('Error fetching appointments:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleStatusChange = async (id: string, newStatus: any) => {
    try {
      await appointmentService.updateStatus(id, newStatus)
      fetchAppointments()
    } catch (err) {
      alert((err as any).response?.data?.message || 'Could not update appointment')
    }
  }

  const handleDelete = async (id: string) => {
    if (window.confirm('Cancel this appointment?')) {
      try {
        await appointmentService.deleteAppointment(id)
        fetchAppointments()
      } catch (err) {
        console.error('Error deleting appointment:', err)
        alert('Failed to delete appointment')
      }
    }
  }

  const filtered = appointments.filter(a => {
    const matchesFilter = filter === 'All' || a.status === filter
    const matchesSearch = 
      (a.patientName?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (a.doctorName?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (a.id?.toLowerCase() || '').includes(searchTerm.toLowerCase())
    return matchesFilter && matchesSearch
  })

  // Status helper for colors
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Confirmed': return 'bg-soft-success text-success'
      case 'Scheduled': return 'bg-soft-info text-info'
      case 'Checked In': return 'bg-soft-primary text-primary'
      case 'Waiting': return 'bg-soft-warning text-warning'
      case 'Completed': return 'bg-soft-secondary text-secondary'
      case 'Cancelled': return 'bg-soft-danger text-danger'
      default: return 'bg-soft-primary text-primary'
    }
  }

  return (
    <div className="content pb-0">
      <button className="btn btn-outline-primary mb-3" onClick={() => setHistory(!history)}>{history ? "Show upcoming appointments" : "View appointment history"}</button>
      <div className="d-md-flex d-block align-items-center justify-content-between page-breadcrumb mb-4">
        <div className="my-auto mb-2">
          <h2 className="mb-1 fw-bold text-dark">Appointment Management</h2>
          <nav><ol className="breadcrumb mb-0">
            <li className="breadcrumb-item"><Link to="/receptionist/dashboard"><i className="ti ti-smart-home"></i></Link></li>
            <li className="breadcrumb-item active">Appointments</li>
          </ol></nav>
        </div>
        <div className="d-flex gap-2">
          <button onClick={fetchAppointments} className="btn btn-white border shadow-sm me-2">
            <i className="ti ti-refresh me-1"></i>Refresh
          </button>
          <Link to="/receptionist/appointments/new" className="btn btn-primary-gradient text-white d-flex align-items-center shadow-sm">
            <i className="ti ti-calendar-plus me-2"></i>Book New Appointment
          </Link>
        </div>
      </div>

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body p-3">
          <div className="row g-3 align-items-center">
            <div className="col-md-6">
              <div className="d-flex gap-2 flex-wrap">
                {['All', 'Scheduled', 'Checked In', 'Waiting', 'Confirmed', 'Completed', 'Cancelled'].map(s => (
                  <button 
                    key={s} 
                    className={`btn btn-sm px-3 rounded-pill transition-all ${filter === s ? 'btn-primary shadow-sm' : 'btn-light text-secondary'}`}
                    onClick={() => setFilter(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <div className="col-md-6">
              <div className="input-group">
                <span className="input-group-text bg-white border-end-0"><i className="ti ti-search text-muted"></i></span>
                <input 
                  type="text" 
                  className="form-control border-start-0 ps-0" 
                  placeholder="Search by patient, doctor or ID..."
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
              <thead className="bg-light">
                <tr>
                  <th className="ps-4">ID / Token</th>
                  <th>Patient</th>
                  <th>Doctor & Department</th>
                  <th>Date & Time</th>
                  <th>Status</th>
                  <th className="text-end pe-4">Action</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} className="text-center py-5">
                      <div className="spinner-border text-primary" role="status">
                        <span className="visually-hidden">Loading...</span>
                      </div>
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-5">
                      <div className="mb-3"><i className="ti ti-calendar-off fs-1 text-muted"></i></div>
                      <h5 className="text-muted">No appointments found</h5>
                      <p className="text-muted small">Try adjusting your filters or search term</p>
                    </td>
                  </tr>
                ) : filtered.map((a) => (
                  <tr key={a.id} className="transition-all hover-row">
                    <td className="ps-4">
                      <span className="fw-bold text-primary">#{String(a.id || '').slice(-5).toUpperCase() || 'N/A'}</span>
                    </td>
                    <td>
                      <div className="d-flex align-items-center">
                        <div className="avatar avatar-sm bg-soft-primary text-primary rounded-circle me-2">
                          {a.patientName?.charAt(0) || 'P'}
                        </div>
                        <div>
                          <div className="fw-bold text-dark">{a.patientName || 'Unknown Patient'}</div>
                          <div className="small text-muted">{a.type || 'General'}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="fw-medium text-dark">{a.doctorName || 'No Doctor Assigned'}</div>
                      <div className="small text-muted">{a.department || 'General Medicine'}</div>
                    </td>
                    <td>
                      <div className="fw-medium text-dark"><i className="ti ti-calendar me-1"></i>{a.date}</div>
                      <div className="small text-muted"><i className="ti ti-clock me-1"></i>{a.time}</div>
                    </td>
                    <td>
                      <span className={`badge px-3 py-2 rounded-pill fw-medium ${getStatusBadge(a.status)}`}>
                        {a.status}
                      </span>
                    </td>
                    <td className="text-end pe-4">
                      <div className="dropdown">
                        <button className="btn btn-icon btn-light btn-sm rounded-circle" data-bs-toggle="dropdown">
                          <i className="ti ti-dots-vertical"></i>
                        </button>
                        <ul className="dropdown-menu dropdown-menu-end border-0 shadow-sm p-2">
                          <li><h6 className="dropdown-header">Manage Status</h6></li>
                          {['Scheduled', 'Confirmed'].includes(a.status) && (
                            <li><button className="dropdown-item rounded" onClick={() => handleStatusChange(a.id, 'Checked In')}><i className="ti ti-login me-2 text-success"></i>Check In</button></li>
                          )}
                          {a.status === 'Checked In' && (
                            <li><button className="dropdown-item rounded" onClick={() => handleStatusChange(a.id, 'Waiting')}><i className="ti ti-clock me-2 text-warning"></i>Mark Waiting</button></li>
                          )}
                          {a.status === 'Scheduled' && (
                            <li><button className="dropdown-item rounded" onClick={() => handleStatusChange(a.id, 'Confirmed')}><i className="ti ti-check me-2 text-info"></i>Confirm</button></li>
                          )}
                          <li><hr className="dropdown-divider" /></li>
                          <li><Link className="dropdown-item rounded" to={`/receptionist/appointments/edit/${a.id}`}><i className="ti ti-edit me-2 text-primary"></i>Edit Details</Link></li>
                          <li><button className="dropdown-item rounded text-danger" onClick={() => handleDelete(a.id)}><i className="ti ti-trash me-2"></i>Cancel appointment</button></li>
                        </ul>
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
        .bg-primary-gradient {
          background: linear-gradient(45deg, #2e37a4, #00d2ff);
          border: none;
        }
        .bg-primary-gradient:hover {
          background: linear-gradient(45deg, #242c83, #00b8e0);
          transform: translateY(-1px);
        }
        .bg-soft-primary { background-color: rgba(46, 55, 164, 0.1) !important; color: #2e37a4 !important; }
        .bg-soft-success { background-color: rgba(26, 188, 156, 0.1) !important; color: #1abc9c !important; }
        .bg-soft-warning { background-color: rgba(243, 156, 18, 0.1) !important; color: #f39c12 !important; }
        .bg-soft-danger { background-color: rgba(231, 76, 60, 0.1) !important; color: #e74c3c !important; }
        .bg-soft-info { background-color: rgba(52, 152, 219, 0.1) !important; color: #3498db !important; }
        .bg-soft-secondary { background-color: rgba(149, 165, 166, 0.1) !important; color: #95a5a6 !important; }
        
        .transition-all { transition: all 0.2s ease; }
        .hover-row:hover { background-color: #f8f9fa !important; }
        .avatar-sm { width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; font-weight: bold; }
        .btn-icon { width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; padding: 0; }
        .dropdown-item i { width: 1.25rem; }
      `}</style>
    </div>
  )
}

