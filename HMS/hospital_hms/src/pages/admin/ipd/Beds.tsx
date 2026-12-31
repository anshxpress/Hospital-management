import { useEffect, useState } from 'react'
import api from '@/utils/axiosInstance'

type Room = { room_id: number, ward_name: string, room_number: string }
type Bed = Room & { bed_id: number, bed_number: string, bed_type: string, daily_charge: string, status: string }

export default function Beds() {
  const [beds, setBeds] = useState<Bed[]>([])
  const [rooms, setRooms] = useState<Room[]>([])
  const [editing, setEditing] = useState<Bed | 'new' | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const selected = editing === 'new' ? null : editing

  async function load() {
    setError('')
    try {
      const [list, locations] = await Promise.all([api.get('/api/ipd/beds'), api.get('/api/ipd/rooms')])
      setBeds(list.data)
      setRooms(locations.data)
    } catch {
      setError('Could not load beds and rooms.')
    }
  }
  useEffect(() => { load() }, [])

  async function change(action: () => Promise<unknown>) {
    setBusy(true)
    setError('')
    try {
      await action()
      setEditing(null)
      await load()
    } catch (e: any) {
      setError(e.response?.data?.message || 'Unable to update bed.')
    } finally {
      setBusy(false)
    }
  }

  function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const body = Object.fromEntries(new FormData(event.currentTarget))
    change(() => selected ? api.put('/api/ipd/beds/' + selected.bed_id, body) : api.post('/api/ipd/beds', body))
  }

  return <div className="content">
    <div className="d-flex justify-content-between mb-4">
      <h2>Hospital beds</h2>
      <button className="btn btn-primary" disabled={busy} onClick={() => setEditing('new')}>Add bed</button>
    </div>
    {error && <div className="alert alert-danger" role="alert">{error} <button className="btn btn-link" onClick={load}>Reload beds</button></div>}
    {editing && <form key={selected?.bed_id || 'new'} className="card card-body" onSubmit={save}>
      <h5>{selected ? 'Edit bed' : 'New bed'}</h5>
      <div className="row g-3 my-2">
        <label className="col-md-4">Room
          <select name="room_id" className="form-select" defaultValue={selected?.room_id || ''} required>
            <option value="">Choose room</option>
            {rooms.map(room => <option key={room.room_id} value={room.room_id}>{room.ward_name} · {room.room_number}</option>)}
          </select>
        </label>
        <label className="col-md-2">Bed number<input className="form-control" name="bed_number" defaultValue={selected?.bed_number} required /></label>
        <label className="col-md-3">Type<input className="form-control" name="bed_type" defaultValue={selected?.bed_type} required /></label>
        <label className="col-md-3">Daily charge<input className="form-control" name="daily_charge" type="number" step="0.01" min="0" defaultValue={selected?.daily_charge} required /></label>
      </div>
      <div><button className="btn btn-primary me-2" disabled={busy}>Save bed</button>
        <button className="btn btn-light" type="button" disabled={busy} onClick={() => setEditing(null)}>Cancel</button>
      </div>
    </form>}
    <div className="card table-responsive"><table className="table align-middle mb-0">
      <thead><tr><th>Ward</th><th>Room</th><th>Bed</th><th>Type</th><th>Status</th><th>Daily charge</th><th>Actions</th></tr></thead>
      <tbody>{beds.map(bed => <tr key={bed.bed_id}>
        <td>{bed.ward_name}</td><td>{bed.room_number}</td><td>{bed.bed_number}</td><td>{bed.bed_type}</td>
        <td>{bed.status}</td><td>{bed.daily_charge}</td>
        <td>{bed.status === 'AVAILABLE' && <>
          <button className="btn btn-sm btn-outline-primary me-2" disabled={busy} onClick={() => setEditing(bed)}>Edit</button>
          <button className="btn btn-sm btn-outline-danger" disabled={busy} onClick={() => {
            if (confirm('Remove bed ' + bed.bed_number + '?')) change(() => api.delete('/api/ipd/beds/' + bed.bed_id))
          }}>Remove</button>
        </>}</td>
      </tr>)}</tbody>
    </table></div>
  </div>
}
