import axios from '@/utils/axiosInstance'
import { useNavigate, useParams } from "react-router-dom";
import { useState, useEffect } from "react";

const CreatePatient = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = !!id;

  const [formData, setFormData] = useState<any>({
    full_name: "",
    gender: "",
    date_of_birth: "",
    age: "",
    blood_group: "",
    mobile: "",
    alternate_mobile: "",
    email: "",
    address_line1: "",
    address_line2: "",
    city_id: "",
    pincode: "",
    marital_status: "",
    emergency_contact_name: "",
    emergency_contact_phone: "",
    emergency_contact_relation: "",
    allergies: "",
    chronic_diseases: "",
    // profile_image: null,
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  useEffect(() => {
  if (isEdit) {
    axios
      .get(`/patients/viewpatient/${id}`)
      .then((res) => {
        const data = res.data;

        setFormData({
          full_name: data.full_name || "",
          gender: data.gender || "",
          date_of_birth: data.date_of_birth?.split("T")[0] || "",
          age: data.age ?? "",
          blood_group: data.blood_group || "",
          mobile: data.mobile || "",
          alternate_mobile: data.alternate_mobile || "",
          email: data.email || "",
          address_line1: data.address_line1 || "",
          address_line2: data.address_line2 || "",
          city_id: data.city_id || "",
          pincode: data.pincode || "",
          marital_status: data.marital_status || "",
          emergency_contact_name: data.emergency_contact_name || "",
          emergency_contact_phone: data.emergency_contact_phone || "",
          emergency_contact_relation: data.emergency_contact_relation || "",
          allergies: data.allergies || "",
          chronic_diseases: data.chronic_diseases || "",
        });
      })
      .catch((err) => console.error(err));
  }
}, [id]);

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const handleSubmit = async () => {
    if (saving) return
    if (!formData.full_name.trim() || !formData.mobile.trim()) {
      setError('Full name and mobile number are required.')
      return
    }
    setError('')
    setSaving(true)
    try {
      if (isEdit) await axios.put('/api/patients/' + id, formData)
      else await axios.post('/api/patients', formData)
      navigate(location.pathname.startsWith('/receptionist/') ? '/receptionist/patients' : '/admin/patients')
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to save patient.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="content">
      <h2 className="mb-3">
        {isEdit ? "Edit Patient" : "Create Patient"}
      </h2>

      <div className="card">
        <div className="card-body">

          <h5 className="mb-3">Patient Information</h5>

          <div className="row">
            <div className="col-md-6 mb-3">
              <label>Full Name *</label>
              <input
                name="full_name"
                value={formData.full_name}
                onChange={handleChange}
                className="form-control"
              />
            </div>

            <div className="col-md-6 mb-3">
              <label>Date of Birth</label>
              <input
                type="date"
                name="date_of_birth"
                value={formData.date_of_birth}
                onChange={handleChange}
                className="form-control"
              />
            </div>

            <div className="col-md-6 mb-3">
              <label>Gender</label>
              <select
                name="gender"
                value={formData.gender}
                onChange={handleChange}
                className="form-control"
              >
                <option value="">Select</option>
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="OTHER">Other</option>
              </select>
            </div>

            <div className="col-md-6 mb-3">
              <label>Age</label>
              <input
                name="age" type="number" min="0"
                value={formData.age}
                onChange={handleChange}
                className="form-control"
              />
            </div>

            <div className="col-md-6 mb-3">
              <label>Blood Group</label>
              <select
                name="blood_group"
                value={formData.blood_group}
                onChange={handleChange}
                className="form-control"
              >
                <option value="">Select</option>
                <option>A+</option><option>B+</option><option>O+</option><option>AB+</option>
                <option>A-</option><option>B-</option><option>O-</option><option>AB-</option>
              </select>
            </div>

            <div className="col-md-6 mb-3">
              <label>Marital Status</label>
              <select
                name="marital_status"
                value={formData.marital_status}
                onChange={handleChange}
                className="form-control"
              >
                <option value="">Select</option>
                <option>SINGLE</option>
                <option>MARRIED</option>
                <option>DIVORCED</option>
                <option>WIDOWED</option>
              </select>
            </div>
          </div>

          <hr />

          <h5 className="mb-3">Contact Information</h5>

          <div className="row">
            <div className="col-md-6 mb-3">
              <label>Mobile *</label>
              <input
                name="mobile"
                value={formData.mobile}
                onChange={handleChange}
                className="form-control"
              />
            </div>

            <div className="col-md-6 mb-3">
              <label>Alternate Mobile</label>
              <input
                name="alternate_mobile"
                value={formData.alternate_mobile}
                onChange={handleChange}
                className="form-control"
              />
            </div>

            <div className="col-md-6 mb-3">
              <label>Email</label>
              <input
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="form-control"
              />
            </div>
          </div>

          <hr />

          <h5 className="mb-3">Address Information</h5>

          <div className="row">
            <div className="col-md-6 mb-3">
              <label>Address Line 1</label>
              <input
                name="address_line1"
                value={formData.address_line1}
                onChange={handleChange}
                className="form-control"
              />
            </div>

            <div className="col-md-6 mb-3">
              <label>Address Line 2</label>
              <input
                name="address_line2"
                value={formData.address_line2}
                onChange={handleChange}
                className="form-control"
              />
            </div>

            <div className="col-md-6 mb-3">
              <label>City ID</label>
              <input
                name="city_id" type="number" min="1"
                value={formData.city_id}
                onChange={handleChange}
                className="form-control"
              />
            </div>

            <div className="col-md-6 mb-3">
              <label>Pincode</label>
              <input
                name="pincode"
                value={formData.pincode}
                onChange={handleChange}
                className="form-control"
              />
            </div>
          </div>

          <hr />

          <h5 className="mb-3">Emergency Contact</h5>

          <div className="row">
            <div className="col-md-6 mb-3">
              <label>Name</label>
              <input
                name="emergency_contact_name"
                value={formData.emergency_contact_name}
                onChange={handleChange}
                className="form-control"
              />
            </div>

            <div className="col-md-6 mb-3">
              <label>Phone</label>
              <input
                name="emergency_contact_phone"
                value={formData.emergency_contact_phone}
                onChange={handleChange}
                className="form-control"
              />
            </div>

            <div className="col-md-6 mb-3">
              <label>Relation</label>
              <input
                name="emergency_contact_relation"
                value={formData.emergency_contact_relation}
                onChange={handleChange}
                className="form-control"
              />
            </div>
          </div>

          <hr />

          <h5 className="mb-3">Medical Information</h5>

          <div className="row">
            <div className="col-md-6 mb-3">
              <label>Allergies</label>
              <textarea
                name="allergies"
                value={formData.allergies}
                onChange={handleChange}
                className="form-control"
              ></textarea>
            </div>

            <div className="col-md-6 mb-3">
              <label>Chronic Diseases</label>
              <textarea
                name="chronic_diseases"
                value={formData.chronic_diseases}
                onChange={handleChange}
                className="form-control"
              ></textarea>
            </div>
          </div>

          <div className="mt-3">
            {error && <p role="alert" className="text-danger">{error}</p>}
            <button disabled={saving} className="btn btn-primary" onClick={handleSubmit}>
              {isEdit ? "Update Patient" : "Create Patient"}
            </button>

            <button
              className="btn btn-secondary ms-2"
              onClick={() => navigate(location.pathname.startsWith("/receptionist/") ? "/receptionist/patients" : "/admin/patients")}
            >
              Cancel
            </button>
          </div>

        </div>
      </div>
    </div>
  );
};

export default CreatePatient;