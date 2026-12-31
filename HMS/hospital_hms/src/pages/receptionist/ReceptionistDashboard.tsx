import type { Appointment } from '@/types'
import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuthStore } from '../../store'
import { appointmentService } from '../../services/appointmentService'

export default function ReceptionistDashboard() {
  const { user } = useAuthStore()
  const [stats, setStats] = useState({
    todayAppointments: 0,
    checkedIn: 0,
    waiting: 0,
    newPatients: 0
  })
  const [queue, setQueue] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      const [statsRes, queueRes] = await Promise.all([
        appointmentService.getDashboardStats(),
        appointmentService.getAllAppointments('today')
      ])
      setStats(statsRes.data || { todayAppointments: 0, checkedIn: 0, waiting: 0, newPatients: 0 })
      // Take only the first 5 for the dashboard queue
      setQueue((queueRes.data || []).filter((a: any) => ['Checked In','Waiting'].includes(a.status)).slice(0, 5))
    } catch (err) {
      console.error('Error fetching dashboard data:', err)
    } finally {
      setLoading(false)
    }
  }

  const statCards = [
    { label:"Today's Appointments", value: stats.todayAppointments.toString(), icon:'ti-calendar-check', bg:'bg-soft-warning', text:'text-warning' },
    { label:'Checked In', value: stats.checkedIn.toString(), icon:'ti-login', bg:'bg-soft-success', text:'text-success' },
    { label:'Waiting', value: stats.waiting.toString(), icon:'ti-clock', bg:'bg-soft-primary', text:'text-primary' },
    { label:'New Patients Today', value: stats.newPatients.toString(), icon:'ti-user-plus', bg:'bg-soft-info', text:'text-info' },
  ]

  return (
    <div className="content pb-0">
      <div className="d-md-flex d-block align-items-center justify-content-between page-breadcrumb mb-4">
        <div className="my-auto mb-2">
          <h2 className="mb-1 fw-bold">Front Desk Dashboard</h2>
          <nav><ol className="breadcrumb mb-0">
            <li className="breadcrumb-item"><i className="ti ti-smart-home"></i></li>
            <li className="breadcrumb-item active">Dashboard</li>
          </ol></nav>
        </div>
        <div className="d-flex gap-2">
          <Link to="/receptionist/patients/create" className="btn btn-white"><i className="ti ti-user-plus me-1"></i>New Patient</Link>
          <Link to="/receptionist/appointments/new" className="btn btn-warning text-white"><i className="ti ti-calendar-plus me-1"></i>Book Appointment</Link>
        </div>
      </div>

      <div className="alert border-0 mb-4 d-flex align-items-center" style={{background:'linear-gradient(135deg,#f59e0b,#d97706)',color:'white'}}>
        <i className="ti ti-headset fs-22 me-3"></i>
        <div>
          <strong>On Shift: {user?.name}</strong>
          <span className="ms-3 opacity-75 fs-14">Morning Shift &bull; 08:00 AM – 04:00 PM &bull; Front Desk Station 1</span>
        </div>
        <span className="ms-auto badge bg-white text-warning fw-semibold">Active</span>
      </div>

      <div className="row">
        {statCards.map((s,i)=>(
          <div key={i} className="col-xl-3 col-sm-6">
            <div className="card border-0 shadow-sm"><div className="card-body">
              <div className="d-flex align-items-center justify-content-between">
                <div><p className="text-muted fw-medium fs-14 mb-1">{s.label}</p><h2 className="fw-bold">{s.value}</h2></div>
                <div className={`avatar-md ${s.bg} rounded-circle d-flex align-items-center justify-content-center`}>
                  <i className={`ti ${s.icon} fs-24 ${s.text}`}></i>
                </div>
              </div>
            </div></div>
          </div>
        ))}
      </div>

      <div className="row">
        <div className="col-xl-12 d-flex">
          <div className="card flex-fill border-0 shadow-sm">
            <div className="card-header d-flex justify-content-between align-items-center bg-white border-bottom">
              <h5 className="card-title mb-0">Patient Queue (Today)</h5>
              <Link to="/receptionist/appointments" className="btn btn-sm btn-white">Full List</Link>
            </div>
            <div className="card-body p-0">
              <div className="table-responsive">
                <table className="table table-hover mb-0">
                  <thead className="thead-light"><tr><th>Token</th><th>Patient</th><th>Doctor</th><th>Time</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>
                    {loading ? (
                      <tr><td colSpan={6} className="text-center py-4">Loading queue...</td></tr>
                    ) : queue.length === 0 ? (
                      <tr><td colSpan={6} className="text-center py-4">No patients in queue</td></tr>
                    ) : queue.map((q,i)=>{
                      const cls=q.status==='Checked In'?'bg-soft-success text-success':q.status==='Waiting'?'bg-soft-warning text-warning':'bg-soft-primary text-primary'
                      return <tr key={i}>
                        <td><span className="badge bg-primary">{q.token}</span></td>
                        <td className="fw-medium">{q.patientName}</td><td>{q.doctorName}</td><td>{q.time}</td>
                        <td><span className={`badge ${cls}`}>{q.status}</span></td>
                        <td><div className="d-flex gap-1">
                          <Link to="/receptionist/appointments" className="btn btn-sm btn-soft-primary"><i className="ti ti-eye"></i></Link>
                        </div></td>
                      </tr>
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="footer text-center bg-white p-3 border-top mt-4">
        <p className="text-dark mb-0">2025 &copy; <a href="#" className="link-primary">Hashedbit Innovations</a>. All Rights Reserved.</p>
      </div>
      <style>{`
        .bg-soft-primary { background-color: rgba(var(--bs-primary-rgb), 0.1); }
        .bg-soft-success { background-color: rgba(var(--bs-success-rgb), 0.1); }
        .bg-soft-warning { background-color: rgba(var(--bs-warning-rgb), 0.1); }
        .bg-soft-info { background-color: rgba(var(--bs-info-rgb), 0.1); }
      `}</style>
    </div>
  )
}
