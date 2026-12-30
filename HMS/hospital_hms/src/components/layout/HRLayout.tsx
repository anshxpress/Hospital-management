import RoleLayout from './RoleLayout'
const sections = [
  { title: 'HR Management', items: [
    { label:'Dashboard',       path:'/hr/dashboard',   icon:'ti-layout-dashboard'  },
    { label:'Staff Directory', path:'/hr/staff',       icon:'ti-users'             },
    { label:'Add Staff',       path:'/hr/staff/new',   icon:'ti-user-plus'         },
    { label:'Departments',     path:'/hr/departments', icon:'ti-building-bank'     },
    { label:'Attendance',      path:'/hr/attendance',  icon:'ti-user-check'        },
  ]},
  { title: 'Leave & Payroll', items: [
    { label:'Leave Requests',  path:'/hr/leaves',      icon:'ti-calendar-off', badge:3 },
    { label:'Leave Types',     path:'/hr/leave-types', icon:'ti-calendar'          },
    { label:'Holidays',        path:'/hr/holidays',    icon:'ti-home-exclamation'  },
    { label:'Payroll',         path:'/hr/payroll',     icon:'ti-coin'              },
  ]},
  { title: 'Reports', items: [
    { label:'HR Reports',      path:'/hr/reports',     icon:'ti-report'            },
    { label:'Notifications',   path:'/hr/notifications',icon:'ti-bell'             },
    { label:'Settings',        path:'/hr/settings',    icon:'ti-settings'          },
  ]},
]
export default function HRLayout() { return <RoleLayout sections={sections} /> }
