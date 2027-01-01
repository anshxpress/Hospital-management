import { useEffect, useState } from "react";
import axios from '@/utils/axiosInstance'
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";

export default function AddResult() {

  const navigate = useNavigate();

  const [notice,setNotice]=useState('')
  const [tests, setTests] = useState<any[]>([]);
  const [selectedTest, setSelectedTest] = useState<any>(null);

  const [searchParams] = useSearchParams();
  const testid = searchParams.get("testid");

  useEffect(() => {
    fetchPendingTests();
  }, []);

  useEffect(() => {
    setNotice('');
    setSelectedTest(null);
    if (testid) {
        axios
            .get(`/labtest/gettest/${testid}`)
            .then((res) => {
                if([0,1].includes(res.data.teststatus)) setSelectedTest(res.data)
                else setNotice('This request is already closed.')
            })
        .catch((err) => {
            setNotice('Request unavailable.')
        });
    }
  }, [testid]);

  const fetchPendingTests = async () => {
    try {
      const res = await axios.get('/labtest/pendingtests')
      setTests(res.data)
    } catch { setNotice('Could not load open tests.') }
  };

  const validationSchema = Yup.object({

    performedby: Yup.string()
      .required("Technician name required"),

    reportlink: Yup.string().matches(/^https?:\/\//i, {message:'Enter a report URL',excludeEmptyString:true}),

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

          {notice && <p className="alert alert-warning" role="alert">{notice} <Link to="/lab/tests">View requests</Link></p>}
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
                        #{t.testid} · {t.patientname} - {t.testname}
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
                report: null as File | null,
                reportdate: "",
                teststatus: "Completed"
              }}

              validationSchema={validationSchema}

              onSubmit={async (values) => {

                try {

                  if (values.report) {
                    const upload = new FormData()
                    upload.set('testid', String(values.testid))
                    upload.set('performedby', values.performedby)
                    upload.set('reportdate', values.reportdate)
                    upload.set('report', values.report)
                    await axios.put('/api/lab/updatelabtest', upload)
                  } else {
                    await axios.put('/api/lab/updatelabtest', values)
                  }

                  alert("Result added successfully");

                  navigate("/lab/dashboard");

                } catch (err) {

                  console.error(err);
                  alert((err as any).response?.data?.message || 'Error saving result');

                }

              }}

            >

              {({values,setFieldValue,isSubmitting}) => (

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

                    <label className="d-block mb-3">Report PDF (up to 5 MB)
                      <input type="file" className="form-control" name="report" accept="application/pdf"
                        onChange={e => {
                          const file = e.currentTarget.files?.[0] || null
                          if (file && file.size > 5*1024*1024) {
                            e.currentTarget.value = ''
                            setFieldValue('report', null)
                            return alert('Choose a PDF up to 5 MB')
                          }
                          if (file) setFieldValue('reportlink', '')
                          setFieldValue('report', file)
                        }} />
                    </label>
                    <label>Or enter a report URL</label>

                    <Field
                      name="reportlink" disabled={!!values.report} required={!values.report}
                      className="form-control"
                    />

                    <ErrorMessage
                      name="reportlink"
                      component="div"
                      className="text-danger"
                    />

                  </div>

                  <button disabled={isSubmitting} className="btn btn-success me-2">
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