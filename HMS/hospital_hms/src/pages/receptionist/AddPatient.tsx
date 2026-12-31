import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { patientService } from '../../services/patientService'

export default function AddPatient() {
  const navigate = useNavigate()
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    date_of_birth: '',
  })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await patientService.createPatient(formData)
      navigate('/receptionist/patients')
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to register patient')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="content pb-0">
      <div className="d-md-flex d-block align-items-center justify-content-between page-breadcrumb mb-4">
        <div className="my-auto mb-2">
          <h2 className="mb-1 fw-bold">Register New Patient</h2>
          <nav><ol className="breadcrumb mb-0">
            <li className="breadcrumb-item"><Link to="/receptionist/dashboard"><i className="ti ti-smart-home"></i></Link></li>
            <li className="breadcrumb-item"><Link to="/receptionist/patients">Patients</Link></li>
            <li className="breadcrumb-item active">New Registration</li>
          </ol></nav>
        </div>
      </div>

      <div className="row justify-content-center">
        <div className="col-lg-8">
          <div className="card border-0 shadow-sm">
            <div className="card-header bg-white border-bottom">
              <h5 className="card-title mb-0">Patient Information</h5>
            </div>
            <div className="card-body">
              <form onSubmit={handleSubmit}>
                <div className="row g-4">
                  <div className="col-md-12">
                    <label className="form-label fw-bold">Full Name</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      placeholder="Enter full name" 
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({...formData, name: e.target.value})}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-bold">Email Address</label>
                    <input 
                      type="email" 
                      className="form-control" 
                      placeholder="Enter email" 
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({...formData, email: e.target.value})}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-bold">Mobile Number</label>
                    <input 
                      type="tel" 
                      className="form-control" 
                      placeholder="Enter phone number" 
                      required
                      value={formData.phone}
                      onChange={(e) => setFormData({...formData, phone: e.target.value})}
                    />
                  </div>
                  <label className="col-md-6 form-label fw-bold">Date of birth
                    <input type="date" className="form-control" value={formData.date_of_birth}
                      onChange={e => setFormData({...formData, date_of_birth:e.target.value})} />
                  </label>
                  <div className="col-12 mt-4 text-end">
                    <button type="button" className="btn btn-white me-2" onClick={() => navigate(-1)}>Cancel</button>
                    <button type="submit" className="btn btn-primary px-4" disabled={loading}>
                      {loading ? 'Registering...' : 'Register Patient'}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
