import { Link } from "react-router-dom"
import { useEffect, useState } from "react"
import axios from '@/utils/axiosInstance'

type Admission = {
  admission_id: number
  patient_name: string
  doctor_name: string
  room_number: string
  bed_number: string
  admission_date: string
  status: "ADMITTED" | "DISCHARGED"
}

const StatusBadge = ({ status }: Pick<Admission, "status">) => {

  const styles = {
    ADMITTED: "badge bg-soft-success text-success",
    DISCHARGED: "badge bg-soft-danger text-danger",
  }

  return (
    <span className={styles[status] ?? "badge bg-secondary"}>
      {status}
    </span>
  )
}

export default function Admissions() {

  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [admissions, setAdmissions] = useState<Admission[]>([])

  useEffect(() => {
    fetchAdmissions()
  }, [])

  const fetchAdmissions = async () => {
    setLoading(true)
    setFailed(false)
    try {
      const res = await axios.get('/api/ipd/list')
      const rows = Array.isArray(res.data) ? res.data : res.data.data
      if (!Array.isArray(rows)) throw new Error('Unexpected admission response')
      setAdmissions(rows)
    } catch {
      setFailed(true)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="content pb-0">

      {/* Page Header */}
      <div className="d-md-flex d-block align-items-center justify-content-between page-breadcrumb mb-4">
        <div className="my-auto mb-2">
          <h2 className="mb-1 fw-bold">IPD Admissions</h2>
          <nav>
            <ol className="breadcrumb mb-0">
              <li className="breadcrumb-item">
                <Link to="/admin/dashboard">
                  <i className="ti ti-smart-home"></i>
                </Link>
              </li>
              <li className="breadcrumb-item active">Admissions</li>
            </ol>
          </nav>
        </div>

        <div className="d-flex gap-2">
          <Link to="/admin/ipd/admit" className="btn btn-primary">
            <i className="ti ti-circle-plus me-2"></i>
            Admit Patient
          </Link>
        </div>
      </div>

      {/* Admissions Table */}
      <div className="row">
        <div className="col-12">
          <div className="card">

            <div className="card-header d-flex justify-content-between align-items-center flex-wrap gap-2">
              <h5 className="card-title mb-0">Admission history</h5>
            </div>

            <div className="card-body p-0">
              <div className="table-responsive">

                <table className="table table-hover table-striped mb-0">

                  <thead className="thead-light">
                    <tr>
                      <th>Admission ID</th>
                      <th>Patient</th>
                      <th>Doctor</th>
                      <th>Room</th>
                      <th>Bed</th>
                      <th>Admission Date</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>

                  <tbody>

                    {loading && <tr><td colSpan={8}>Loading admissions…</td></tr>}
                    {failed && <tr><td colSpan={8} role="alert">Unable to load admissions. <button className="btn btn-link" onClick={fetchAdmissions}>Retry</button></td></tr>}
                    {!failed && !loading && !admissions.length && <tr><td colSpan={8}>No admissions found</td></tr>}
                    {admissions.map((a) => (
                      <tr key={a.admission_id}>

                        <td>
                          <Link
                            to={`/admin/ipd/${a.admission_id}`}
                            className="text-primary fw-medium"
                          >
                            #{a.admission_id}
                          </Link>
                        </td>

                        <td>{a.patient_name || "-"}</td>
                        <td>{a.doctor_name || "-"}</td>
                        <td>{a.room_number || "-"}</td>
                        <td>{a.bed_number || "-"}</td>
                        <td>{new Date(a.admission_date).toLocaleDateString()}</td>

                        <td>
                          <StatusBadge status={a.status} />
                        </td>

                        <td>
                          <div className="d-flex gap-1">

                            <Link
                              to={`/admin/ipd/${a.admission_id}`}
                              aria-label="View admission" className="btn btn-sm btn-icon btn-soft-primary"
                            >
                              <i className="ti ti-eye"></i>
                            </Link>


                          </div>
                        </td>

                      </tr>
                    ))}

                  </tbody>

                </table>

              </div>
            </div>

          </div>
        </div>
      </div>

    </div>
  )
}