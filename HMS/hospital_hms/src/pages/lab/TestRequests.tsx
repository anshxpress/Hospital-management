import { useEffect, useState } from "react";
import axios from '@/utils/axiosInstance'
import { Link } from "react-router-dom";

export default function TestRequests() {

  const [tests, setTests] = useState<any[]>([]);

  useEffect(() => {
    fetchTests();
  }, []);

  const fetchTests = async () => {

    try {

      const res = await axios.get(`/labtest/pendingtests`);

      setTests(res.data);

    } catch (err) {

      console.error("Error fetching tests", err);

    }

  };

  const cancelTest = async (testid:any) => {
    const confirmCancel = window.confirm("Are you sure you want to cancel this test?");

    if (!confirmCancel) return;

    try {
        await axios.delete(`/labtest/removelabtest/${testid}`);

        alert("Test cancelled successfully");

        fetchTests();
    } catch (err) {
        console.error(err);
        alert("Error cancelling test");
    }
    };

  async function createRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    try {
      await axios.post('/labtest/requests', Object.fromEntries(new FormData(form)))
      form.reset()
      await fetchTests()
    } catch (error: any) {
      alert(error.response?.data?.message || 'Could not create request')
    }
  }

  return (

    <div className="content pb-0">

      {/* Header */}

      <div className="page-breadcrumb mb-4">

        <h2 className="fw-bold">Test Requests</h2>

      </div>

      <details className="card card-body">
        <summary className="fw-semibold">New test request</summary>
        <form className="row g-3 mt-1" onSubmit={createRequest}>
          <label className="col-md-2">Patient ID<input className="form-control" name="patient_id" required type="number" min="1" /></label>
          <label className="col-md-3">Test<input className="form-control" name="testname" required /></label>
          <label className="col-md-2">Category<input className="form-control" name="testcategory" required /></label>
          <label className="col-md-3">Referred by<input className="form-control" name="referredby" required /></label>
          <label className="col-md-2">Priority<select className="form-select" name="priority"><option>Normal</option><option>Urgent</option></select></label>
          <div><button className="btn btn-primary">Create request</button></div>
        </form>
      </details>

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

                        {t.teststatus===0?<button type="button" className="btn btn-sm btn-outline-primary" onClick={async()=>{
                          try {
                            await axios.put('/api/lab/requests/'+t.testid+'/start')
                          } catch { alert('Cannot start this request. Check the current status.') }
                          await fetchTests()
                        }}>Start processing</button>:<span className="badge bg-soft-primary text-primary">Processing</span>}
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