import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuthStore } from '../../store'
import { appointmentService } from '../../services/appointmentService'
import { Appointment } from '../../types'

const StatusBadge = ({ status }: { status: string }) => {
  const m: Record<string, string> = {
    Confirmed: 'badge bg-soft-success text-success',
    Scheduled: 'badge bg-soft-info text-info',
    'Checked In': 'badge bg-soft-primary text-primary',
    Waiting: 'badge bg-soft-warning text-warning',
    Cancelled: 'badge bg-soft-danger text-danger',
    Completed: 'badge bg-soft-secondary text-secondary',
  }
  return <span className={`badge rounded-pill ${m[status] || 'bg-secondary'}`}>{status}</span>
}

export default function AdminDashboard() {
  const { user } = useAuthStore()
  const [recentAppointments, setRecentAppointments] = useState<any[]>([])
  const [statsData, setStatsData] = useState({ 
    todayAppointments: 0, 
    checkedIn: 0, 
    waiting: 0, 
    newPatients: 0, 
    totalPatients: 0, 
    totalDoctors: 0,
    totalRevenue: 0,
    departmentStats: [] as { label: string, value: number }[]
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [apptsRes, statsRes] = await Promise.all([
          appointmentService.getAllAppointments('today'),
          appointmentService.getDashboardStats()
        ])
        
        // Take last 5 for "Recent"
        const list = Array.isArray(apptsRes) ? apptsRes : (apptsRes.data || [])
        setRecentAppointments(list.slice(0, 5))
        
        const sd = statsRes.data
        setStatsData({
          todayAppointments: sd?.todayAppointments ?? 0,
          checkedIn: sd?.checkedIn ?? 0,
          waiting: sd?.waiting ?? 0,
          newPatients: sd?.newPatients ?? 0,
          totalPatients: sd?.totalPatients ?? 0,
          totalDoctors: sd?.totalDoctors ?? 0,
          totalRevenue: sd?.totalRevenue ?? 0,
          departmentStats: sd?.departmentStats || []
        })
      } catch (err) {
        console.error('Error fetching dashboard data:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  const stats = [
    { label: 'Total Patients', value: String(statsData.totalPatients), icon: 'ti-user-heart', bg: 'bg-soft-primary', text: 'text-primary', path: '/admin/patients' },
    { label: 'Total Doctors', value: String(statsData.totalDoctors), icon: 'ti-user-plus', bg: 'bg-soft-success', text: 'text-success', path: '/admin/doctors' },
    { label: "Today's Appointments", value: String(statsData.todayAppointments), icon: 'ti-calendar-check', bg: 'bg-soft-warning', text: 'text-warning', path: '/admin/appointments' },
    { label: 'Paid invoices', value: 'Rs. ' + Number(statsData.totalRevenue).toLocaleString('en-IN'), icon: 'ti-coins', bg: 'bg-soft-danger', text: 'text-danger', path: '/admin/invoices' },
  ]

  const quickStats = [
    { label: 'Checked in', value: statsData.checkedIn, cls: 'bg-primary' },
    { label: 'Waiting', value: statsData.waiting, cls: 'bg-warning' },
  ].map(row => ({ ...row, percent: statsData.todayAppointments ? Math.round(100 * row.value / statsData.todayAppointments) : 0 }))

  return (
    <div className="content pb-0">
      {/* Header */}
      <div className="d-md-flex d-block align-items-center justify-content-between page-breadcrumb mb-4">
        <div className="my-auto mb-2">
          <h2 className="mb-1 fw-bold">Admin Dashboard</h2>
          <nav><ol className="breadcrumb mb-0">
            <li className="breadcrumb-item"><Link to="/admin/dashboard"><i className="ti ti-smart-home"></i></Link></li>
            <li className="breadcrumb-item active">Dashboard Overview</li>
          </ol></nav>
        </div>
        <div className="d-flex my-xl-auto right-content align-items-center flex-wrap gap-2">
          <Link to="/admin/appointments/new" className="btn btn-primary-gradient text-white d-flex align-items-center shadow-sm">
            <i className="ti ti-circle-plus me-2"></i>Schedule Appointment
          </Link>
        </div>
      </div>

      {/* Welcome banner */}
      <div className="alert alert-primary-gradient alert-dismissible border-0 shadow-sm mb-4 d-flex align-items-center text-white" role="alert">
        <i className="ti ti-wave-saw-tool fs-22 me-3"></i>
        <div>
          <strong className="fs-18">Welcome back, {user?.name}!</strong>
          <div className="opacity-75 fs-14">You have {statsData.todayAppointments} appointments today. {statsData.checkedIn} patients have checked in.</div>
        </div>
        <button type="button" className="btn-close btn-close-white" data-bs-dismiss="alert"></button>
      </div>

      {/* Stats Cards */}
      <div className="row">
        {stats.map((s, i) => (
          <div key={i} className="col-xl-3 col-sm-6 mb-4">
            <Link to={s.path} className="text-decoration-none">
              <div className="card border-0 shadow-sm hover-translate-y h-100">
                <div className="card-body">
                  <div className="d-flex align-items-center justify-content-between">
                    <div>
                      <p className="text-muted mb-1 fs-14 fw-medium">{s.label}</p>
                      <h2 className="fw-bold mb-0">{loading ? '...' : s.value}</h2>
                    </div>
                    <div className={`avatar-md ${s.bg} flex-shrink-0 rounded-circle d-flex align-items-center justify-content-center shadow-xs`}>
                      <i className={`ti ${s.icon} fs-24 ${s.text}`}></i>
                    </div>
                  </div>

                </div>
              </div>
            </Link>
          </div>
        ))}
      </div>

      {/* Main Content Area */}
      <div className="row">
        <div className="col-xl-8 d-flex mb-4">
          <div className="card border-0 shadow-sm flex-fill">
            <div className="card-header bg-white border-0 d-flex justify-content-between align-items-center py-3">
              <h5 className="card-title mb-0 fw-bold"><i className="ti ti-calendar-time me-2 text-primary"></i>Today's appointments</h5>
              <Link to="/admin/appointments" className="btn btn-sm btn-light border">View All Monitoring</Link>
            </div>
            <div className="card-body p-0">
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="bg-lightest border-bottom">
                    <tr>
                      <th className="ps-4">ID</th><th>Patient</th><th>Doctor</th><th>Dept</th><th>Status</th><th className="text-end pe-4">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                       <tr><td colSpan={6} className="text-center py-5"><div className="spinner-border spinner-border-sm text-primary"></div></td></tr>
                    ) : recentAppointments.length === 0 ? (
                      <tr><td colSpan={6} className="text-center py-5 text-muted">No appointments found for today.</td></tr>
                    ) : recentAppointments.map(a => (
                      <tr key={a.id} className="hover-light">
                        <td className="ps-4">
                          <Link to={`/admin/appointments/edit/${a.id}`} className="text-primary fw-bold font-monospace">#{String(a.id || '').slice(-5).toUpperCase()}</Link>
                        </td>
                        <td className="fw-medium">{a.patientName || a.patient}</td>
                        <td>{a.doctorName || a.doctor}</td>
                        <td><span className="small text-muted">{a.department || a.dept}</span></td>
                        <td><StatusBadge status={a.status} /></td>
                        <td className="text-end pe-4">
                          <Link to={`/admin/appointments/edit/${a.id}`} className="btn btn-icon btn-sm btn-soft-primary rounded-circle"><i className="ti ti-edit"></i></Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
        
        <div className="col-xl-4 d-flex mb-4">
          <div className="card border-0 shadow-sm flex-fill">
            <div className="card-header bg-white border-0 py-3"><h5 className="card-title mb-0 fw-bold">Today's queue</h5></div>
            <div className="card-body">
              {quickStats.map((s, i) => (
                <div key={i} className="mb-4">
                  <div className="d-flex align-items-center justify-content-between mb-2">
                    <p className="mb-0 fs-14 fw-medium text-dark">{s.label}</p>
                    <span className="fw-bold fs-14">{s.value} of {statsData.todayAppointments}</span>
                  </div>
                  <div className="progress rounded-pill" style={{ height: 6 }}>
                    <div className={`progress-bar progress-bar-animated ${s.cls}`} style={{ width: `${s.percent}%` }}></div>
                  </div>
                </div>
              ))}
              <hr className="my-4" />
              <div className="p-3 rounded bg-light border border-dashed">
                <div className="text-center">
                  <h6 className="mb-1 fw-bold text-dark">{statsData.newPatients}</h6>
                  <p className="text-muted small mb-0">New Patients Registered Today</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .btn-primary-gradient {
          background: linear-gradient(135deg, #4e54c8 0%, #8f94fb 100%);
          border: none; transition: transform 0.2s;
        }
        .btn-primary-gradient:hover { transform: translateY(-2px); color: white; }
        .alert-primary-gradient {
          background: linear-gradient(135deg, #4e54c8 0%, #8f94fb 100%);
        }
        .hover-translate-y { transition: transform 0.3s; }
        .hover-translate-y:hover { transform: translateY(-5px); }
        .bg-lightest { background-color: #fcfdfe; }
        .bg-soft-primary { background-color: rgba(78, 84, 200, 0.1) !important; color: #4e54c8 !important; }
        .bg-soft-success { background-color: rgba(46, 204, 113, 0.1) !important; color: #27ae60 !important; }
        .bg-soft-warning { background-color: rgba(243, 156, 18, 0.1) !important; color: #f39c12 !important; }
        .bg-soft-danger { background-color: rgba(231, 76, 60, 0.1) !important; color: #e74c3c !important; }
        .bg-soft-info { background-color: rgba(52, 152, 219, 0.1) !important; color: #3498db !important; }
        .bg-soft-secondary { background-color: rgba(149, 165, 166, 0.1) !important; color: #95a5a6 !important; }
        
        .shadow-xs { box-shadow: 0 2px 4px rgba(0,0,0,0.05); }
        .font-monospace { font-family: 'Roboto Mono', monospace; }
        .hover-light:hover { background-color: #f8fbff; }
      `}</style>
    </div>
  )
}

