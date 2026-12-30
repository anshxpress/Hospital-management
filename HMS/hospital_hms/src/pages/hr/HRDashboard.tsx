import { Link } from 'react-router-dom'
import { useAuthStore } from '../../store'

const staffList = [
  { name:'Dr. William Stephin', dept:'Cardiology',  role:'Doctor',       join:'Jan 2020', status:'Active',   leave:14 },
  { name:'Sarah Mitchell',      dept:'Front Desk',  role:'Receptionist', join:'Mar 2022', status:'Active',   leave:7  },
  { name:'Robert Chen',         dept:'Pharmacy',    role:'Pharmacist',   join:'Jun 2021', status:'On Leave', leave:0  },
  { name:'Diana Foster',        dept:'Finance',     role:'Accountant',   join:'Sep 2019', status:'Active',   leave:18 },
  { name:'Kevin Marsh',         dept:'Laboratory',  role:'Lab Tech',     join:'Nov 2023', status:'Active',   leave:10 },
]
const leaveRequests = [
  { name:'Robert Chen',   type:'Annual Leave',  from:'14 Mar', to:'18 Mar', days:5, status:'Approved' },
  { name:'Dr. Miriam',    type:'Sick Leave',    from:'16 Mar', to:'16 Mar', days:1, status:'Pending'  },
  { name:'Karen Hopkins', type:'Emergency',     from:'15 Mar', to:'15 Mar', days:1, status:'Pending'  },
]
const deptStats = [
  { name:'Medical Staff', count:42, pct:35, cls:'bg-primary'  },
  { name:'Nursing',       count:28, pct:23, cls:'bg-success'  },
  { name:'Admin & Front', count:18, pct:15, cls:'bg-warning'  },
  { name:'Lab & Pharm',   count:16, pct:13, cls:'bg-info'     },
  { name:'Support',       count:17, pct:14, cls:'bg-danger'   },
]
const SBadge = ({ s }: { s:string }) => {
  const m:Record<string,string> = { Active:'bg-soft-success text-success','On Leave':'bg-soft-warning text-warning', Inactive:'bg-soft-danger text-danger', Approved:'bg-soft-success text-success', Pending:'bg-soft-warning text-warning', Rejected:'bg-soft-danger text-danger' }
  return <span className={`badge ${m[s]||'bg-secondary'}`}>{s}</span>
}
export default function HRDashboard() {
  const { user } = useAuthStore()
  return (
    <div className="content pb-0">
      <div className="d-md-flex align-items-center justify-content-between page-breadcrumb mb-4">
        <div>
          <h2 className="fw-bold mb-1">HR & Staff Dashboard</h2>
          <nav><ol className="breadcrumb mb-0">
            <li className="breadcrumb-item"><Link to="/hr/dashboard"><i className="ti ti-smart-home"></i></Link></li>
            <li className="breadcrumb-item active">Dashboard</li>
          </ol></nav>
        </div>
        <div className="d-flex gap-2 mt-2 mt-md-0">
          <Link to="/hr/leaves" className="btn btn-white"><i className="ti ti-calendar-off me-1"></i>Leave Requests</Link>
          <Link to="/hr/staff/new" className="btn btn-primary" style={{background:'#6366f1', borderColor:'#6366f1'}}><i className="ti ti-user-plus me-1"></i>Add Staff</Link>
        </div>
      </div>

      <div className="card border-0 mb-4" style={{background:'linear-gradient(135deg,#8b5cf6,#6d28d9)'}}>
        <div className="card-body p-4">
          <div className="d-flex align-items-center gap-3">
            <div className="avatar-lg bg-white rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{opacity:.9}}>
              <i className="ti ti-users fs-28" style={{color:'#8b5cf6'}}></i>
            </div>
            <div className="text-white">
              <h4 className="fw-bold text-white mb-1">{user?.name}</h4>
              <p className="mb-0 opacity-75">{user?.designation} &bull; Human Resources</p>
            </div>
            <div className="ms-auto text-end d-none d-md-block text-white">
              <h5 className="fw-bold text-white mb-0">121 Active Staff <span className="fs-14 fw-normal opacity-75">on duty today</span></h5>
              <p className="mb-0 opacity-75 fs-13">3 pending leave requests</p>
            </div>
          </div>
        </div>
      </div>

      <div className="row">
        {[
          { label:'Total Staff',         value:'121', icon:'ti-users',          bg:'bg-soft-primary', text:'text-primary' },
          { label:'On Leave Today',      value:'8',   icon:'ti-calendar-off',   bg:'bg-soft-warning', text:'text-warning' },
          { label:'New Hires (MTD)',      value:'4',   icon:'ti-user-plus',      bg:'bg-soft-success', text:'text-success' },
          { label:'Pending Requests',    value:'3',   icon:'ti-bell',           bg:'bg-soft-danger',  text:'text-danger'  },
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
              <h5 className="card-title mb-0">Staff Directory</h5>
              <Link to="/hr/staff" className="btn btn-sm btn-white">View All</Link>
            </div>
            <div className="card-body p-0">
              <div className="table-responsive">
                <table className="table table-hover mb-0">
                  <thead className="thead-light"><tr><th>Name</th><th>Department</th><th>Role</th><th>Since</th><th>Leaves Left</th><th>Status</th></tr></thead>
                  <tbody>{staffList.map((s,i)=>(
                    <tr key={i}>
                      <td className="fw-medium">{s.name}</td>
                      <td>{s.dept}</td><td>{s.role}</td><td>{s.join}</td>
                      <td><span className={`badge ${s.leave>10?'bg-soft-success text-success':s.leave>5?'bg-soft-warning text-warning':'bg-soft-danger text-danger'}`}>{s.leave} days</span></td>
                      <td><SBadge s={s.status} /></td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
        <div className="col-xl-5 d-flex flex-column gap-3">
          <div className="card mb-0">
            <div className="card-header d-flex justify-content-between align-items-center">
              <h5 className="card-title mb-0">Pending Leave Requests</h5>
              <Link to="/hr/leaves" className="btn btn-sm btn-white">View All</Link>
            </div>
            <div className="card-body p-0">
              <ul className="list-group list-group-flush">
                {leaveRequests.map((l,i)=>(
                  <li key={i} className="list-group-item">
                    <div className="d-flex align-items-center gap-2">
                      <div className="flex-grow-1">
                        <h6 className="mb-0 fs-14">{l.name}</h6>
                        <p className="text-muted mb-0 fs-12">{l.type} &bull; {l.from}–{l.to} ({l.days}d)</p>
                      </div>
                      <SBadge s={l.status} />
                      {l.status==='Pending'&&<div className="d-flex gap-1">
                        <button className="btn btn-xs btn-soft-success p-1"><i className="ti ti-check fs-13"></i></button>
                        <button className="btn btn-xs btn-soft-danger p-1"><i className="ti ti-x fs-13"></i></button>
                      </div>}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="card mb-0 flex-fill">
            <div className="card-header"><h5 className="card-title mb-0">Staff by Department</h5></div>
            <div className="card-body">
              {deptStats.map((d,i)=>(
                <div key={i} className="mb-3">
                  <div className="d-flex justify-content-between mb-1">
                    <span className="fs-13 fw-medium">{d.name}</span>
                    <span className="fs-12 text-muted">{d.count} ({d.pct}%)</span>
                  </div>
                  <div className="progress" style={{height:7}}>
                    <div className={`progress-bar ${d.cls}`} style={{width:`${d.pct*3}%`}}></div>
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
