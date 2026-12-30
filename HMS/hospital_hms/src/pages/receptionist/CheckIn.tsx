import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { appointmentService } from '../../services/appointmentService'

export default function CheckIn() {
  const navigate = useNavigate()
  const [appointments, setAppointments] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchScheduled()
  }, [])

  const fetchScheduled = async () => {
    try {
      const data = await appointmentService.getAllAppointments()
      // Filter for only 'Scheduled' status for check-in
      setAppointments((data.data || []).filter((a: any) => a.status === 'Scheduled'))
    } catch (err) {
      console.error('Error fetching scheduled appointments:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleCheckIn = async (id: string) => {
    try {
      await appointmentService.updateStatus(id, 'Checked In')
      fetchScheduled()
      alert('Patient checked in successfully!')
    } catch (err) {
      console.error('Error during check-in:', err)
    }
  }

  return (
    <div className="content pb-0">
      <div className="d-md-flex d-block align-items-center justify-content-between page-breadcrumb mb-4">
        <div className="my-auto mb-2">
          <h2 className="mb-1 fw-bold">Patient Check-In</h2>
          <nav><ol className="breadcrumb mb-0">
            <li className="breadcrumb-item"><Link to="/receptionist/dashboard"><i className="ti ti-smart-home"></i></Link></li>
            <li className="breadcrumb-item active">Check-In</li>
          </ol></nav>
        </div>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="card-header bg-white border-bottom">
          <h5 className="card-title mb-0">Pending Check-Ins Today</h5>
        </div>
        <div className="card-body p-0">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="thead-light">
                <tr>
                  <th>Token</th>
                  <th>Patient Name</th>
                  <th>Doctor</th>
                  <th>Scheduled Time</th>
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={5} className="text-center py-5">Loading...</td></tr>
                ) : appointments.length === 0 ? (
                  <tr><td colSpan={5} className="text-center py-5">No pending check-ins for today</td></tr>
                ) : appointments.map((a) => (
                  <tr key={a.id}>
                    <td><span className="badge bg-soft-primary text-primary">{a.token}</span></td>
                    <td className="fw-bold">{a.patient}</td>
                    <td>{a.doctor}</td>
                    <td>{a.time}</td>
                    <td className="text-end">
                      <button className="btn btn-primary btn-sm px-3" onClick={() => handleCheckIn(a.id)}>
                        <i className="ti ti-login me-1"></i>Check-In
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
