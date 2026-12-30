import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { otService } from '../../services/otService';

const OTList = () => {
  const [ots, setOts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchOTs = async () => {
    try {
      const response = await otService.getAllOTs();
      if (response.success) {
        setOts(response.data);
      }
    } catch (err) {
      console.error("Error fetching OTs:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm("Are you sure you want to delete this OT?")) {
      try {
        const response = await otService.deleteOT(id);
        if (response.success) {
          fetchOTs();
        } else {
          alert(response.message);
        }
      } catch (err: any) {
        alert(err.response?.data?.message || "Failed to delete OT");
      }
    }
  };

  useEffect(() => {
    fetchOTs();
  }, []);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Available': return 'bg-success';
      case 'Occupied': return 'bg-danger';
      case 'Maintenance': return 'bg-warning';
      default: return 'bg-secondary';
    }
  };

  return (
    <div className="content">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="mb-0">Operating Theaters</h4>
          <p className="text-muted fs-14">Manage hospital OT rooms and their availability.</p>
        </div>
        <button 
          className="btn btn-primary d-flex align-items-center gap-2"
          onClick={() => navigate('create')}
        >
          <i className="ti ti-plus"></i> New OT Room
        </button>
      </div>

      <div className="card">
        <div className="card-body p-0">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th className="ps-4">OT Name</th>
                  <th>Location</th>
                  <th>Status</th>
                  <th>Created At</th>
                  <th className="text-end pe-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={5} className="text-center py-5">Loading...</td></tr>
                ) : ots.length === 0 ? (
                  <tr><td colSpan={5} className="text-center py-5">No OT rooms found.</td></tr>
                ) : (
                  ots.map((ot) => (
                    <tr key={ot.ot_id}>
                      <td className="ps-4 fw-medium">{ot.ot_name}</td>
                      <td>{ot.location || 'N/A'}</td>
                      <td>
                        <span className={`badge ${getStatusBadge(ot.status)}`}>
                          {ot.status}
                        </span>
                      </td>
                      <td>{new Date(ot.created_at).toLocaleDateString()}</td>
                      <td className="text-end pe-4">
                        <div className="d-flex justify-content-end gap-2">
                          <button 
                            className="btn btn-soft-info btn-icon btn-sm"
                            onClick={() => navigate(`edit/${ot.ot_id}`)}
                            title="Edit"
                          >
                            <i className="ti ti-edit"></i>
                          </button>
                          <button 
                            className="btn btn-soft-danger btn-icon btn-sm"
                            onClick={() => handleDelete(ot.ot_id)}
                            title="Delete"
                          >
                            <i className="ti ti-trash"></i>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OTList;
