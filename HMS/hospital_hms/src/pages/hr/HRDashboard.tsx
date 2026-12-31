import RoleDashboard from '@/components/RoleDashboard'

export default function HRDashboard() {
  return <RoleDashboard title="HR dashboard" section="Active departments"
    labels={{"departments":"All departments","active":"Active departments","vacant":"Without a department head"}}
    columns={{"department":"Department","code":"Code","building":"Building","floor":"Floor","head":"Department head"}} />
}
