import { useEffect, useState } from "react"
import axios from "axios"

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

const API = "http://localhost:4000"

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

    useEffect(() => {
        fetchRooms()
        fetchWards()
    }, [])

    const fetchRooms = async () => {
            try {
                const res = await axios.get(`${API}/api/ipd/rooms`)
                const roomsData = Array.isArray(res.data)
                ? res.data
                : res.data.data || []
                setRooms(roomsData)
            } catch (error) {
                console.error(error)
            }
    }

    const fetchWards = async () => {
        const res = await axios.get(`${API}/api/ipd/wards`)
        setWards(res.data)
    }

    const handleChange = (e: any) => {
        setForm({ ...form, [e.target.name]: e.target.value })
    }

    const addRoom = async () => {
        await axios.post(`${API}/api/ipd/rooms`, form)
        setShowModal(false)
        fetchRooms()
    }

    const updateRoom = async () => {
        await axios.put(`${API}/api/ipd/rooms/${editingId}`, form)
        setShowModal(false)
        fetchRooms()
    }

    const deleteRoom = async (id: number) => {
        if (!window.confirm("Delete this room?")) return
        await axios.delete(`${API}/api/ipd/rooms/${id}`)
        fetchRooms()
    }

    const openEditModal = (room: Room) => {

        console.log("Edit clicked", room)

        setIsEditing(true)
        setEditingId(room.room_id)

        setForm({
            ward_id: room.ward_id.toString(),
            room_number: room.room_number,
            room_type: room.room_type,
            total_beds: room.total_beds.toString(),
            daily_charge: room.daily_charge.toString()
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
                    onClick={() => deleteRoom(r.room_id)}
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
                    onClick={isEditing ? updateRoom : addRoom}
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