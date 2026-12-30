import RoleLayout from './RoleLayout'
const sections = [
  { title: 'Insurance', items: [
    { label:'Dashboard',      path:'/insurance/dashboard',  icon:'ti-layout-dashboard'  },
    { label:'Claims',         path:'/insurance/claims',     icon:'ti-file-check', badge:4 },
    { label:'New Claim',      path:'/insurance/claims/new', icon:'ti-circle-plus'       },
    { label:'Providers',      path:'/insurance/providers',  icon:'ti-building'          },
    { label:'Patients',       path:'/insurance/patients',   icon:'ti-user-heart'        },
    { label:'Policies',       path:'/insurance/policies',   icon:'ti-shield-check'      },
  ]},
  { title: 'Finance', items: [
    { label:'Settlements',    path:'/insurance/settlements',icon:'ti-credit-card'       },
    { label:'Invoices',       path:'/insurance/invoices',   icon:'ti-file-invoice'      },
  ]},
  { title: 'Reports', items: [
    { label:'Reports',        path:'/insurance/reports',    icon:'ti-report'            },
    { label:'Notifications',  path:'/insurance/notifications',icon:'ti-bell'            },
    { label:'Settings',       path:'/insurance/settings',   icon:'ti-settings'          },
  ]},
]
export default function InsuranceLayout() { return <RoleLayout sections={sections} /> }
