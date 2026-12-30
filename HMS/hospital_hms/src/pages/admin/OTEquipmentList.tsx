import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { otEquipmentService } from '../../services/otEquipmentService';

const OTEquipmentList = () => {
  const [equipments, setEquipments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchEquipments = async () => {
    try {
      const response = await otEquipmentService.getAllEquipments();
      if (response.success) {
        setEquipments(response.data);
      }
    } catch (err) {
      console.error("Error fetching equipments:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm("Are you sure you want to delete this equipment?")) {
      try {
        const response = await otEquipmentService.deleteEquipment(id);
        if (response.success) {
          fetchEquipments();
        }
      } catch (err) {
        console.error("Error deleting equipment:", err);
        alert("Failed to delete equipment");
      }
    }
  };

  useEffect(() => {
    fetchEquipments();
  }, []);

  const getConditionBadge = (condition: string) => {
    switch (condition) {
      case 'Good': return 'bg-success';
      case 'Repair Required': return 'bg-warning';
      case 'Broken': return 'bg-danger';
      default: return 'bg-secondary';
    }
  };

  return (
    <div className="content">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="mb-0">OT Equipments</h4>
          <p className="text-muted fs-14">Track and managing operating theater inventory.</p>
        </div>
        <button 
          className="btn btn-primary d-flex align-items-center gap-2"
          onClick={() => navigate('create')}
        >
          <i className="ti ti-plus"></i> New Equipment
        </button>
      </div>

      <div className="card">
        <div className="card-body p-0">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th className="ps-4">Equipment Name</th>
                  <th>Assigned OT</th>
                  <th>Condition</th>
                  <th>Status</th>
                  <th className="text-end pe-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={5} className="text-center py-5">Loading...</td></tr>
                ) : equipments.length === 0 ? (
                  <tr><td colSpan={5} className="text-center py-5">No equipments found.</td></tr>
                ) : (
                  equipments.map((eq) => (
                    <tr key={eq.equipment_id}>
                      <td className="ps-4 fw-medium">{eq.equipment_name}</td>
                      <td>{eq.ot_name || <span className="text-muted italic">Unassigned</span>}</td>
                      <td>
                        <span className={`badge ${getConditionBadge(eq.ot_condition)}`}>
                          {eq.ot_condition}
                        </span>
                      </td>
                      <td>
                        <span className={`badge bg-soft-info text-info`}>
                          {eq.status}
                        </span>
                      </td>
                      <td className="text-end pe-4">
                        <div className="d-flex justify-content-end gap-2">
                          <button 
                            className="btn btn-soft-info btn-icon btn-sm"
                            onClick={() => navigate(`edit/${eq.equipment_id}`)}
                            title="Edit"
                          >
                            <i className="ti ti-edit"></i>
                          </button>
                          <button 
                            className="btn btn-soft-danger btn-icon btn-sm"
                            onClick={() => handleDelete(eq.equipment_id)}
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

export default OTEquipmentList;
