import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";

const ViewPatient = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [patient, setPatient] = useState<any>(null);
  const [insurance, setInsurance] = useState<any>(null);

  const fetchPatient = async () => {
    try {
      const res = await axios.get(
        `http://localhost:4000/patients/viewpatient/${id}`    // ✅ FIXED
      );
      setPatient(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchPatient();

    axios
      .get(`http://localhost:4000/insurance/patient/${id}`)
      .then((res) => {
        setInsurance(res.data[0]); // ✅ FIXED
      })
      .catch((err) => console.error(err));

  }, [id]);

  if (!patient) return <p>No Data Found / Loading...</p>; // ✅ FIXED

  return (
    <div className="content">
      {/* 🔙 Back */}
      <button className="btn btn-link mb-3" onClick={() => navigate(-1)}>
        ← Patients
      </button>

      {/* 🧑 HEADER CARD */}
      <div className="card mb-4 p-3">
        <div className="d-flex align-items-center justify-content-between">

          <div className="d-flex align-items-center">
            <img
              src="https://randomuser.me/api/portraits/men/75.jpg"
              alt="profile"
              style={{
                width: "80px",
                height: "80px",
                borderRadius: "10px",
                marginRight: "20px"
              }}
            />

            <div>
              <h4>{patient.full_name}</h4>
              <p className="mb-1">{patient.address_line1}</p>
              <p className="mb-1">
                📞 {patient.mobile} | 📧 {patient.email}
              </p>
              <p className="mb-0">📍 {patient.city_id}</p>
            </div>
          </div>

          <div>
            <button className="btn btn-primary">
              Book Appointment
            </button>
          </div>

        </div>
      </div>

      <div className="row">

        <div className="col-md-6">
          <div className="card p-3 mb-3">
            <h5>About</h5>
            <hr />

            <p><strong>DOB:</strong> {patient.date_of_birth}</p>
            <p><strong>Age:</strong> {patient.age}</p>
            <p><strong>Gender:</strong> {patient.gender}</p>
            <p><strong>Blood Group:</strong> {patient.blood_group}</p>
            <p><strong>Marital Status:</strong> {patient.marital_status}</p>
          </div>

          <div className="card p-3">
            <h5>Address</h5>
            <hr />

            <p>{patient.address_line1}</p>
            <p>{patient.address_line2}</p>
            <p>{patient.city_id} - {patient.pincode}</p>
          </div>
        </div>

        <div className="col-md-6">
          <div className="card p-3 mb-3">
            <h5>Contact</h5>
            <hr />

            <p><strong>Mobile:</strong> {patient.mobile}</p>
            <p><strong>Alternate:</strong> {patient.alternate_mobile}</p>
            <p><strong>Email:</strong> {patient.email}</p>
          </div>

          <div className="card p-3 mb-3">
            <h5>Emergency Contact</h5>
            <hr />

            <p><strong>Name:</strong> {patient.emergency_contact_name}</p>
            <p><strong>Phone:</strong> {patient.emergency_contact_phone}</p>
            <p><strong>Relation:</strong> {patient.emergency_contact_relation}</p>
          </div>

          <div className="card p-3">
            <h5>Medical Info</h5>
            <hr />

            <p><strong>Allergies:</strong> {patient.allergies}</p>
            <p><strong>Chronic Diseases:</strong> {patient.chronic_diseases}</p>
          </div>
        </div>

        {/* ✅ Insurance */}
        <div className="card p-3 mt-3">
          <h5>Insurance Details</h5>
          <hr />

          {insurance ? (
            <>
              <p><strong>Provider:</strong> {insurance.provider_name}</p>
              <p><strong>Policy No:</strong> {insurance.policy_number}</p>
              <p><strong>Coverage:</strong> {insurance.coverage_amount}</p>
              <p><strong>Expiry:</strong> {insurance.expiry_date}</p>
            </>
          ) : (
            <p className="text-muted">No Insurance Available</p>
          )}
        </div>

      </div>
    </div>
  );
};

export default ViewPatient;