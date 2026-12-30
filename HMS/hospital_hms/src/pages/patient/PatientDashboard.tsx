import { Link } from 'react-router-dom'
import { useAuthStore } from '../../store'

const upcomingAppts = [
  { doctor: 'Dr. William Stephin', dept: 'Cardiology', date: '20 Mar 2025', time: '10:00 AM', status: 'Confirmed', type: 'Follow-up' },
  { doctor: 'Dr. Miriam Estela', dept: 'Neurology', date: '25 Mar 2025', time: '02:30 PM', status: 'Confirmed', type: 'Consultation' },
  { doctor: 'Dr. Galaviz Kylie', dept: 'Orthopedics', date: '02 Apr 2025', time: '11:00 AM', status: 'Waiting', type: 'Routine' },
]
const prescriptions = [
  { name: 'Amlodipine 5mg', freq: 'Once daily', remaining: 14, status: 'Active' },
  { name: 'Metformin 500mg', freq: 'Twice daily', remaining: 7, status: 'Active' },
  { name: 'Vitamin D3', freq: 'Once daily', remaining: 30, status: 'Active' },
]
const invoices = [
  { id: 'INV-001', amount: '$120.00', date: '10 Mar 2025', status: 'Paid' },
  { id: 'INV-002', amount: '$85.00', date: '05 Mar 2025', status: 'Pending' },
]

export default function PatientDashboard() {
  const { user } = useAuthStore()
  return (
    <div className="content pb-0">
      <div className="d-md-flex d-block align-items-center justify-content-between page-breadcrumb mb-4">
        <div className="my-auto mb-2">
          <h2 className="mb-1 fw-bold">My Health Dashboard</h2>
          <nav><ol className="breadcrumb mb-0">
            <li className="breadcrumb-item"><Link to="/patient/dashboard"><i className="ti ti-smart-home"></i></Link></li>
            <li className="breadcrumb-item active">Dashboard</li>
          </ol></nav>
        </div>
        <Link to="/patient/appointments/new" className="btn btn-info text-white">
          <i className="ti ti-calendar-plus me-2"></i>Book Appointment
        </Link>
      </div>

      {/* Patient profile card */}
      <div className="card mb-4 border-0" style={{ background: 'linear-gradient(135deg,#3b82f6 0%,#1d4ed8 100%)' }}>
        <div className="card-body p-4">
          <div className="row align-items-center">
            <div className="col-auto">
              <img src={user?.avatar || '/assets/img/users/user-01.jpg'} className="rounded-circle border border-3 border-white" width="72" height="72" alt="" />
            </div>
            <div className="col text-white">
              <h4 className="mb-1 fw-bold text-white">{user?.name}</h4>
              <p className="mb-0 opacity-75 fs-14">
                <i className="ti ti-calendar me-1"></i>DOB: {user?.dateOfBirth}
                <span className="mx-2">|</span>
                <i className="ti ti-droplet me-1"></i>Blood: {user?.bloodGroup}
                <span className="mx-2">|</span>
                <i className="ti ti-gender-androgyne me-1"></i>{user?.gender}
              </p>
            </div>
            <div className="col-auto text-white text-end d-none d-md-block">
              <p className="mb-1 opacity-75 fs-13">Patient ID</p>
              <h5 className="mb-0 fw-bold text-white">{user?.id}</h5>
            </div>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="row">
        {[
          { label: 'Upcoming Appointments', value: '3', icon: 'ti-calendar-check', bg: 'bg-soft-primary', text: 'text-primary', path: '/patient/appointments' },
          { label: 'Total Visits', value: '24', icon: 'ti-hospital', bg: 'bg-soft-success', text: 'text-success', path: '/patient/appointments' },
          { label: 'Active Prescriptions', value: '3', icon: 'ti-pill', bg: 'bg-soft-warning', text: 'text-warning', path: '/patient/prescriptions' },
          { label: 'Pending Invoices', value: '1', icon: 'ti-file-invoice', bg: 'bg-soft-danger', text: 'text-danger', path: '/patient/invoices' },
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
        {/* Upcoming appointments */}
        <div className="col-xl-7 d-flex">
          <div className="card flex-fill">
            <div className="card-header d-flex justify-content-between align-items-center">
              <h5 className="card-title mb-0">Upcoming Appointments</h5>
              <Link to="/patient/appointments" className="btn btn-sm btn-white">View All</Link>
            </div>
            <div className="card-body p-0">
              <div className="table-responsive">
                <table className="table table-hover mb-0">
                  <thead className="thead-light"><tr><th>Doctor</th><th>Department</th><th>Date & Time</th><th>Type</th><th>Status</th></tr></thead>
                  <tbody>
                    {upcomingAppts.map((a, i) => (
                      <tr key={i}>
                        <td className="fw-medium">{a.doctor}</td><td>{a.dept}</td>
                        <td><span className="fw-medium">{a.date}</span><br/><small className="text-muted">{a.time}</small></td>
                        <td>{a.type}</td>
                        <td><span className={`badge ${a.status==='Confirmed'?'bg-soft-success text-success':'bg-soft-warning text-warning'}`}>{a.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* Active prescriptions */}
        <div className="col-xl-5 d-flex">
          <div className="card flex-fill">
            <div className="card-header d-flex justify-content-between align-items-center">
              <h5 className="card-title mb-0">Active Prescriptions</h5>
              <Link to="/patient/prescriptions" className="btn btn-sm btn-white">View All</Link>
            </div>
            <div className="card-body p-0">
              <ul className="list-group list-group-flush">
                {prescriptions.map((p, i) => (
                  <li key={i} className="list-group-item">
                    <div className="d-flex align-items-center">
                      <div className="avatar-sm bg-soft-warning rounded-circle me-3 d-flex align-items-center justify-content-center flex-shrink-0">
                        <i className="ti ti-pill text-warning"></i>
                      </div>
                      <div className="flex-grow-1">
                        <h6 className="mb-0 fs-14">{p.name}</h6>
                        <p className="text-muted mb-0 fs-12">{p.freq}</p>
                      </div>
                      <div className="text-end">
                        <span className="badge bg-soft-success text-success">{p.status}</span>
                        <p className="text-muted mb-0 fs-11 mt-1">{p.remaining} days left</p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Invoices */}
      <div className="row">
        <div className="col-12">
          <div className="card">
            <div className="card-header d-flex justify-content-between align-items-center">
              <h5 className="card-title mb-0">Recent Invoices</h5>
              <Link to="/patient/invoices" className="btn btn-sm btn-white">View All</Link>
            </div>
            <div className="card-body p-0">
              <div className="table-responsive">
                <table className="table mb-0">
                  <thead className="thead-light"><tr><th>Invoice ID</th><th>Amount</th><th>Date</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>
                    {invoices.map((inv, i) => (
                      <tr key={i}>
                        <td className="fw-medium text-primary">{inv.id}</td>
                        <td>{inv.amount}</td><td>{inv.date}</td>
                        <td><span className={`badge ${inv.status==='Paid'?'bg-soft-success text-success':'bg-soft-warning text-warning'}`}>{inv.status}</span></td>
                        <td><button className="btn btn-sm btn-soft-primary"><i className="ti ti-download me-1"></i>Download</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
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
