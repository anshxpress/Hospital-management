import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const Patients = () => {
  const [patients, setPatients] = useState<any[]>([]);
  const navigate = useNavigate();

  const fetchPatients = async () => {
    try {
      const res = await axios.get("http://localhost:4000/patients/allpatients");
      setPatients(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axios.delete(`http://localhost:4000/patients/removepatient/${id}`);
      fetchPatients();
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchPatients();
  }, []);

  return (
    <div className="content">
      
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
            placeholder="Search patient..."
            className="form-control w-25"
          />

          <button
            className="btn btn-primary"
            onClick={() => navigate("create")}
          >
            + New Patient
          </button>
        </div>
      </div>

      {/* 🔍 FILTER BAR */}
      <div className="d-flex justify-content-between mb-3">
        <input
          type="text"
          placeholder="Search"
          className="form-control w-25"
        />

        <div className="d-flex gap-2">
          <button className="btn btn-light">Filters</button>

          <select className="form-select">
            <option>Sort By : Recent</option>
            <option>Name</option>
          </select>
        </div>
      </div>

      {/* 📋 TABLE */}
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
              {patients.map((p) => (
                <tr key={p.patient_id}>
                  <td>{p.patient_id}</td>
                  <td>{p.full_name}</td>
                  <td>{p.mobile}</td>
                  <td>{p.city_id}</td>

                  <td>
                    <button
                      className="btn btn-info btn-sm me-2"
                      onClick={() => navigate(`/admin/patients/${p.patient_id}`)}
                    >
                      View
                    </button>

                    <button
                      className="btn btn-warning btn-sm me-2"
                      onClick={() => navigate(`edit/${p.patient_id}`)}
                    >
                      Edit
                    </button>

                    <button
                      className="btn btn-danger btn-sm me-2"
                      onClick={() => handleDelete(p.patient_id)}
                    >
                      Delete
                    </button>

                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => navigate(`/admin/patients/${p.patient_id}/insurance`)}
                    >
                      Insurance
                    </button>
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