import { Link } from "react-router-dom";
import { useAuthStore } from "../../store";
import { useEffect, useState } from "react";
import axios from '@/utils/axiosInstance'

const SBadge = ({ s }: { s: string }) => {
  const m: Record<string, string> = {
    Pending: "bg-soft-warning text-warning",
    Active: "bg-soft-primary text-primary",
    Completed: "bg-soft-success text-success",
    Cancelled: "bg-soft-danger text-danger",
  };
  return <span className={`badge ${m[s] || "bg-secondary"}`}>{s}</span>;
};

export default function LabDashboard() {
  const { user } = useAuthStore();

  const [pendingTests, setPendingTests] = useState<any[]>([]);
  const [stats, setStats] = useState({
    today: 0,
    pending: 0,
    processing: 0,
    completed: 0,
  });

  const [testCategories, setTestCategories] = useState<any[]>([]);
  const [monthlyTotal, setMonthlyTotal] = useState(0);


  useEffect(() => {
    fetchDashboard();

    const interval = setInterval(() => {
      fetchDashboard();
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  const fetchDashboard = async () => {
    try {

      const res = await axios.get(`/labtest/dashboarddata`);

      setStats({
        today: Number(res.data.stats.today),
        pending: Number(res.data.stats.pending),
        processing: Number(res.data.stats.active),
        completed: Number(res.data.stats.completed)
      });

      setPendingTests(res.data.tests);
      setTestCategories(res.data.categories);
      setMonthlyTotal(Number(res.data.stats.monthly || 0));

    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="content pb-0">

      {/* HEADER */}
      <div className="d-md-flex align-items-center justify-content-between page-breadcrumb mb-4">
        <div>
          <h2 className="fw-bold mb-1">Laboratory Dashboard</h2>
          <nav>
            <ol className="breadcrumb mb-0">
              <li className="breadcrumb-item">
                <Link to="/lab/dashboard">
                  <i className="ti ti-smart-home"></i>
                </Link>
              </li>
              <li className="breadcrumb-item active">Dashboard</li>
            </ol>
          </nav>
        </div>

        <div className="d-flex gap-2 mt-2 mt-md-0">
          <Link to="/lab/tests" className="btn btn-white">
            <i className="ti ti-list me-1"></i>All Tests
          </Link>

          <Link
            to="/lab/results/new"
            className="btn btn-teal text-white"
            style={{ background: "#14b8a6" }}
          >
            <i className="ti ti-circle-plus me-1"></i>Add Result
          </Link>
        </div>
      </div>

      {/* USER CARD */}
      <div
        className="card border-0 mb-4"
        style={{ background: "linear-gradient(135deg,#14b8a6,#0d9488)" }}
      >
        <div className="card-body p-4">
          <div className="d-flex align-items-center gap-3">
            <div
              className="avatar-lg bg-white rounded-circle d-flex align-items-center justify-content-center"
              style={{ opacity: 0.9 }}
            >
              <i className="ti ti-microscope fs-28" style={{ color: "#14b8a6" }}></i>
            </div>

            <div className="text-white">
              <h4 className="fw-bold text-white mb-1">{user?.name}</h4>
              <p className="mb-0 opacity-75">
                {user?.designation} • Section: {user?.labSection}
              </p>
            </div>

            <div className="ms-auto text-end d-none d-md-block text-white">
              <h5 className="fw-bold text-white mb-0">
                {monthlyTotal} Tests
                <span className="fs-14 fw-normal opacity-75"> this month</span>
              </h5>
            </div>
          </div>
        </div>
      </div>

      {/* STATS */}
      <div className="row">
        {[
          { label: "Today's Tests", value: stats.today, icon: "ti-flask", bg: "bg-soft-primary", text: "text-primary" },
          { label: "Pending", value: stats.pending, icon: "ti-clock", bg: "bg-soft-warning", text: "text-warning" },
          { label: "Processing", value: stats.processing, icon: "ti-refresh", bg: "bg-soft-info", text: "text-info" },
          { label: "Completed Today", value: stats.completed, icon: "ti-circle-check", bg: "bg-soft-success", text: "text-success" },
        ].map((s, i) => (
          <div key={i} className="col-xl-3 col-sm-6">
            <div className="card">
              <div className="card-body">
                <div className="d-flex align-items-center justify-content-between">
                  <div>
                    <p className="text-muted fw-medium fs-14 mb-1">{s.label}</p>
                    <h2 className="fw-bold">{s.value}</h2>
                  </div>
                  <div className={`avatar-md ${s.bg} rounded-circle d-flex align-items-center justify-content-center`}>
                    <i className={`ti ${s.icon} fs-24 ${s.text}`}></i>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* TEST TABLE */}
      <div className="row">
        <div className="col-xl-8 d-flex">
          <div className="card flex-fill">
            <div className="card-header d-flex justify-content-between align-items-center">
              <h5 className="card-title mb-0">Pending & Active Tests</h5>
              <Link to="/lab/tests" className="btn btn-sm btn-white">
                View All
              </Link>
            </div>

            <div className="card-body p-0">
              <div className="table-responsive">
                <table className="table table-hover mb-0">
                  <thead className="thead-light">
                    <tr>
                      <th>Lab ID</th>
                      <th>Patient</th>
                      <th>Test</th>
                      <th>Doctor</th>
                      <th>Priority</th>
                      <th>Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {pendingTests.map((t: any, i: number) => (
                      <tr key={i}>
                        <td>
                          <Link className="fw-medium text-primary" to={'/lab/tests/'+t.testid}>{t.testid}</Link>
                        </td>
                        <td>{t.patientname}</td>
                        <td className="fw-medium">{t.testname}</td>
                        <td>{t.referredby}</td>
                        <td>
                          <span
                            className={`badge ${
                              t.priority === "Urgent"
                                ? "bg-soft-danger text-danger"
                                : "bg-soft-secondary text-secondary"
                            }`}
                          >
                            {t.priority}
                          </span>
                        </td>
                        <td>
                          <SBadge s={t.teststatus} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* CATEGORY PANEL */}
        <div className="col-xl-4 d-flex">
          <div className="card flex-fill">
            <div className="card-header">
              <h5 className="card-title mb-0">Tests by Category</h5>
            </div>

            <div className="card-body">
              {testCategories.map((c: any, i: number) => (
                <div key={i} className="mb-3">
                  <div className="d-flex justify-content-between mb-1">
                    <span className="fs-13 fw-medium">{c.testcategory}</span>
                    <span className="fs-13 text-muted">
                      {c.count} tests
                    </span>
                  </div>

                  <div className="progress" style={{ height: 8 }}>
                    <div
                      className="progress-bar bg-primary"
                      style={{ width: `${100*Number(c.count)/testCategories.reduce((n,item)=>n+Number(item.count),0)}%` }}
                    ></div>
                  </div>
                </div>
              ))}

              <div className="mt-3 p-3 bg-light rounded text-center">
                <h4 className="fw-bold text-primary mb-0">{monthlyTotal}</h4>
                <p className="text-muted fs-13 mb-0">Total tests this month</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="footer text-center bg-white p-3 border-top">
        <p className="text-dark mb-0">
          <Link to="/lab/reports">View laboratory reports</Link>
        </p>
      </div>
    </div>
  );
}