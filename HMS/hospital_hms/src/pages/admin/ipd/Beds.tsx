import { useEffect, useState } from "react"
import axios from "axios"

interface Bed {
  bed_id: number
  room_number: string
  bed_number: string
  status: string
  daily_charge: number
}

const API = "http://localhost:4000"

export default function Beds() {

  const [beds, setBeds] = useState<Bed[]>([])

  useEffect(() => {
    fetchBeds()
  }, [])

  const fetchBeds = async () => {
        try {
            const res = await axios.get(`${API}/api/ipd/beds`)

            const bedsData = Array.isArray(res.data)
            ? res.data
            : res.data.data || []

            setBeds(bedsData)

        } catch (error) {
            console.error(error)
        }
    }

  return (
    <div className="content pb-0">

      <div className="page-breadcrumb mb-4">
        <h2 className="fw-bold">Bed Management</h2>
      </div>

      <div className="card">

        <div className="card-header d-flex justify-content-between">
          <h5 className="card-title mb-0">Hospital Beds</h5>

          <button className="btn btn-primary">
            <i className="ti ti-circle-plus me-2"></i>Add Bed
          </button>
        </div>

        <div className="card-body p-0">

          <table className="table table-striped">

            <thead>
              <tr>
                <th>Bed ID</th>
                <th>Room</th>
                <th>Bed Number</th>
                <th>Status</th>
                <th>Charge</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>

              {beds.map(b => (
                <tr key={b.bed_id}>
                  <td>{b.bed_id}</td>
                  <td>{b.room_number}</td>
                  <td>{b.bed_number}</td>

                  <td>
                    <span className={`badge ${
                        b.status === "AVAILABLE"
                            ? "bg-soft-success text-success"
                            : "bg-soft-danger text-danger"
                        }`}>
                        {b.status}
                    </span>
                  </td>

                  <td>${b.daily_charge}</td>

                  <td>
                    <button className="btn btn-sm btn-soft-primary me-1">
                      <i className="ti ti-edit"></i>
                    </button>

                    <button className="btn btn-sm btn-soft-danger">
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
  )
}