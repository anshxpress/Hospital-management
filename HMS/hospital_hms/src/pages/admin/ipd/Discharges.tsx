import { Link } from 'react-router-dom'
import { useEffect, useState } from "react"
import axios from '@/utils/axiosInstance'

type Discharge = {
  discharge_id: number
  patient_name: string
  doctor_name: string
  admission_date: string
  discharge_date: string
  status?: string
}

export default function AdminIPDDischarges() {


  const [discharges, setDischarges] = useState<Discharge[]>([])
  const [failed, setFailed] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDischarges()
  }, [])

  const fetchDischarges = async () => {
    setLoading(true)
    setFailed(false)
    try {
      const res = await axios.get(`/api/ipd/discharges`)
      if (!Array.isArray(res.data)) throw new Error("Unexpected discharge response")
      setDischarges(res.data)
    } catch (err) {
      setFailed(true)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="content">

      {/* Header like Room Management */}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2 className="fw-bold">IPD Discharges</h2>
      </div>

      {/* Table */}
      <div className="table-responsive">
        <table className="table table-hover">
          <thead>
            <tr>
              <th>Admission ID</th>
              <th>Patient</th>
              <th>Doctor</th>
              <th>Admission Date</th>
              <th>Discharge Date</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {loading && (
              <tr>
                <td colSpan={7} className="text-center">
                  Loading...
                </td>
              </tr>
            )}

            {failed && <tr><td colSpan={7} role="alert">Unable to load discharges. <button className="btn btn-link" onClick={fetchDischarges}>Retry</button></td></tr>}
            {!failed && !loading && discharges.length === 0 && (
              <tr>
                <td colSpan={7} className="text-center">
                  No discharge records found
                </td>
              </tr>
            )}

            {discharges.map((d) => (
              <tr key={d.discharge_id}>
                <td>{d.discharge_id}</td>
                <td>{d.patient_name}</td>
                <td>{d.doctor_name}</td>

                <td>
                  {d.admission_date
                    ? new Date(d.admission_date).toLocaleDateString()
                    : "-"}
                </td>

                <td>
                  {d.discharge_date
                    ? new Date(d.discharge_date).toLocaleDateString()
                    : "-"}
                </td>

                <td>
                  <span className="badge bg-success">
                    {d.status || "Discharged"}
                  </span>
                </td>

                <td>
                  <Link className="btn btn-sm btn-outline-primary" to={`/admin/ipd/${d.discharge_id}`}>View</Link>
                </td>
              </tr>
            ))}
          </tbody>

        </table>
      </div>
    </div>
  )
}