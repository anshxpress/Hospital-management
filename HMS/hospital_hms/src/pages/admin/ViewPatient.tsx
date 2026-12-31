import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '@/utils/axiosInstance'
import { useAuthStore } from '@/store'

type PatientDetails = {
  patient_id: number
  full_name: string
  email: string
  mobile: string
  alternate_mobile?: string
  address_line1?: string
  address_line2?: string
  city_id?: number
  pincode?: string
  date_of_birth?: string
  age?: number
  gender?: string
  blood_group?: string
  marital_status?: string
  emergency_contact_name?: string
  emergency_contact_phone?: string
  emergency_contact_relation?: string
  allergies?: string
  chronic_diseases?: string
}

type Policy = { provider_name: string, policy_number: string, coverage_amount: string, expiry_date: string }

export default function ViewPatient() {
  const { id } = useParams()
  const role = useAuthStore(state => state.user?.role)
  const [patient, setPatient] = useState<PatientDetails>()
  const [policies, setPolicies] = useState<Policy[]>([])
  const [error, setError] = useState('')
  const [policyError, setPolicyError] = useState(false)
  const root = '/' + role + '/patients'

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    setPatient(undefined)
    setPolicies([])
    setPolicyError(false)
    setError('')
    api.get<{data: PatientDetails}>('/api/patients/' + id, { signal })
      .then(({ data }) => setPatient(data.data))
      .catch(() => { if (!signal.aborted) setError('Patient record unavailable.') })
    api.get<Policy[]>('/insurance/patient/' + id, { signal })
      .then(({ data }) => setPolicies(data))
      .catch(() => { if (!signal.aborted) setPolicyError(true) })
    return () => controller.abort()
  }, [id])

  if (!patient) return <div className="content"><Link to={root}>Patients</Link><p>{error || 'Loading patient…'}</p></div>

  return <div className="content">
    <Link to={root}>Back to patients</Link>
    <div className="card card-body mt-3">
      <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
        <div>
          <h2>{patient.full_name}</h2>
          <p className="text-muted mb-1">Patient #{patient.patient_id}</p>
          <span>{[patient.mobile, patient.alternate_mobile, patient.email].filter(Boolean).join(' · ')}</span>
        </div>
        <div className="d-flex gap-2">
          {role === 'doctor' && <>
            <Link className="btn btn-primary" to={'/doctor/records?patient='+id}>Medical records</Link>
            <Link className="btn btn-light" to={'/doctor/appointments?patient='+id}>Visits</Link>
            <Link className="btn btn-light" to={'/doctor/lab?patient='+id}>Lab results</Link>
          </>}
          {role === 'admin' && <Link className="btn btn-primary" to={'/admin/appointments/new?patient=' + id}>Book appointment</Link>}
          <Link className="btn btn-outline-primary" to="insurance">Add insurance</Link>
        </div>
      </div>
    </div>
    {role !== 'insurance' && <div className="row">
      <div className="col-lg-6">
        <div className="card card-body">
          <h5>Patient information</h5>
          <p>Date of birth · {patient.date_of_birth?.slice(0,10) || 'Unknown'}</p>
          <p>Age · {patient.age ?? 'Unknown'}</p>
          <p>Gender · {patient.gender || 'Unspecified'}</p>
          <p>Marital status · {patient.marital_status || 'Unspecified'}</p>
          <p>Address · {[patient.address_line1, patient.address_line2, patient.city_id, patient.pincode].filter(Boolean).join(', ') || 'Unrecorded'}</p>
        </div>
      </div>
      <div className="col-lg-6">
        <div className="card card-body">
          <h5>Clinical information</h5>
          <p>Blood group · {patient.blood_group || 'Unknown'}</p>
          <p>Allergies · {patient.allergies || 'Unrecorded'}</p>
          <p>Chronic conditions · {patient.chronic_diseases || 'Unrecorded'}</p>
          <h5>Emergency contact</h5>
          <p>{[patient.emergency_contact_name, patient.emergency_contact_relation, patient.emergency_contact_phone].filter(Boolean).join(' · ') || 'Unrecorded'}</p>
        </div>
      </div>
    </div>}
    <div className="card card-body">
      <h5>Insurance policies</h5>
      {policyError ? <p role="alert">Unable to load policies.</p> : !policies.length && <p>No policies recorded.</p>}
      {policies.map((policy, i) => <div key={i} className="border-top py-2">
        <strong>{policy.provider_name}</strong> · {policy.policy_number}
        <p className="mb-0">Coverage {policy.coverage_amount} · Expires {policy.expiry_date?.slice(0,10)}</p>
      </div>)}
    </div>
  </div>
}
