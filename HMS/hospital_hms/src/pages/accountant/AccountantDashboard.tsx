import RoleDashboard from '@/components/RoleDashboard'

export default function AccountantDashboard() {
  return <RoleDashboard title="Accounting dashboard" section="Recent invoices"
    labels={{"invoices":"Invoices","paid":"Paid","unpaid":"Outstanding","review":"Historical review"}}
    columns={{"invoice":"Invoice","patient":"Patient","date":"Date","amount":"Net (Rs.)","status":"Status"}}
    action={["/accountant/invoices","View invoices"]}
    detail={["/accountant/invoices/","id"]} />
}
