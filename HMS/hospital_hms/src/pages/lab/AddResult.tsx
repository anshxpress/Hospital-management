import { useEffect, useState } from "react";
import axios from '@/utils/axiosInstance'
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";

export default function AddResult() {

  const navigate = useNavigate();

  const [tests, setTests] = useState<any[]>([]);
  const [selectedTest, setSelectedTest] = useState<any>(null);

  const [searchParams] = useSearchParams();
  const testid = searchParams.get("testid");

  useEffect(() => {
    fetchPendingTests();
  }, []);

  useEffect(() => {
    if (testid) {
        axios
            .get(`/labtest/gettest/${testid}`)
            .then((res) => {
                setSelectedTest(res.data);
            })
        .catch((err) => {
            console.error("Error fetching test", err);
        });
    }
  }, [testid]);

  const fetchPendingTests = async () => {
    const res = await axios.get(`/labtest/pendingtests`);
    setTests(res.data);
  };

  const validationSchema = Yup.object({

    performedby: Yup.string()
      .required("Technician name required"),

    reportlink: Yup.string().matches(/^https?:\/\//i, "Enter a report URL")
      .required("Report link required"),

    reportdate: Yup.date()
      .required("Report date required"),

  });

  return (

    <div className="content pb-0">

      {/* Header */}

      <div className="page-breadcrumb mb-4">
        <h2 className="fw-bold">Add Test Result</h2>
      </div>

      <div className="card">
        <div className="card-body">

          {/* Select Test */}

            {!testid && (

                <div className="mb-4">

                    <label className="form-label">Select Test Request</label>

                    <select
                    className="form-select"
                    onChange={(e) => {
                        const test = tests.find(t => String(t.testid) === e.target.value);
                        setSelectedTest(test);
                    }}
                    >

                    <option>Select Test</option>

                    {tests.map((t) => (

                        <option key={t.testid} value={t.testid}>
                        {t.patientname} - {t.testname}
                        </option>

                    ))}

                    </select>

                </div>

            )}

          {selectedTest && (

            <Formik key={selectedTest.testid}

              initialValues={{
                testid: selectedTest.testid,
                performedby: "",
                reportlink: "",
                reportdate: "",
                teststatus: "Completed"
              }}

              validationSchema={validationSchema}

              onSubmit={async (values) => {

                try {

                  await axios.put(`/labtest/updatelabtest`, {

                    ...values, testid: selectedTest.testid

                  });

                  alert("Result added successfully");

                  navigate("/lab/dashboard");

                } catch (err) {

                  console.error(err);
                  alert("Error saving result");

                }

              }}

            >

              {() => (

                <Form>

                  {/* Auto-filled info */}

                  <div className="row mb-3">

                    <div className="col-md-6">
                      <label>Patient</label>
                      <input
                        className="form-control"
                        value={selectedTest.patientname}
                        disabled
                      />
                    </div>

                    <div className="col-md-6">
                      <label>Test</label>
                      <input
                        className="form-control"
                        value={selectedTest.testname}
                        disabled
                      />
                    </div>

                  </div>

                  {/* Technician */}

                  <div className="mb-3">

                    <label>Performed By</label>

                    <Field
                      name="performedby"
                      className="form-control"
                    />

                    <ErrorMessage
                      name="performedby"
                      component="div"
                      className="text-danger"
                    />

                  </div>

                  {/* Report Date */}

                  <div className="mb-3">

                    <label>Report Date</label>

                    <Field
                      type="date"
                      name="reportdate"
                      className="form-control"
                    />

                    <ErrorMessage
                      name="reportdate"
                      component="div"
                      className="text-danger"
                    />

                  </div>

                  {/* Report Link */}

                  <div className="mb-3">

                    <label>Report Link</label>

                    <Field
                      name="reportlink"
                      className="form-control"
                    />

                    <ErrorMessage
                      name="reportlink"
                      component="div"
                      className="text-danger"
                    />

                  </div>

                  <button className="btn btn-success me-2">
                    Save Result
                  </button>

                  <Link
                    to="/lab/tests"
                    className="btn btn-secondary"
                  >
                    Cancel
                  </Link>

                </Form>

              )}

            </Formik>

          )}

        </div>
      </div>

    </div>

  );

}