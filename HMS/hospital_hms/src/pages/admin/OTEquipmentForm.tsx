import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { otEquipmentService } from '../../services/otEquipmentService';
import { otService } from '../../services/otService';

const OTEquipmentForm = () => {
  const [formData, setFormData] = useState({
    equipment_name: '',
    ot_id: '' as string | number,
    ot_condition: 'Good',
    status: 'Available',
  });
  const [ots, setOts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const { id } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    fetchOTs();
    if (id) {
      setIsEdit(true);
      fetchEquipmentDetails(id);
    }
  }, [id]);

  const fetchOTs = async () => {
    try {
      const response = await otService.getAllOTs();
      if (response.success) {
        setOts(response.data);
      }
    } catch (err) {
      console.error("Error fetching OTs:", err);
    }
  };

  const fetchEquipmentDetails = async (eqId: string) => {
    try {
      const response = await otEquipmentService.getEquipmentById(eqId);
      if (response.success) {
        setFormData({
          equipment_name: response.data.equipment_name,
          ot_id: response.data.ot_id || '',
          ot_condition: response.data.ot_condition,
          status: response.data.status,
        });
      }
    } catch (err) {
      console.error("Error fetching equipment details:", err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const dataToSubmit = {
        ...formData,
        ot_id: formData.ot_id === '' ? null : Number(formData.ot_id)
      };
      
      if (isEdit && id) {
        await otEquipmentService.updateEquipment(id, dataToSubmit);
      } else {
        await otEquipmentService.createEquipment(dataToSubmit);
      }
      navigate('/admin/ot-equipments');
    } catch (err) {
      console.error("Error saving equipment:", err);
      alert("Failed to save equipment");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="content">
      <div className="mb-4">
        <h4>{isEdit ? 'Edit OT Equipment' : 'Add New OT Equipment'}</h4>
        <p className="text-muted">{isEdit ? 'Update equipment details.' : 'Register new equipment in the inventory.'}</p>
      </div>

      <div className="card">
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label fw-medium">Equipment Name <span className="text-danger">*</span></label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="e.g. Surgical Laser"
                  value={formData.equipment_name}
                  onChange={(e) => setFormData({ ...formData, equipment_name: e.target.value })}
                  required 
                />
              </div>
              <div className="col-md-6">
                <label className="form-label fw-medium">Assign to OT</label>
                <select 
                  className="form-select"
                  value={formData.ot_id}
                  onChange={(e) => setFormData({ ...formData, ot_id: e.target.value })}
                >
                  <option value="">Unassigned</option>
                  {ots.map((ot) => (
                    <option key={ot.ot_id} value={ot.ot_id}>{ot.ot_name}</option>
                  ))}
                </select>
              </div>
              <div className="col-md-6">
                <label className="form-label fw-medium">Condition</label>
                <select 
                  className="form-select"
                  value={formData.ot_condition}
                  onChange={(e) => setFormData({ ...formData, ot_condition: e.target.value })}
                >
                  <option value="Good">Good</option>
                  <option value="Repair Required">Repair Required</option>
                  <option value="Broken">Broken</option>
                </select>
              </div>
              <div className="col-md-6">
                <label className="form-label fw-medium">Availability Status</label>
                <select 
                  className="form-select"
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                >
                  <option value="Available">Available</option>
                  <option value="In Use">In Use</option>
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
                {loading ? 'Saving...' : (isEdit ? <><i className="ti ti-check"></i> Update Equipment</> : <><i className="ti ti-plus"></i> Create Equipment</>)}
              </button>
              <button 
                type="button" 
                className="btn btn-soft-secondary"
                onClick={() => navigate('/admin/ot-equipments')}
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

export default OTEquipmentForm;
