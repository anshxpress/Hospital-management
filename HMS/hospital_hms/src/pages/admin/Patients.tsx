import { useEffect, useState } from "react";
import axios from '@/utils/axiosInstance'
import { useNavigate } from "react-router-dom";

import { useAuthStore } from '@/store'

const Patients = () => {
  const role = useAuthStore(s => s.user?.role)
  const admin = role === 'admin'
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [error, setError] = useState('')
  const [patients, setPatients] = useState<any[]>([]);
  const navigate = useNavigate();

  const fetchPatients = async () => {
    try {
      const res = await axios.get("/patients/allpatients");
      setPatients(res.data);
      setError('');
    } catch (err) {
      setError('Unable to complete this patient request.');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Deactivate this patient?')) return
    try {
      await axios.delete(`/patients/removepatient/${id}`);
      fetchPatients();
    } catch (err) {
      setError('Unable to complete this patient request.');
    }
  };

  useEffect(() => {
    fetchPatients();
  }, []);

  const filtered = patients.filter(row => [row.full_name, row.mobile, row.email, row.patient_id].some(value => String(value ?? "").toLowerCase().includes(search.toLowerCase())))
  const current = Math.min(page, Math.max(1, Math.ceil(filtered.length / 15)))
  return (
    <div className="content">
      {error && <div className="alert alert-danger">{error}</div>}
      
      {/* 🔥 TOP BAR */}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div>
          <h2>Patients List</h2>
          <span className="badge bg-primary">
            Total Patients : {patients.length}
          </span>
        </div>

        <div className="d-flex gap-2">
          <input
            type="text"
            placeholder="Search patient..." value={search} onChange={e => { setSearch(e.target.value); setPage(1) }}
            className="form-control w-25"
          />

          {admin && <button className="btn btn-primary" onClick={() => navigate("create")}>New patient</button>}
        </div>
      </div>

      <div className="d-flex gap-2 mb-3"><button className="btn btn-light" disabled={current === 1} onClick={() => setPage(current-1)}>Previous</button>Page {current}<button className="btn btn-light" disabled={current*15 >= filtered.length} onClick={() => setPage(current+1)}>Next</button></div>
      <div className="card">
        <div className="card-body">

          <table className="table table-bordered">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Phone</th>
                <th>City</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filtered.slice((current-1)*15, current*15).map((p) => (
                <tr key={p.patient_id}>
                  <td>{p.patient_id}</td>
                  <td>{p.full_name}</td>
                  <td>{p.mobile}</td>
                  <td>{p.city_id}</td>

                  <td>
                    <button className="btn btn-info btn-sm me-2" onClick={() => navigate(String(p.patient_id))}>View</button>
                    {admin && <>
                      <button className="btn btn-warning btn-sm me-2" onClick={() => navigate("edit/" + p.patient_id)}>Edit</button>
                      <button className="btn btn-danger btn-sm me-2" onClick={() => handleDelete(p.patient_id)}>Deactivate</button>
                    </>}
                    <button className="btn btn-secondary btn-sm" onClick={() => navigate(p.patient_id + "/insurance")}>Insurance</button>
                  </td>
                </tr>
              ))}
            </tbody>

          </table>

        </div>
      </div>
    </div>
  );
};

export default Patients;