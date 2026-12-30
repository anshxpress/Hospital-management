import { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";

export default function TestRequests() {

  const [tests, setTests] = useState<any[]>([]);
  const API = "http://localhost:4000";

  useEffect(() => {
    fetchTests();
  }, []);

  const fetchTests = async () => {

    try {

      const res = await axios.get(`${API}/labtest/pendingtests`);

      setTests(res.data);

    } catch (err) {

      console.error("Error fetching tests", err);

    }

  };

  const cancelTest = async (testid:any) => {
    const confirmCancel = window.confirm("Are you sure you want to cancel this test?");

    if (!confirmCancel) return;

    try {
        await axios.delete(`${API}/labtest/removelabtest/${testid}`);

        alert("Test cancelled successfully");

        fetchTests();
    } catch (err) {
        console.error(err);
        alert("Error cancelling test");
    }
    };

  return (

    <div className="content pb-0">

      {/* Header */}

      <div className="page-breadcrumb mb-4">

        <h2 className="fw-bold">Test Requests</h2>

      </div>

      {/* Table */}

      <div className="card">

        <div className="card-body">

          <div className="table-responsive">

            <table className="table table-hover">

              <thead>

                <tr>
                  <th>Test ID</th>
                  <th>Patient</th>
                  <th>Test</th>
                  <th>Doctor</th>
                  <th>Priority</th>
                  <th>Action</th>
                </tr>

              </thead>

              <tbody>

                {tests.map((t:any) => (

                  <tr key={t.testid}>

                    <td>
                      <span className="fw-medium text-primary">
                        {t.testid}
                      </span>
                    </td>

                    <td>{t.patientname}</td>

                    <td>{t.testname}</td>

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

                    {/* <td>

                      <Link
                        to={`/lab/results/new?testid=${t.testid}`}
                        className="btn btn-sm btn-success"
                      >
                        Add Result
                      </Link>

                    </td> */}

                    <td className="d-flex gap-2">

                        {/* Add Result */}

                        <Link
                            to={`/lab/results/new?testid=${t.testid}`}
                            className="btn btn-sm btn-success"
                        >
                            Add Result
                        </Link>

                        {/* View Details */}

                        <Link
                            to={`/lab/tests/${t.testid}`}
                            className="btn btn-sm btn-info"
                        >
                            View
                        </Link>

                        {/* Cancel Test */}

                        <button
                            className="btn btn-sm btn-danger"
                            onClick={() => cancelTest(t.testid)}
                        >
                            Cancel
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

  );

}