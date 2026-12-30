import { Link } from 'react-router-dom'
import { useAuthStore } from '../../store'

const recentInvoices = [
  { id:'INV-1041', patient:'Andrea Lalema',   amount:320.00, date:'14 Mar', due:'20 Mar', status:'Paid'    },
  { id:'INV-1042', patient:'Smith Bruklin',   amount:185.50, date:'14 Mar', due:'21 Mar', status:'Pending' },
  { id:'INV-1043', patient:'Robert Hansen',   amount:540.00, date:'13 Mar', due:'19 Mar', status:'Overdue' },
  { id:'INV-1044', patient:'Cristina Groves', amount:95.00,  date:'13 Mar', due:'22 Mar', status:'Paid'    },
  { id:'INV-1045', patient:'Mark Lewis',      amount:210.75, date:'12 Mar', due:'18 Mar', status:'Pending' },
]
const expenses = [
  { category:'Medical Supplies', amount:12400, budget:15000, pct:83, cls:'bg-warning' },
  { category:'Staff Salaries',   amount:48000, budget:50000, pct:96, cls:'bg-danger'  },
  { category:'Equipment Maint.', amount:3200,  budget:8000,  pct:40, cls:'bg-success' },
  { category:'Utilities',        amount:2100,  budget:3000,  pct:70, cls:'bg-primary' },
]
const bars = [
  { month:'Oct', val:62 },{ month:'Nov', val:71 },{ month:'Dec', val:58 },
  { month:'Jan', val:79 },{ month:'Feb', val:85 },{ month:'Mar', val:84 },
]
const SBadge = ({ s }: { s:string }) => {
  const m:Record<string,string> = { Paid:'bg-soft-success text-success', Pending:'bg-soft-warning text-warning', Overdue:'bg-soft-danger text-danger' }
  return <span className={`badge ${m[s]||'bg-secondary'}`}>{s}</span>
}
export default function AccountantDashboard() {
  const { user } = useAuthStore()
  return (
    <div className="content pb-0">
      <div className="d-md-flex align-items-center justify-content-between page-breadcrumb mb-4">
        <div>
          <h2 className="fw-bold mb-1">Accounts Dashboard</h2>
          <nav><ol className="breadcrumb mb-0">
            <li className="breadcrumb-item"><Link to="/accountant/dashboard"><i className="ti ti-smart-home"></i></Link></li>
            <li className="breadcrumb-item active">Dashboard</li>
          </ol></nav>
        </div>
        <div className="d-flex gap-2 mt-2 mt-md-0">
          <Link to="/accountant/reports" className="btn btn-white"><i className="ti ti-report me-1"></i>Reports</Link>
          <Link to="/accountant/invoices/new" className="btn btn-primary"><i className="ti ti-circle-plus me-1"></i>New Invoice</Link>
        </div>
      </div>

      <div className="card border-0 mb-4" style={{background:'linear-gradient(135deg,#6366f1,#4338ca)'}}>
        <div className="card-body p-4">
          <div className="d-flex align-items-center gap-3">
            <div className="avatar-lg bg-white rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{opacity:.9}}>
              <i className="ti ti-calculator fs-28 text-indigo"></i>
            </div>
            <div className="text-white">
              <h4 className="fw-bold text-white mb-1">{user?.name}</h4>
              <p className="mb-0 opacity-75">{user?.designation} &bull; Finance Department</p>
            </div>
            <div className="ms-auto text-end d-none d-md-block text-white">
              <h5 className="fw-bold text-white mb-0">Rs. 84,290 <span className="fs-14 fw-normal opacity-75">collected MTD</span></h5>
              <p className="mb-0 opacity-75 fs-13">5 invoices overdue — action needed</p>
            </div>
          </div>
        </div>
      </div>

      <div className="row">
        {[
          { label:'Total Revenue (MTD)',  value:'Rs. 84,290', icon:'ti-trending-up',   bg:'bg-soft-success', text:'text-success' },
          { label:'Total Expenses (MTD)', value:'Rs. 65,700', icon:'ti-trending-down', bg:'bg-soft-danger',  text:'text-danger'  },
          { label:'Pending Invoices',     value:'18',      icon:'ti-file-invoice',  bg:'bg-soft-warning', text:'text-warning' },
          { label:'Net Profit (MTD)',     value:'Rs. 18,590', icon:'ti-coin',          bg:'bg-soft-primary', text:'text-primary' },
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
              <h5 className="card-title mb-0">Monthly Revenue (Last 6 Months)</h5>
              <span className="badge bg-soft-success text-success">+12.5%</span>
            </div>
            <div className="card-body">
              <div className="d-flex align-items-end gap-2 justify-content-between" style={{height:150}}>
                {bars.map((b,i)=>(
                  <div key={i} className="d-flex flex-column align-items-center flex-fill">
                    <span className="fs-11 text-muted mb-1">Rs. {b.val}k</span>
                    <div className="w-100 rounded-top" style={{height:`${(b.val/90)*120}px`, background:i===bars.length-1?'#6366f1':'#e0e7ff', minHeight:8}}></div>
                    <span className="fs-11 text-muted mt-1">{b.month}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="col-xl-5 d-flex">
          <div className="card flex-fill">
            <div className="card-header"><h5 className="card-title mb-0">Expense vs Budget</h5></div>
            <div className="card-body">
              {expenses.map((e,i)=>(
                <div key={i} className="mb-3">
                  <div className="d-flex justify-content-between mb-1">
                    <span className="fs-13 fw-medium">{e.category}</span>
                    <span className="fs-12 text-muted">Rs. {e.amount.toLocaleString()} / Rs. {e.budget.toLocaleString()}</span>
                  </div>
                  <div className="progress" style={{height:8}}>
                    <div className={`progress-bar ${e.cls}`} style={{width:`${e.pct}%`}}></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header d-flex justify-content-between align-items-center">
          <h5 className="card-title mb-0">Recent Invoices</h5>
          <Link to="/accountant/invoices" className="btn btn-sm btn-white">View All</Link>
        </div>
        <div className="card-body p-0">
          <div className="table-responsive">
            <table className="table table-hover mb-0">
              <thead className="thead-light"><tr><th>Invoice</th><th>Patient</th><th>Amount</th><th>Date</th><th>Due</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>{recentInvoices.map((inv,i)=>(
                <tr key={i}>
                  <td><span className="fw-medium text-primary">{inv.id}</span></td>
                  <td>{inv.patient}</td>
                  <td className="fw-semibold">Rs. {inv.amount.toFixed(2)}</td>
                  <td>{inv.date}</td><td>{inv.due}</td>
                  <td><SBadge s={inv.status} /></td>
                  <td><div className="d-flex gap-1">
                    <button className="btn btn-sm btn-soft-primary"><i className="ti ti-eye"></i></button>
                    <button className="btn btn-sm btn-soft-success"><i className="ti ti-download"></i></button>
                  </div></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </div>
      </div>
      <div className="footer text-center bg-white p-3 border-top">
        <p className="text-dark mb-0">2025 &copy; <a href="#" className="link-primary">Hashedbit Innovations</a></p>
      </div>
    </div>
  )
}
