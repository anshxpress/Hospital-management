import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { otService } from '../../services/otService';

const OTForm = () => {
  const [formData, setFormData] = useState({
    ot_name: '',
    location: '',
    status: 'Available',
  });
  const [loading, setLoading] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const { id } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    if (id) {
      setIsEdit(true);
      fetchOTDetails(id);
    }
  }, [id]);

  const fetchOTDetails = async (otId: string) => {
    try {
      const response = await otService.getOTById(otId);
      if (response.success) {
        setFormData({
          ot_name: response.data.ot_name,
          location: response.data.location || '',
          status: response.data.status,
        });
      }
    } catch (err) {
      console.error("Error fetching OT details:", err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isEdit && id) {
        await otService.updateOT(id, formData);
      } else {
        await otService.createOT(formData);
      }
      navigate('/admin/ot');
    } catch (err) {
      console.error("Error saving OT:", err);
      alert("Failed to save OT");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="content">
      <div className="mb-4">
        <h4>{isEdit ? 'Edit Operating Theater' : 'Add New Operating Theater'}</h4>
        <p className="text-muted">{isEdit ? 'Update OT details.' : 'Register a new OT room in the system.'}</p>
      </div>

      <div className="card">
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label fw-medium">OT Name <span className="text-danger">*</span></label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="e.g. OT One / Cardiac Unit"
                  value={formData.ot_name}
                  onChange={(e) => setFormData({ ...formData, ot_name: e.target.value })}
                  required 
                />
              </div>
              <div className="col-md-6">
                <label className="form-label fw-medium">Location</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="e.g. 3rd Floor, West Wing"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                />
              </div>
              <div className="col-md-6">
                <label className="form-label fw-medium">Availability Status</label>
                <select 
                  className="form-select"
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                >
                  <option value="Available">Available</option>
                  <option value="Occupied">Occupied</option>
                  <option value="Maintenance">Maintenance</option>
                </select>
              </div>
            </div>

            <div className="d-flex gap-2 mt-4">
              <button 
                type="submit" 
                className="btn btn-primary d-flex align-items-center gap-2"
                disabled={loading}
              >
                {loading ? 'Saving...' : (isEdit ? <><i className="ti ti-check"></i> Update OT</> : <><i className="ti ti-plus"></i> Create OT</>)}
              </button>
              <button 
                type="button" 
                className="btn btn-soft-secondary"
                onClick={() => navigate('/admin/ot')}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default OTForm;
