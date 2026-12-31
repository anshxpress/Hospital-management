import RoleDashboard from '@/components/RoleDashboard'

export default function InsuranceDashboard() {
  return <RoleDashboard title="Insurance dashboard" section="Policies by expiry date"
    labels={{"patients":"Assigned patients","policies":"Policies","expiring":"Expiring within 30 days"}}
    columns={{"patient":"Patient","provider":"Provider","expiry":"Expiry","status":"Status"}}
    action={["/insurance/patients","View patients"]}
    detail={["/insurance/patients/","patient_id"]} />
}
