import { Link } from 'react-router-dom'
import { useAuthStore } from '../../store'

const claims = [
  { id:'CLM-001', patient:'Andrea Lalema',   provider:'Blue Shield',   policy:'BS-1234-A', amount:2400, submitted:'13 Mar', status:'Pending'      },
  { id:'CLM-002', patient:'Smith Bruklin',   provider:'AetnaHealth',   policy:'AH-5678-B', amount:850,  submitted:'12 Mar', status:'Approved'     },
  { id:'CLM-003', patient:'Robert Hansen',   provider:'Cigna Corp',    policy:'CC-9012-C', amount:5200, submitted:'11 Mar', status:'Under Review' },
  { id:'CLM-004', patient:'Cristina Groves', provider:'UnitedHealth',  policy:'UH-3456-D', amount:320,  submitted:'10 Mar', status:'Approved'     },
  { id:'CLM-005', patient:'Mark Lewis',      provider:'Blue Shield',   policy:'BS-7890-E', amount:1750, submitted:'09 Mar', status:'Rejected'     },
]
const providers = [
  { name:'Blue Shield',  claims:48, approved:38, amount:124000, pct:79, cls:'bg-primary' },
  { name:'AetnaHealth',  claims:32, approved:28, amount:86500,  pct:88, cls:'bg-success' },
  { name:'Cigna Corp',   claims:21, approved:15, amount:52000,  pct:71, cls:'bg-warning' },
  { name:'UnitedHealth', claims:19, approved:17, amount:41200,  pct:89, cls:'bg-info'    },
]
const SBadge = ({ s }: { s:string }) => {
  const m:Record<string,string> = { Approved:'bg-soft-success text-success', Pending:'bg-soft-warning text-warning', Rejected:'bg-soft-danger text-danger', 'Under Review':'bg-soft-info text-info' }
  return <span className={`badge ${m[s]||'bg-secondary'}`}>{s}</span>
}
export default function InsuranceDashboard() {
  const { user } = useAuthStore()
  return (
    <div className="content pb-0">
      <div className="d-md-flex align-items-center justify-content-between page-breadcrumb mb-4">
        <div>
          <h2 className="fw-bold mb-1">Insurance Dashboard</h2>
          <nav><ol className="breadcrumb mb-0">
            <li className="breadcrumb-item"><Link to="/insurance/dashboard"><i className="ti ti-smart-home"></i></Link></li>
            <li className="breadcrumb-item active">Dashboard</li>
          </ol></nav>
        </div>
        <div className="d-flex gap-2 mt-2 mt-md-0">
          <Link to="/insurance/reports" className="btn btn-white"><i className="ti ti-report me-1"></i>Reports</Link>
          <Link to="/insurance/claims/new" className="btn btn-primary" style={{background:'#f97316',borderColor:'#f97316'}}><i className="ti ti-circle-plus me-1"></i>New Claim</Link>
        </div>
      </div>

      <div className="card border-0 mb-4" style={{background:'linear-gradient(135deg,#f97316,#ea580c)'}}>
        <div className="card-body p-4">
          <div className="d-flex align-items-center gap-3">
            <div className="avatar-lg bg-white rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{opacity:.9}}>
              <i className="ti ti-shield-half fs-28" style={{color:'#f97316'}}></i>
            </div>
            <div className="text-white">
              <h4 className="fw-bold text-white mb-1">{user?.name}</h4>
              <p className="mb-0 opacity-75">{user?.designation} &bull; Code: {user?.insuranceCode}</p>
            </div>
            <div className="ms-auto text-end d-none d-md-block text-white">
              <h5 className="fw-bold text-white mb-0">120 Claims <span className="fs-14 fw-normal opacity-75">this month</span></h5>
              <p className="mb-0 opacity-75 fs-13">$303,700 total claim value</p>
            </div>
          </div>
        </div>
      </div>

      <div className="row">
        {[
          { label:'Total Claims (MTD)',    value:'120',      icon:'ti-file-check',   bg:'bg-soft-primary', text:'text-primary' },
          { label:'Approved',             value:'98',       icon:'ti-circle-check', bg:'bg-soft-success', text:'text-success' },
          { label:'Under Review / Pending', value:'15',     icon:'ti-clock',        bg:'bg-soft-warning', text:'text-warning' },
          { label:'Rejected',             value:'7',        icon:'ti-circle-x',     bg:'bg-soft-danger',  text:'text-danger'  },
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
        <div className="col-xl-8 d-flex">
          <div className="card flex-fill">
            <div className="card-header d-flex justify-content-between align-items-center">
              <h5 className="card-title mb-0">Recent Claims</h5>
              <Link to="/insurance/claims" className="btn btn-sm btn-white">View All</Link>
            </div>
            <div className="card-body p-0">
              <div className="table-responsive">
                <table className="table table-hover mb-0">
                  <thead className="thead-light"><tr><th>Claim ID</th><th>Patient</th><th>Provider</th><th>Policy</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>{claims.map((c,i)=>(
                    <tr key={i}>
                      <td><span className="fw-medium text-primary">{c.id}</span></td>
                      <td>{c.patient}</td>
                      <td>{c.provider}</td>
                      <td><span className="font-monospace fs-12">{c.policy}</span></td>
                      <td className="fw-semibold">${c.amount.toLocaleString()}</td>
                      <td><SBadge s={c.status} /></td>
                      <td><div className="d-flex gap-1">
                        <button className="btn btn-sm btn-soft-primary"><i className="ti ti-eye"></i></button>
                        {c.status==='Pending'&&<><button className="btn btn-sm btn-soft-success"><i className="ti ti-check"></i></button>
                        <button className="btn btn-sm btn-soft-danger"><i className="ti ti-x"></i></button></>}
                      </div></td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
        <div className="col-xl-4 d-flex">
          <div className="card flex-fill">
            <div className="card-header"><h5 className="card-title mb-0">Provider Performance</h5></div>
            <div className="card-body">
              {providers.map((p,i)=>(
                <div key={i} className="mb-3">
                  <div className="d-flex justify-content-between mb-1">
                    <span className="fs-13 fw-medium">{p.name}</span>
                    <span className="fs-12 text-muted">{p.approved}/{p.claims} approved</span>
                  </div>
                  <div className="progress" style={{height:8}}>
                    <div className={`progress-bar ${p.cls}`} style={{width:`${p.pct}%`}}></div>
                  </div>
                  <div className="d-flex justify-content-between mt-1">
                    <span className="fs-11 text-muted">{p.pct}% approval rate</span>
                    <span className="fs-11 text-muted">${(p.amount/1000).toFixed(0)}k value</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="footer text-center bg-white p-3 border-top">
        <p className="text-dark mb-0">2025 &copy; <a href="#" className="link-primary">Hashedbit Innovations</a></p>
      </div>
    </div>
  )
}
