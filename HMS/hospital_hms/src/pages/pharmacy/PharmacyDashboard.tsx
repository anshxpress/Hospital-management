import { Link } from 'react-router-dom'
import { useAuthStore } from '../../store'

const pendingRx = [
  { id: 'RX-001', patient: 'Andrea Lalema', doctor: 'Dr. William', medicines: 3, date: '14 Mar 2025', status: 'Pending' },
  { id: 'RX-002', patient: 'Smith Bruklin', doctor: 'Dr. Miriam', medicines: 2, date: '14 Mar 2025', status: 'Processing' },
  { id: 'RX-003', patient: 'Robert Hansen', doctor: 'Dr. Galaviz', medicines: 4, date: '14 Mar 2025', status: 'Pending' },
  { id: 'RX-004', patient: 'Cristina Groves', doctor: 'Dr. Cristabel', medicines: 1, date: '13 Mar 2025', status: 'Ready' },
]
const lowStock = [
  { name: 'Amlodipine 5mg', category: 'Antihypertensive', stock: 12, minStock: 50, expiry: '2025-08-01' },
  { name: 'Metformin 500mg', category: 'Antidiabetic', stock: 8, minStock: 100, expiry: '2025-11-15' },
  { name: 'Paracetamol 500mg', category: 'Analgesic', stock: 0, minStock: 200, expiry: '2026-01-20' },
  { name: 'Omeprazole 20mg', category: 'PPI', stock: 22, minStock: 80, expiry: '2025-09-10' },
]

export default function PharmacyDashboard() {
  const { user } = useAuthStore()
  return (
    <div className="content pb-0">
      <div className="d-md-flex d-block align-items-center justify-content-between page-breadcrumb mb-4">
        <div className="my-auto mb-2">
          <h2 className="mb-1 fw-bold">Pharmacy Dashboard</h2>
          <nav><ol className="breadcrumb mb-0">
            <li className="breadcrumb-item"><i className="ti ti-smart-home"></i></li>
            <li className="breadcrumb-item active">Dashboard</li>
          </ol></nav>
        </div>
        <div className="d-flex gap-2">
          <Link to="/pharmacy/stock" className="btn btn-white"><i className="ti ti-package me-1"></i>Manage Stock</Link>
          <Link to="/pharmacy/prescriptions" className="btn btn-danger text-white"><i className="ti ti-pill me-1"></i>Prescriptions</Link>
        </div>
      </div>

      <div className="alert border-0 mb-4 d-flex align-items-center" style={{background:'linear-gradient(135deg,#ef4444,#dc2626)',color:'white'}}>
        <i className="ti ti-alert-triangle fs-22 me-3"></i>
        <div>
          <strong>Stock Alert!</strong>
          <span className="ms-2 opacity-75 fs-14">3 medicines are running low or out of stock. Immediate restocking required.</span>
        </div>
        <Link to="/pharmacy/alerts" className="ms-auto btn btn-sm btn-white text-danger fw-semibold">View Alerts</Link>
      </div>

      <div className="row">
        {[
          { label:'Total Medicines', value:'842', icon:'ti-medicine-syrup', bg:'bg-soft-primary', text:'text-primary' },
          { label:'Low Stock', value:'8', icon:'ti-alert-triangle', bg:'bg-soft-warning', text:'text-warning' },
          { label:'Out of Stock', value:'3', icon:'ti-package-off', bg:'bg-soft-danger', text:'text-danger' },
          { label:'Pending Prescriptions', value:'12', icon:'ti-pill', bg:'bg-soft-info', text:'text-info' },
        ].map((s,i)=>(
          <div key={i} className="col-xl-3 col-sm-6">
            <div className="card"><div className="card-body">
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
        <div className="col-xl-7 d-flex">
          <div className="card flex-fill">
            <div className="card-header d-flex justify-content-between align-items-center">
              <h5 className="card-title mb-0">Pending Prescriptions</h5>
              <Link to="/pharmacy/prescriptions" className="btn btn-sm btn-white">View All</Link>
            </div>
            <div className="card-body p-0">
              <div className="table-responsive">
                <table className="table table-hover mb-0">
                  <thead className="thead-light"><tr><th>Rx ID</th><th>Patient</th><th>Doctor</th><th>Medicines</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>{pendingRx.map((rx,i)=>{
                    const cls=rx.status==='Pending'?'bg-soft-warning text-warning':rx.status==='Processing'?'bg-soft-primary text-primary':'bg-soft-success text-success'
                    return <tr key={i}>
                      <td className="fw-medium text-primary">{rx.id}</td>
                      <td>{rx.patient}</td><td>{rx.doctor}</td>
                      <td><span className="badge bg-soft-info text-info">{rx.medicines} items</span></td>
                      <td><span className={`badge ${cls}`}>{rx.status}</span></td>
                      <td><div className="d-flex gap-1">
                        <button className="btn btn-sm btn-soft-success"><i className="ti ti-check"></i></button>
                        <button className="btn btn-sm btn-soft-primary"><i className="ti ti-eye"></i></button>
                      </div></td>
                    </tr>
                  })}</tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
        <div className="col-xl-5 d-flex">
          <div className="card flex-fill">
            <div className="card-header d-flex justify-content-between align-items-center">
              <h5 className="card-title mb-0">Low / Out of Stock</h5>
              <Link to="/pharmacy/stock" className="btn btn-sm btn-white">Manage</Link>
            </div>
            <div className="card-body p-0">
              <ul className="list-group list-group-flush">
                {lowStock.map((m,i)=>{
                  const isOut=m.stock===0
                  return <li key={i} className="list-group-item">
                    <div className="d-flex align-items-center">
                      <div className={`avatar-sm rounded-circle me-3 d-flex align-items-center justify-content-center flex-shrink-0 ${isOut?'bg-soft-danger':'bg-soft-warning'}`}>
                        <i className={`ti ti-pill ${isOut?'text-danger':'text-warning'}`}></i>
                      </div>
                      <div className="flex-grow-1">
                        <h6 className="mb-0 fs-14">{m.name}</h6>
                        <p className="text-muted mb-0 fs-12">{m.category}</p>
                      </div>
                      <div className="text-end">
                        <span className={`badge ${isOut?'bg-soft-danger text-danger':'bg-soft-warning text-warning'}`}>{isOut?'Out of Stock':'Low Stock'}</span>
                        <p className="text-muted mb-0 fs-11 mt-1">Stock: {m.stock} / Min: {m.minStock}</p>
                      </div>
                    </div>
                  </li>
                })}
              </ul>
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
