import { useEffect, useState } from "react";
import axios from "axios";
import { useParams, Link } from "react-router-dom";

export default function PatientTestHistory() {

  const { patient_id } = useParams();
  const [tests, setTests] = useState<any[]>([]);

  const API = "http://localhost:4000";

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {

    try {

      const res = await axios.get(`${API}/labtest/patienthistory/${patient_id}`);

      setTests(res.data);

    } catch (err) {

      console.error(err);

    }

  };

  const formatDate = (date:any) => {

    if (!date) return "-";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });

  };

  const StatusBadge = ({ status }:any) => {

    const map:any = {
      0: { label: "Pending", class: "bg-soft-warning text-warning" },
      1: { label: "Active", class: "bg-soft-primary text-primary" },
      2: { label: "Completed", class: "bg-soft-success text-success" }
    };

    const s = map[status] || { label: "Unknown", class: "bg-secondary" };

    return <span className={`badge ${s.class}`}>{s.label}</span>;

  };

  return (

    <div className="content pb-0">

      <div className="page-breadcrumb mb-4">
        <h2 className="fw-bold">Patient Test History</h2>
      </div>

      <div className="card">

        <div className="card-body">

          <div className="table-responsive">

            <table className="table table-hover">

              <thead>
                <tr>
                  <th>Test ID</th>
                  <th>Test Name</th>
                  <th>Doctor</th>
                  <th>Test Date</th>
                  <th>Report Date</th>
                  <th>Status</th>
                  <th>Report</th>
                </tr>
              </thead>

              <tbody>

                {tests.map((t:any) => (

                  <tr key={t.testid}>

                    <td>{t.testid}</td>
                    <td>{t.testname}</td>
                    <td>{t.referredby}</td>
                    <td>{formatDate(t.testdate)}</td>
                    <td>{formatDate(t.reportdate)}</td>
                    <td><StatusBadge status={t.teststatus} /></td>

                    <td>

                      {t.reportlink ? (

                        <a
                          href={t.reportlink}
                          target="_blank"
                          className="btn btn-sm btn-primary"
                        >
                          View
                        </a>

                      ) : "-"}

                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

          <div className="mt-3">

            <Link
              to="/lab/patients"
              className="btn btn-secondary"
            >
              Back
            </Link>

          </div>

        </div>

      </div>

    </div>

  );

}