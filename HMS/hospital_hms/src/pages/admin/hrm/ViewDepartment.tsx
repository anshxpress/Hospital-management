import { useEffect, useState } from "react"
import axios from "axios"
import { useParams, useNavigate } from "react-router-dom"

const API = "http://localhost:4000"

export default function ViewDepartment() {

  const { id } = useParams()
  const navigate = useNavigate()

  const [data, setData] = useState<any>(null)

  useEffect(() => {
    fetchDepartment()
  }, [])

  const fetchDepartment = async () => {
    const res = await axios.get(`${API}/api/departments/${id}`)
    setData(res.data.data)
  }

  if (!data) return <div className="p-4">Loading...</div>

  return (
    <div className="content pb-0">

      {/* HEADER */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="fw-bold">Department Details</h2>

        <button
          className="btn btn-light"
          onClick={() => navigate("/admin/hrm/departments")}
        >
          <i className="ti ti-arrow-left me-1"></i> Back
        </button>
      </div>

      {/* CARD */}
      <div className="card shadow-sm">
        <div className="card-body">

          <div className="row">

            <div className="col-md-6 mb-3">
              <label className="text-muted">Department Name</label>
              <h6>{data.department_name}</h6>
            </div>

            <div className="col-md-6 mb-3">
              <label className="text-muted">Department Code</label>
              <h6>{data.department_code}</h6>
            </div>

            <div className="col-md-6 mb-3">
              <label className="text-muted">Department Type</label>
              <h6>{data.department_type || "-"}</h6>
            </div>

            <div className="col-md-6 mb-3">
              <label className="text-muted">HOD ID</label>
              <h6>{data.hod_id || "-"}</h6>
            </div>

            <div className="col-md-6 mb-3">
              <label className="text-muted">Contact Number</label>
              <h6>{data.contact_number || "-"}</h6>
            </div>

            <div className="col-md-6 mb-3">
              <label className="text-muted">Email</label>
              <h6>{data.email || "-"}</h6>
            </div>

            <div className="col-md-6 mb-3">
              <label className="text-muted">Floor Number</label>
              <h6>{data.floor_number || "-"}</h6>
            </div>

            <div className="col-md-6 mb-3">
              <label className="text-muted">Building Block</label>
              <h6>{data.building_block || "-"}</h6>
            </div>

            <div className="col-md-6 mb-3">
              <label className="text-muted">Status</label>
              <div>
                {data.isactive ? (
                  <span className="badge bg-success">Active</span>
                ) : (
                  <span className="badge bg-danger">Inactive</span>
                )}
              </div>
            </div>

            <div className="col-12 mb-3">
              <label className="text-muted">Description</label>
              <p className="mb-0">{data.description || "-"}</p>
            </div>

          </div>

        </div>
      </div>

    </div>
  )
}