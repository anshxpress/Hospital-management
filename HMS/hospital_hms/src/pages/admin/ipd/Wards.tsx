import { Link } from "react-router-dom"
import { useEffect, useState } from "react"
import axios from '@/utils/axiosInstance'

interface Ward {
  ward_id: number
  ward_name: string
  ward_type: string
  floor_number: number
}


export default function Wards() {

    const [wards, setWards] = useState<Ward[]>([])
    const [showModal, setShowModal] = useState(false)
    const [isEditing, setIsEditing] = useState(false)
    const [editingId, setEditingId] = useState<number | null>(null)

    const [form, setForm] = useState({
            ward_name: "",
            ward_type: "",
            floor_number: ""
        })

    useEffect(() => {
        fetchWards()
    }, [])

    const [failed,setFailed] = useState(false)
    const fetchWards = async () => {
            setFailed(false)
            try {
                const res = await axios.get(`/api/ipd/wards`)

                const wardsData = Array.isArray(res.data)
                ? res.data
                : res.data.data || []

                setWards(wardsData)

            } catch (error) {
                setFailed(true)
            }
    }

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setForm({ ...form, [e.target.name]: e.target.value })
    }

    const addWard = async () => {
        try {
            await axios.post(`/api/ipd/wards`, form)
            setShowModal(false)
            fetchWards()
            alert("Ward added successfully")
        } catch (error) {
            alert('Could not save the ward change. Try again.')
        }
    }

    const updateWard = async () => {
        try {
            await axios.put(
            `/api/ipd/wards/${editingId}`,
            form
            )
            setShowModal(false)
            fetchWards()
        } catch (err) {
            alert('Could not update the ward. Try again.')
        }
    }

    const deleteWard = async (id: number) => {
        if (!window.confirm("Delete this ward?")) return
        try {
            await axios.delete(`/api/ipd/wards/${id}`)

            fetchWards()
        } catch (error) {
            alert('Could not save the ward change. Try again.')
        }
    }

    const openEditModal = (ward: Ward) => {
        setIsEditing(true)
        setEditingId(ward.ward_id)
        setForm({
            ward_name: ward.ward_name,
            ward_type: ward.ward_type,
            floor_number: ward.floor_number.toString()
        })
        setShowModal(true)
    }

    const closeModal = () => {
        setShowModal(false)
        setIsEditing(false)

        setForm({
            ward_name: "",
            ward_type: "",
            floor_number: ""
        })
    }

  return (
    <div className="content pb-0">
      {failed && <div role="alert" className="alert alert-danger">Unable to load wards. <button className="btn btn-link" onClick={fetchWards}>Retry</button></div>}

      {/* Header */}
      <div className="page-breadcrumb mb-4">
        <h2 className="fw-bold">Ward Management</h2>
      </div>

      <div className="card">

        <div className="card-header d-flex justify-content-between">
            <h5 className="card-title mb-0">Hospital Wards</h5>

            <button
                className="btn btn-primary"
                onClick={() => {
                    setIsEditing(false)
                    setForm({
                    ward_name: "",
                    ward_type: "",
                    floor_number: ""
                    })
                    setShowModal(true)
                }}
                >
                <i className="ti ti-circle-plus me-2"></i>Add Ward
            </button>
        </div>

        <div className="card-body p-0">

          <div className="table-responsive">

            <table className="table table-hover table-striped mb-0">

              <thead>
                <tr>
                  <th>Ward ID</th>
                  <th>Ward Name</th>
                  <th>Type</th>
                  <th>Floor</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>

                {wards.map(w => (
                  <tr key={w.ward_id}>
                    <td>{w.ward_id}</td>
                    <td>{w.ward_name}</td>
                    <td>{w.ward_type}</td>
                    <td>{w.floor_number}</td>

                    <td>
                        <button
                            className="btn btn-sm btn-soft-primary me-1"
                            onClick={() => openEditModal(w)}
                            >
                            <i className="ti ti-edit"></i>
                        </button>

                        <button
                            className="btn btn-sm btn-soft-danger"
                            onClick={() => deleteWard(w.ward_id)}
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

      </div>

      {showModal && (
        <div className="modal fade show d-block" style={{ background: "rgba(0,0,0,0.5)" }}>
            <div className="modal-dialog">
            <div className="modal-content">

                <div className="modal-header">
                <h5 className="modal-title">
                    {isEditing ? "Edit Ward" : "Add Ward"}
                </h5>
                <button
                    className="btn-close"
                    onClick={() => setShowModal(false)}
                ></button>
                </div>

                <div className="modal-body">

                <div className="mb-3">
                    <label className="form-label">Ward Name</label>
                    <input
                        type="text"
                        className="form-control"
                        name="ward_name"
                        value={form.ward_name}
                        onChange={handleChange}
                    />
                </div>

                <div className="mb-3">
                    <label className="form-label">Ward Type</label>
                    <input
                        type="text"
                        className="form-control"
                        name="ward_type"
                        value={form.ward_type}
                        onChange={handleChange}
                    />
                </div>

                <div className="mb-3">
                    <label className="form-label">Floor Number</label>
                    <input
                        type="number"
                        className="form-control"
                        name="floor_number"
                        value={form.floor_number}
                        onChange={handleChange}
                    />
                </div>

                </div>

                <div className="modal-footer">

                <button
                    className="btn btn-light"
                    onClick={() => setShowModal(false)}
                >
                    Cancel
                </button>

                <button
                    className="btn btn-primary"
                    onClick={isEditing ? updateWard : addWard}
                    >
                    {isEditing ? "Update Ward" : "Save Ward"}
                </button>

                </div>

            </div>
            </div>
        </div>
        )}

    </div>
  )
}