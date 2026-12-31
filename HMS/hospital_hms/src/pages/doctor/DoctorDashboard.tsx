import RoleDashboard from '@/components/RoleDashboard'

export default function DoctorDashboard() {
  return <RoleDashboard title="Doctor dashboard" section="Assigned patients and their next hospital visit"
    labels={{"patients":"Assigned patients","visits":"Upcoming visits","today":"Visits today"}}
    columns={{"patient":"Patient","next_visit":"Next visit with you"}}
    action={["/doctor/appointments","Open appointments"]}
    detail={["/doctor/patients/","patient_id"]} />
}
