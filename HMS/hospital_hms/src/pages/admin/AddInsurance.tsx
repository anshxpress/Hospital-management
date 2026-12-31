import { useNavigate, useParams } from "react-router-dom";
import { useState } from "react";
import axios from '@/utils/axiosInstance'

const AddInsurance = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  const [formData, setFormData] = useState<any>({
    patient_id: id,
    provider_name: "",
    policy_number: "",
    coverage_amount: "",
    expiry_date: ""
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async () => {
    try {
      await axios.post("/insurance/add", formData);

      alert("Insurance Added Successfully ✅");

      // 🔥 redirect back to patient view page
      navigate("..", { relative: "path" });

    } catch (err) {
      console.error(err);
      alert("Error adding insurance ❌");
    }
  };

  return (
    <div className="content">
      <h2>Add Insurance</h2>

      <div className="card">
        <div className="card-body">

          <div className="mb-3">
            <label>Provider Name</label>
            <input
              name="provider_name"
              value={formData.provider_name}
              onChange={handleChange}
              className="form-control"
            />
          </div>

          <div className="mb-3">
            <label>Policy Number</label>
            <input
              name="policy_number"
              value={formData.policy_number}
              onChange={handleChange}
              className="form-control"
            />
          </div>

          <div className="mb-3">
            <label>Coverage Amount</label>
            <input
              name="coverage_amount"
              value={formData.coverage_amount}
              onChange={handleChange}
              className="form-control"
            />
          </div>

          <div className="mb-3">
            <label>Expiry Date</label>
            <input
              type="date"
              name="expiry_date"
              value={formData.expiry_date}
              onChange={handleChange}
              className="form-control"
            />
          </div>

          <button className="btn btn-primary" onClick={handleSubmit}>
            Save
          </button>

          <button
            className="btn btn-secondary ms-2"
            onClick={() => navigate("..", { relative: "path" })}
          >
            Cancel
          </button>

        </div>
      </div>
    </div>
  );
};

export default AddInsurance;