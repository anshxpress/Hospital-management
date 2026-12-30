import { useEffect, useState } from "react"
import axios from "axios"
import { useNavigate } from "react-router-dom"
import toast from "react-hot-toast"

interface Department {
  department_id: number
  department_name: string
  department_code: string
  description: string
  department_type: string
  hod_id: number
  contact_number: string
  email: string
  floor_number: string
  building_block: string
  isactive: number
}

const API = "http://localhost:4000"

export default function Departments() {

  const navigate = useNavigate()

  const [departments, setDepartments] = useState<Department[]>([])
  const [showModal, setShowModal] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)

  const [form, setForm] = useState<any>({
    department_name: "",
    department_code: "",
    description: "",
    department_type: "",
    hod_id: "",
    contact_number: "",
    email: "",
    floor_number: "",
    building_block: ""
  })

  useEffect(() => {
    fetchDepartments()
  }, [])

  const fetchDepartments = async () => {
    const res = await axios.get(`${API}/api/departments`)
    const data = Array.isArray(res.data) ? res.data : res.data.data
    setDepartments(data)
  }

  const handleChange = (e: any) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

const addDepartment = async () => {
  try {
    await axios.post(`${API}/api/departments`, {
      ...form,
      created_by: 1
    })

    toast.success("Department added successfully 🚀", {duration: 3000})
    setShowModal(false)
    fetchDepartments()

  } catch (err) {
    toast.error("Failed to add department ❌")
  }
}

const updateDepartment = async () => {
  try {
    await axios.put(`${API}/api/departments/${editingId}`, {
      ...form,
      updated_by: 1
    })

    toast.success("Department updated successfully ✨", {duration: 3000})
    setShowModal(false)
    fetchDepartments()

  } catch (err) {
    toast.error("Failed to update department ❌")
  }
}

const deleteDepartment = async (id: number) => {
  if (!window.confirm("Delete this department?")) return

  try {
    await axios.delete(`${API}/api/departments/${id}`)
    toast.success("Department deleted successfully ✅", {duration: 3000})
    fetchDepartments()
  } catch (err) {
    toast.error("Failed to delete department ❌")
  }
}

  const openEditModal = (d: Department) => {
    setIsEditing(true)
    setEditingId(d.department_id)

    setForm({
      department_name: d.department_name,
      department_code: d.department_code,
      description: d.description,
      department_type: d.department_type,
      hod_id: d.hod_id,
      contact_number: d.contact_number,
      email: d.email,
      floor_number: d.floor_number,
      building_block: d.building_block,
      isactive: d.isactive
    })

    setShowModal(true)
  }

  return (
    <div className="content pb-0">

      <div className="page-breadcrumb mb-4">
        <h2 className="fw-bold">Department Management</h2>
      </div>

      <div className="card">

        <div className="card-header d-flex justify-content-between">
          <h5 className="card-title mb-0">Departments</h5>

          <button
            className="btn btn-primary"
            onClick={() => {
              setIsEditing(false)
              setShowModal(true)
            }}
          >
            <i className="ti ti-circle-plus me-2"></i>Add Department
          </button>
        </div>

        <div className="card-body p-0">

          <table className="table table-striped">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Code</th>
                <th>Type</th>
                <th>Contact</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {departments.map(d => (
                <tr key={d.department_id}>
                  <td>{d.department_id}</td>
                  <td>{d.department_name}</td>
                  <td>{d.department_code}</td>
                  <td>{d.department_type}</td>
                  <td>{d.contact_number}</td>
                  <td>{d.isactive ? "Active" : "Inactive"}</td>

                  <td>

                    {/* VIEW */}
                    <button
                      className="btn btn-sm btn-soft-info me-1"
                      onClick={() => navigate(`/admin/hrm/departments/${d.department_id}`)}
                    >
                      <i className="ti ti-eye"></i>
                    </button>

                    {/* EDIT */}
                    <button
                      className="btn btn-sm btn-soft-primary me-1"
                      onClick={() => openEditModal(d)}
                    >
                      <i className="ti ti-edit"></i>
                    </button>

                    {/* DELETE */}
                    <button
                      className="btn btn-sm btn-soft-danger"
                      onClick={() => deleteDepartment(d.department_id)}
                    >
                      <i className="ti ti-trash"></i>
                    </button>

                  </td>
                </tr>
              ))}
            </tbody>
          </table>

        </div>
      </div>

      {/* MODAL */}
      {showModal && (
        <div className="modal show d-block" style={{ background: "rgba(0,0,0,0.5)" }}>
          <div className="modal-dialog">
            <div className="modal-content">

              <div className="modal-header">
                <h5>{isEditing ? "Edit Department" : "Add Department"}</h5>
                <button className="btn-close" onClick={() => setShowModal(false)}></button>
              </div>

              <div className="modal-body">

  <div className="mb-3">
    <label>Department Name</label>
    <input
      className="form-control"
      name="department_name"
      value={form.department_name}
      onChange={handleChange}
    />
  </div>

  <div className="mb-3">
    <label>Department Code</label>
    <input
      className="form-control"
      name="department_code"
      value={form.department_code}
      onChange={handleChange}
    />
  </div>

  <div className="mb-3">
    <label>Description</label>
    <textarea
      className="form-control"
      name="description"
      value={form.description}
      onChange={handleChange}
    />
  </div>

  <div className="mb-3">
    <label>Department Type</label>
    <input
      className="form-control"
      name="department_type"
      value={form.department_type}
      onChange={handleChange}
      placeholder="e.g. Clinical / Non-Clinical"
    />
  </div>

  <div className="mb-3">
    <label>HOD ID</label>
    <input
      type="number"
      className="form-control"
      name="hod_id"
      value={form.hod_id}
      onChange={handleChange}
    />
  </div>

  <div className="mb-3">
    <label>Contact Number</label>
    <input
      className="form-control"
      name="contact_number"
      value={form.contact_number}
      onChange={handleChange}
    />
  </div>

  <div className="mb-3">
    <label>Email</label>
    <input
      type="email"
      className="form-control"
      name="email"
      value={form.email}
      onChange={handleChange}
    />
  </div>

  <div className="row">
    <div className="col-md-6 mb-3">
      <label>Floor Number</label>
      <input
        className="form-control"
        name="floor_number"
        value={form.floor_number}
        onChange={handleChange}
      />
    </div>

    <div className="col-md-6 mb-3">
      <label>Building Block</label>
      <input
        className="form-control"
        name="building_block"
        value={form.building_block}
        onChange={handleChange}
      />
    </div>
  </div>

  <div className="mb-3">
    <label>Status</label>
    <select
      className="form-control"
      name="isactive"
      value={form.isactive}
      onChange={handleChange}
    >
      <option value="1">Active</option>
      <option value="0">Inactive</option>
    </select>
  </div>

</div>

              <div className="modal-footer">
                <button className="btn btn-light" onClick={() => setShowModal(false)}>Cancel</button>

                <button
                  className="btn btn-primary"
                  onClick={isEditing ? updateDepartment : addDepartment}
                >
                  Save
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

    </div>
  )
}