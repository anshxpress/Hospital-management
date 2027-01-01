import VisitFeedback from './VisitFeedback'
import RoleDashboard from '@/components/RoleDashboard'

export default function PatientDashboard() {
  return <><RoleDashboard title="Patient dashboard" section="Upcoming appointments" action={["/patient/appointments/new","Book a visit"]}
    labels={{"profiles":"Linked patients","visits":"Upcoming visits","today":"Visits today"}}
    columns={{"patient":"Patient","doctor":"Doctor","date":"Date","time":"Time","status":"Status"}} /><VisitFeedback /></>
}
