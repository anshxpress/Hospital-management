import { Link } from 'react-router-dom'
import { useAuthStore } from '../../store'

const todayAppts = [
  { time: '09:00 AM', patient: 'Andrea Lalema', age: 35, type: 'Follow-up', status: 'Confirmed' },
  { time: '10:30 AM', patient: 'Smith Bruklin', age: 28, type: 'Consultation', status: 'Waiting' },
  { time: '11:00 AM', patient: 'Robert Hansen', age: 52, type: 'General', status: 'Confirmed' },
  { time: '02:00 PM', patient: 'Cristina Groves', age: 31, type: 'Follow-up', status: 'Confirmed' },
  { time: '03:30 PM', patient: 'Mark Lewis', age: 45, type: 'Emergency', status: 'Waiting' },
]
const recentPatients = [
  { name: 'Andrea Lalema', diag: 'Hypertension', date: '10 Mar 2025', status: 'Active' },
  { name: 'Smith Bruklin', diag: 'Diabetes Type 2', date: '08 Mar 2025', status: 'Active' },
  { name: 'Robert Hansen', diag: 'Arthritis', date: '05 Mar 2025', status: 'Recovering' },
]

export default function DoctorDashboard() {
  const { user } = useAuthStore()
  return (
    <div className="content pb-0">
      <div className="d-md-flex d-block align-items-center justify-content-between page-breadcrumb mb-4">
        <div className="my-auto mb-2">
          <h2 className="mb-1 fw-bold">Doctor Dashboard</h2>
          <nav><ol className="breadcrumb mb-0">
            <li className="breadcrumb-item"><Link to="/doctor/dashboard"><i className="ti ti-smart-home"></i></Link></li>
            <li className="breadcrumb-item active">Dashboard</li>
          </ol></nav>
        </div>
        <div className="d-flex gap-2">
          <Link to="/doctor/schedule" className="btn btn-white"><i className="ti ti-clock me-1"></i>My Schedule</Link>
          <Link to="/doctor/prescriptions" className="btn btn-success"><i className="ti ti-pill me-1"></i>New Prescription</Link>
        </div>
      </div>

      {/* Doctor profile banner */}
      <div className="card mb-4 border-0 bg-gradient-success" style={{ background: 'linear-gradient(135deg,#1abc9c 0%,#16a085 100%)' }}>
        <div className="card-body p-4">
          <div className="d-flex align-items-center">
            <img src={user?.avatar || '/assets/img/doctors/doctor-01.jpg'} className="rounded-circle me-3 border border-3 border-white" width="72" height="72" alt="" />
            <div className="text-white">
              <h4 className="mb-1 fw-bold text-white">{user?.name}</h4>
              <p className="mb-0 opacity-75">{user?.specialization} &bull; {user?.department} &bull; Lic: {user?.licenseNumber}</p>
            </div>
            <div className="ms-auto text-white text-end d-none d-md-block">
              <h5 className="mb-0 fw-bold text-white">5 Appointments Today</h5>
              <p className="mb-0 opacity-75 fs-14">Next: 09:00 AM — Andrea Lalema</p>
            </div>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="row">
        {[
          { label: "Today's Appointments", value: '12', icon: 'ti-calendar-check', bg: 'bg-soft-primary', text: 'text-primary', path: '/doctor/appointments' },
          { label: 'Total Patients', value: '148', icon: 'ti-user-heart', bg: 'bg-soft-success', text: 'text-success', path: '/doctor/patients' },
          { label: 'Pending Reports', value: '7', icon: 'ti-file-text', bg: 'bg-soft-warning', text: 'text-warning', path: '/doctor/records' },
          { label: 'Completed Today', value: '9', icon: 'ti-circle-check', bg: 'bg-soft-info', text: 'text-info', path: '/doctor/appointments' },
        ].map((s, i) => (
          <div key={i} className="col-xl-3 col-sm-6">
            <Link to={s.path} className="text-decoration-none">
              <div className="card">
                <div className="card-body">
                  <div className="d-flex align-items-center justify-content-between">
                    <div><p className="text-muted fw-medium fs-14 mb-1">{s.label}</p><h2 className="fw-bold text-dark">{s.value}</h2></div>
                    <div className={`avatar-md ${s.bg} rounded-circle d-flex align-items-center justify-content-center`}>
                      <i className={`ti ${s.icon} fs-24 ${s.text}`}></i>
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          </div>
        ))}
      </div>

      <div className="row">
        {/* Today's schedule */}
        <div className="col-xl-7 d-flex">
          <div className="card flex-fill">
            <div className="card-header d-flex justify-content-between align-items-center">
              <h5 className="card-title mb-0">Today's Appointments</h5>
              <Link to="/doctor/appointments" className="btn btn-sm btn-white">View All</Link>
            </div>
            <div className="card-body p-0">
              <div className="table-responsive">
                <table className="table table-hover mb-0">
                  <thead className="thead-light"><tr><th>Time</th><th>Patient</th><th>Age</th><th>Type</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>
                    {todayAppts.map((a, i) => (
                      <tr key={i}>
                        <td><span className="fw-medium">{a.time}</span></td>
                        <td>{a.patient}</td><td>{a.age}</td><td>{a.type}</td>
                        <td><span className={`badge ${a.status==='Confirmed'?'bg-soft-success text-success':'bg-soft-warning text-warning'}`}>{a.status}</span></td>
                        <td><button className="btn btn-sm btn-soft-primary"><i className="ti ti-eye"></i></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* Recent patients */}
        <div className="col-xl-5 d-flex">
          <div className="card flex-fill">
            <div className="card-header d-flex justify-content-between align-items-center">
              <h5 className="card-title mb-0">Recent Patients</h5>
              <Link to="/doctor/patients" className="btn btn-sm btn-white">View All</Link>
            </div>
            <div className="card-body p-0">
              <ul className="list-group list-group-flush">
                {recentPatients.map((p, i) => (
                  <li key={i} className="list-group-item">
                    <div className="d-flex align-items-center">
                      <div className="avatar avatar-sm bg-soft-primary rounded-circle me-3 d-flex align-items-center justify-content-center">
                        <i className="ti ti-user text-primary"></i>
                      </div>
                      <div className="flex-grow-1">
                        <h6 className="mb-0 fs-14">{p.name}</h6>
                        <p className="text-muted mb-0 fs-12">{p.diag}</p>
                      </div>
                      <div className="text-end">
                        <span className={`badge ${p.status==='Active'?'bg-soft-success text-success':'bg-soft-info text-info'}`}>{p.status}</span>
                        <p className="text-muted mb-0 fs-11 mt-1">{p.date}</p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="p-3 border-top">
                <div className="row text-center">
                  <div className="col-4 border-end">
                    <h5 className="mb-0 fw-bold text-primary">4.8</h5>
                    <p className="text-muted mb-0 fs-12">Avg Rating</p>
                  </div>
                  <div className="col-4 border-end">
                    <h5 className="mb-0 fw-bold text-success">148</h5>
                    <p className="text-muted mb-0 fs-12">Total Patients</p>
                  </div>
                  <div className="col-4">
                    <h5 className="mb-0 fw-bold text-warning">7</h5>
                    <p className="text-muted mb-0 fs-12">Years Exp.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="footer text-center bg-white p-3 border-top">
        <p className="text-dark mb-0">2025 &copy; <a href="#" className="link-primary">Hashedbit Innovations</a>. All Rights Reserved.</p>
      </div>
    </div>
  )
}
