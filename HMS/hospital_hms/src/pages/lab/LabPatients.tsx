import { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";

export default function LabPatients() {

  const [patients, setPatients] = useState<any[]>([]);
  const API = "http://localhost:4000";

  useEffect(() => {
    fetchPatients();
  }, []);

  const fetchPatients = async () => {

    try {

      const res = await axios.get(`${API}/labtest/patients`);

      setPatients(res.data);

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

  return (

    <div className="content pb-0">

      <div className="page-breadcrumb mb-4">
        <h2 className="fw-bold">Lab Patients</h2>
      </div>

      <div className="card">

        <div className="card-body">

          <div className="table-responsive">

            <table className="table table-hover">

              <thead>
                <tr>
                  <th>Patient ID</th>
                  <th>Patient Name</th>
                  <th>Total Tests</th>
                  <th>Last Test</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>

                {patients.map((p:any) => (

                  <tr key={p.patient_id}>

                    <td>{p.patient_id}</td>
                    <td>{p.patientname}</td>
                    <td>{p.total_tests}</td>
                    <td>{formatDate(p.last_test_date)}</td>

                    <td>

                      <Link
                        to={`/lab/patients/${p.patient_id}`}
                        className="btn btn-sm btn-primary"
                      >
                        View History
                      </Link>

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