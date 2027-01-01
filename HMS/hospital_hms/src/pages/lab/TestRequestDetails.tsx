import ReportLink from './ReportLink'
import { useEffect, useState } from "react";
import axios from '@/utils/axiosInstance'
import { useParams, Link } from "react-router-dom";

export default function TestRequestDetails() {

  const { testid } = useParams();
  const [failed,setFailed]=useState(false)
  const [test, setTest] = useState<any>(null);


  useEffect(() => {
    fetchTest();
  }, [testid]);

  const fetchTest = async () => {
    setFailed(false)
    setTest(null)

    try {

      const res = await axios.get(`/labtest/gettest/${testid}`);

      setTest(res.data);

    } catch (err) {

      setFailed(true);

    }

  };

  if (failed) return <div className="content" role="alert">Could not load this request. <Link to="/lab/tests">Back to requests</Link></div>
  if (!test) return <p>Loading...</p>;

  const formatDate = (date:any) => {

    if (!date) return "-";

    const d = new Date(date);

    return d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });

  };

  const formatTime = (time:any) => {

    if (!time) return "-";

    return new Date(`1970-01-01T${time}`).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit"
    });

  };

  const StatusBadge = ({ status }:any) => {

    const map:any = {
      0: { label: "Pending", class: "bg-soft-warning text-warning" },
      1: { label: "Active", class: "bg-soft-primary text-primary" },
      2: { label: "Completed", class: "bg-soft-success text-success" }
    };

    const s = map[status] || { label: "Unknown", class: "bg-secondary" };

    return (
      <span className={`badge ${s.class}`}>
        {s.label}
      </span>
    );

  };

  return (

    <div className="content pb-0">

      {/* Header */}

      <div className="page-breadcrumb mb-4">

        <h2 className="fw-bold">Test Request Details</h2>

      </div>

      <div className="card">

        <div className="card-body">

          <div className="row">

            <div className="col-md-6 mb-3">
              <strong>Test ID:</strong> {test.testid}
            </div>

            <div className="col-md-6 mb-3">
              <strong>Patient:</strong> {test.patientname}
            </div>

            <div className="col-md-6 mb-3">
              <strong>Patient ID:</strong> {test.patient_id}
            </div>

            <div className="col-md-6 mb-3">
              <strong>Test Name:</strong> {test.testname}
            </div>

            <div className="col-md-6 mb-3">
              <strong>Category:</strong> {test.testcategory}
            </div>

            <div className="col-md-6 mb-3">
              <strong>Priority:</strong> {test.priority}
            </div>

            <div className="col-md-6 mb-3">
              <strong>Doctor:</strong> {test.referredby}
            </div>

            <div className="col-md-6 mb-3">
              <strong>Test Date:</strong> {formatDate(test.testdate)}
            </div>

            <div className="col-md-6 mb-3">
              <strong>Test Time:</strong> {formatTime(test.testtime)}
            </div>

            <div className="col-md-6 mb-3">
              <strong>Status:</strong> <StatusBadge status={test.teststatus} />
            </div>

          </div>

          <div className="mt-3">

            {test.teststatus===2 ? <ReportLink url={test.reportlink} id={test.testid}/> : <Link
              to={`/lab/results/new?testid=${test.testid}`}
              className="btn btn-success me-2"
            >
              Add Result
            </Link>}

            <Link
              to="/lab/tests"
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