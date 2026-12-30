import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { appointmentService } from '../../services/appointmentService'
import { Appointment } from '../../types'

export default function AppointmentManagement() {
  const navigate = useNavigate()
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('All')
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    fetchAppointments()
  }, [])

  const fetchAppointments = async () => {
    setLoading(true)
    try {
      const data = await appointmentService.getAllAppointments()
      const list = Array.isArray(data) ? data : (data.data || [])
      // Sort by ID ascending for a logical reference order
      const sortedList = [...list].sort((a, b) => Number(a.id) - Number(b.id))
      setAppointments(sortedList)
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
      console.error('Error updating status:', err)
    }
  }

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this appointment? This action cannot be undone.')) {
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
      <div className="d-md-flex d-block align-items-center justify-content-between page-breadcrumb mb-4">
        <div className="my-auto mb-2">
          <h2 className="mb-1 fw-bold text-dark">Appointment Management</h2>
          <nav><ol className="breadcrumb mb-0">
            <li className="breadcrumb-item"><Link to="/admin/dashboard"><i className="ti ti-smart-home"></i></Link></li>
            <li className="breadcrumb-item active">Appointments</li>
          </ol></nav>
        </div>
        <div className="d-flex gap-2">
          <button onClick={fetchAppointments} className="btn btn-white border shadow-sm me-2">
            <i className="ti ti-refresh me-1"></i>Refresh Data
          </button>
          <Link to="/admin/appointments/new" className="btn btn-primary text-white d-flex align-items-center shadow-sm">
            <i className="ti ti-calendar-plus me-2"></i>Schedule Appointment
          </Link>
        </div>
      </div>

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body p-3">
          <div className="row g-3 align-items-center">
            <div className="col-lg-7">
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
            <div className="col-lg-5">
              <div className="input-group">
                <span className="input-group-text bg-white border-end-0"><i className="ti ti-search text-muted"></i></span>
                <input 
                  type="text" 
                  className="form-control border-start-0 ps-0" 
                  placeholder="Find by patient, doctor or ID..."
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
              <thead className="bg-lightest border-bottom">
                <tr>
                  <th className="ps-4 py-3">ID / Reference</th>
                  <th>Patient Info</th>
                  <th>Medical Provider</th>
                  <th>Schedule</th>
                  <th>Current Status</th>
                  <th className="text-center px-4">Operations</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} className="text-center py-5">
                      <div className="spinner-border text-primary" role="status">
                        <span className="visually-hidden">Loading appointments...</span>
                      </div>
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-5">
                      <div className="mb-3 text-muted"><i className="ti ti-calendar-off fs-1"></i></div>
                      <h5 className="text-muted">No appointments match your criteria</h5>
                    </td>
                  </tr>
                ) : filtered.map((a) => (
                  <tr key={a.id} className="transition-all hover-row border-bottom">
                    <td className="ps-4">
                      <span className="fw-bold text-primary font-monospace">#{String(a.id || '').slice(-6).toUpperCase() || 'N/A'}</span>
                    </td>
                    <td>
                      <div className="d-flex align-items-center">
                        <div className="avatar-sm bg-soft-primary text-primary rounded-circle me-3">
                          {a.patientName?.charAt(0) || 'P'}
                        </div>
                        <div>
                          <div className="fw-bold text-dark">{a.patientName || 'Anonymous'}</div>
                          <div className="small text-muted">{a.type || 'Standard Consultation'}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="fw-medium text-dark">{a.doctorName || 'Unassigned'}</div>
                      <div className="small text-muted">{a.department || 'Outpatient'}</div>
                    </td>
                    <td>
                      <div className="fw-medium text-dark"><i className="ti ti-calendar-event me-1 opacity-50"></i>{a.date}</div>
                      <div className="small text-muted"><i className="ti ti-clock me-1 opacity-50"></i>{a.time}</div>
                    </td>
                    <td>
                      <span className={`badge px-3 py-2 rounded-pill fw-medium ${getStatusBadge(a.status)}`}>
                        {a.status}
                      </span>
                    </td>
                    <td className="text-center px-4">
                      <div className="dropdown">
                        <button className="btn btn-icon btn-light btn-sm rounded-circle border shadow-xs mx-auto" data-bs-toggle="dropdown">
                          <i className="ti ti-dots-vertical"></i>
                        </button>
                        <ul className="dropdown-menu dropdown-menu-end border-0 shadow-lg p-2">
                          <li><h6 className="dropdown-header">Set Status</h6></li>
                          <li><button className="dropdown-item rounded" onClick={() => handleStatusChange(a.id, 'Confirmed')}><i className="ti ti-check me-2 text-success"></i>Confirm</button></li>
                          <li><button className="dropdown-item rounded" onClick={() => handleStatusChange(a.id, 'Cancelled')}><i className="ti ti-x me-2 text-danger"></i>Cancel</button></li>
                          <li><hr className="dropdown-divider" /></li>
                          <li><Link className="dropdown-item rounded" to={`/admin/appointments/edit/${a.id}`}><i className="ti ti-edit me-2 text-primary"></i>Update Details</Link></li>
                          <li><button className="dropdown-item rounded text-danger" onClick={() => handleDelete(a.id)}><i className="ti ti-trash me-2"></i>Revoke Appointment</button></li>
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
          background: linear-gradient(135deg, #4e54c8 0%, #8f94fb 100%);
          border: none;
        }
        .bg-lightest { background-color: #fcfdfe; }
        .bg-soft-primary { background-color: rgba(78, 84, 200, 0.1) !important; color: #4e54c8 !important; }
        .bg-soft-success { background-color: rgba(46, 204, 113, 0.1) !important; color: #27ae60 !important; }
        .bg-soft-warning { background-color: rgba(243, 156, 18, 0.1) !important; color: #f39c12 !important; }
        .bg-soft-danger { background-color: rgba(231, 76, 60, 0.1) !important; color: #e74c3c !important; }
        .bg-soft-info { background-color: rgba(52, 152, 219, 0.1) !important; color: #3498db !important; }
        .bg-soft-secondary { background-color: rgba(149, 165, 166, 0.1) !important; color: #95a5a6 !important; }
        
        .table-responsive { overflow: visible !important; padding-bottom: 150px; }
        .dropdown-menu { z-index: 1060; background-color: #ffffff !important; box-shadow: 0 10px 30px rgba(0,0,0,0.15) !important; border: 1px solid rgba(0,0,0,0.1) !important; }
        .dropdown { position: relative; }
        /* Ensure the row with the open dropdown is on top of other rows */
        tr:has(.dropdown-menu.show) { z-index: 10; position: relative; }
        .transition-all { transition: all 0.3s ease; }
        .hover-row:hover { background-color: #f1f4f9 !important; }
        .avatar-sm { width: 36px; height: 36px; display: flex; align-items: center; justify-content: center; font-weight: bold; border: 1px solid rgba(0,0,0,0.05); }
        .btn-icon { width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; padding: 0; position: relative; }
        .shadow-xs { box-shadow: 0 1px 2px rgba(0,0,0,0.05); }
        .font-monospace { font-family: 'Roboto Mono', monospace; letter-spacing: -0.5px; }
      `}</style>
    </div>
  )
}
