import { useEffect, useState } from "react"
import axios from '@/utils/axiosInstance'

interface Room {
  room_id: number
  ward_id: number
  ward_name: string
  room_number: string
  room_type: string
  total_beds: number
  daily_charge: number
}

interface Ward {
  ward_id: number
  ward_name: string
}


export default function Rooms() {

    const [rooms, setRooms] = useState<Room[]>([])
    const [wards, setWards] = useState<Ward[]>([])
    const [showModal, setShowModal] = useState(false)
    const [isEditing, setIsEditing] = useState(false)
    const [editingId, setEditingId] = useState<number | null>(null)

    const [form, setForm] = useState({
    ward_id: "",
    room_number: "",
    room_type: "",
    total_beds: "",
    daily_charge: ""
    })

    const [failed,setFailed] = useState(false)
    useEffect(() => { fetchRooms() }, [])

    async function fetchRooms() {
        setFailed(false)
        try {
            const [locations, units] = await Promise.all([axios.get('/api/ipd/rooms'),axios.get('/api/ipd/wards')])
            const rows = Array.isArray(locations.data) ? locations.data : locations.data.data
            if (!Array.isArray(rows) || !Array.isArray(units.data)) throw new Error('Missing locations')
            setRooms(rows)
            setWards(units.data)
        } catch { setFailed(true) }
    }

    const handleChange = (e: any) => {
        setForm({ ...form, [e.target.name]: e.target.value })
    }

    async function saveRoom(id?:number) {
        if (id && !window.confirm('Delete this room?')) return
        try {
            if (id) await axios.delete('/api/ipd/rooms/'+id)
            else if (isEditing) await axios.put('/api/ipd/rooms/'+editingId,form)
            else await axios.post('/api/ipd/rooms',form)
            closeModal()
            await fetchRooms()
        } catch (error:any) {
            alert(error.response?.data?.message || 'Unable to save room change. Try again.')
        }
    }

    const openEditModal = (room: Room) => {



        setIsEditing(true)
        setEditingId(room.room_id)

        setForm({
            ward_id: room.ward_id.toString(),
            room_number: room.room_number,
            room_type: room.room_type,
            total_beds: room.total_beds.toString(),
            daily_charge: String(room.daily_charge ?? '')
        })

        setShowModal(true)

        }

        const closeModal = () => {
        setShowModal(false)
        setIsEditing(false)

        setForm({
            ward_id: "",
            room_number: "",
            room_type: "",
            total_beds: "",
            daily_charge: ""
        })
        }

  return (
    <div className="content pb-0">
      {failed && <div role="alert" className="alert alert-danger">Unable to load rooms or wards. <button className="btn btn-link" onClick={fetchRooms}>Retry</button></div>}

      <div className="page-breadcrumb mb-4">
        <h2 className="fw-bold">Room Management</h2>
      </div>

      <div className="card">

        <div className="card-header d-flex justify-content-between">
          <h5 className="card-title mb-0">Hospital Rooms</h5>

          <button
            className="btn btn-primary"
            onClick={() => {
                setIsEditing(false)
                setForm({
                ward_id: "",
                room_number: "",
                room_type: "",
                total_beds: "",
                daily_charge: ""
                })
                setShowModal(true)
            }}
            >
            <i className="ti ti-circle-plus me-2"></i>Add Room
            </button>
        </div>

        <div className="card-body p-0">

          <table className="table table-striped">

            <thead>
              <tr>
                <th>Room ID</th>
                <th>Ward</th>
                <th>Room Number</th>
                <th>Total Beds</th>
                <th>Daily Charge</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>

              {rooms.map(r => (
                <tr key={r.room_id}>
                  <td>{r.room_id}</td>
                  <td>{r.ward_name}</td>
                  <td>{r.room_number}</td>
                  <td>{r.total_beds}</td>
                  <td>${r.daily_charge}</td>

                  <td>
                    <button
                    className="btn btn-sm btn-soft-primary me-1"
                    onClick={() => openEditModal(r)}
                    >
                    <i className="ti ti-edit"></i>
                    </button>

                                        <button
                    className="btn btn-sm btn-soft-danger"
                    onClick={() => saveRoom(r.room_id)}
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

      {showModal && (
        <div className="modal show d-block" style={{background:"rgba(0,0,0,0.5)"}}>
            <div className="modal-dialog">
            <div className="modal-content">

                <div className="modal-header">
                <h5 className="modal-title">
                    {isEditing ? "Edit Room" : "Add Room"}
                </h5>
                <button className="btn-close" onClick={()=>setShowModal(false)}></button>
                </div>

                <div className="modal-body">

                <div className="mb-3">
                    <label>Ward</label>
                    <select
                    className="form-control"
                    name="ward_id"
                    value={form.ward_id}
                    onChange={handleChange}
                    >
                    <option value="">Select Ward</option>
                    {wards.map(w => (
                        <option key={w.ward_id} value={w.ward_id}>
                        {w.ward_name}
                        </option>
                    ))}
                    </select>
                </div>

                <div className="mb-3">
                    <label>Room Number</label>
                    <input
                    className="form-control"
                    name="room_number"
                    value={form.room_number}
                    onChange={handleChange}
                    />
                </div>

                <div className="mb-3">
                    <label>Room Type</label>
                    <input
                    className="form-control"
                    name="room_type"
                    value={form.room_type}
                    onChange={handleChange}
                    />
                </div>

                <div className="mb-3">
                    <label>Total Beds</label>
                    <input
                    type="number"
                    className="form-control"
                    name="total_beds"
                    value={form.total_beds}
                    onChange={handleChange}
                    />
                </div>

                <div className="mb-3">
                    <label>Daily Charge</label>
                    <input
                    type="number"
                    className="form-control"
                    name="daily_charge"
                    value={form.daily_charge}
                    onChange={handleChange}
                    />
                </div>

                </div>

                <div className="modal-footer">

                <button className="btn btn-light" onClick={()=>setShowModal(false)}>
                    Cancel
                </button>

                <button
                    className="btn btn-primary"
                    onClick={() => saveRoom()}
                >
                    {isEditing ? "Update Room" : "Save Room"}
                </button>

                </div>

            </div>
            </div>
        </div>
        )}

    </div>
  )
}