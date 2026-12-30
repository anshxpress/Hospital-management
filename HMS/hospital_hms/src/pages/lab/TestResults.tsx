import { useEffect, useState } from "react";
import axios from "axios";

export default function TestResults() {

  const [results, setResults] = useState([]);

  const API = "http://localhost:4000";

  useEffect(() => {
    fetchResults();
  }, []);

  const fetchResults = async () => {

    const res = await axios.get(`${API}/labtest/results`);

    setResults(res.data);

  };

  return (

    <div className="content pb-0">

      <div className="page-breadcrumb mb-4">
        <h2 className="fw-bold">Test Results</h2>
      </div>

      <div className="card">

        <div className="card-body">

          <div className="table-responsive">

            <table className="table table-hover">

              <thead>

                <tr>
                  <th>Test ID</th>
                  <th>Patient</th>
                  <th>Test</th>
                  <th>Category</th>
                  <th>Doctor</th>
                  <th>Technician</th>
                  <th>Report Date</th>
                  <th>Report</th>
                </tr>

              </thead>

              <tbody>

                {results.map((r:any) => (

                  <tr key={r.testid}>

                    <td>{r.testid}</td>
                    <td>{r.patientname}</td>
                    <td>{r.testname}</td>
                    <td>{r.testcategory}</td>
                    <td>{r.referredby}</td>
                    <td>{r.performedby}</td>
                    <td>{r.reportdate}</td>

                    <td>

                      <a
                        href={r.reportlink}
                        target="_blank"
                        className="btn btn-sm btn-primary"
                      >
                        View
                      </a>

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