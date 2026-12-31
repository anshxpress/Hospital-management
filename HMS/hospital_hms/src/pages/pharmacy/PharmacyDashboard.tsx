import RoleDashboard from '@/components/RoleDashboard'

export default function PharmacyDashboard() {
  return <RoleDashboard title="Pharmacy dashboard" section="Low stock and expiry alerts"
    labels={{"medicines":"Active medicines","batches":"Batches","low":"Low stock batches","expiring":"Expired or due within 30 days"}}
    columns={{"medicine":"Medicine","batch":"Batch","remaining":"Remaining","expiry":"Expiry"}}
    action={["/pharmacy/stock","Manage stock"]} />
}
