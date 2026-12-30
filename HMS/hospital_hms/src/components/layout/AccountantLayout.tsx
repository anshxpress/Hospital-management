import RoleLayout from './RoleLayout'
const sections = [
  { title: 'Finance', items: [
    { label:'Dashboard',         path:'/accountant/dashboard',    icon:'ti-layout-dashboard' },
    { label:'Invoices',          path:'/accountant/invoices',     icon:'ti-file-invoice', badge:5 },
    { label:'Create Invoice',    path:'/accountant/invoices/new', icon:'ti-circle-plus'  },
    { label:'Payments',          path:'/accountant/payments',     icon:'ti-credit-card'  },
    { label:'Expenses',          path:'/accountant/expenses',     icon:'ti-cash'         },
    { label:'Transactions',      path:'/accountant/transactions', icon:'ti-arrows-exchange' },
  ]},
  { title: 'Payroll', items: [
    { label:'Staff Payroll',     path:'/accountant/payroll',      icon:'ti-coin'         },
    { label:'Salary Slips',      path:'/accountant/salary-slips', icon:'ti-file-text'    },
  ]},
  { title: 'Reports', items: [
    { label:'Financial Reports', path:'/accountant/reports',      icon:'ti-report'       },
    { label:'Tax Statements',    path:'/accountant/tax',          icon:'ti-building-bank'},
    { label:'Notifications',     path:'/accountant/notifications',icon:'ti-bell'         },
    { label:'Settings',          path:'/accountant/settings',     icon:'ti-settings'     },
  ]},
]
export default function AccountantLayout() { return <RoleLayout sections={sections} /> }
