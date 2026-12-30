import RoleLayout from './RoleLayout'
const adminSections = [
  { title: 'Main Menu', items: [
    { label: 'Dashboard', path: '/admin/dashboard', icon: 'ti-layout-dashboard' },
    { label: 'Calendar', path: '/admin/calendar', icon: 'ti-calendar' },
    { label: 'Messages', path: '/admin/messages', icon: 'ti-messages', badge: 3 },
  ]},
  { title: 'Clinic', items: [
    { label: 'Doctors', path: '/admin/doctors', icon: 'ti-user-plus' },
    { label: 'Patients', path: '/admin/patients', icon: 'ti-user-heart' },
    { label: 'Appointments', path: '/admin/appointments', icon: 'ti-calendar-check' },
    { label: 'Specializations', path: '/admin/specializations', icon: 'ti-user-shield' },
    { label: 'Services', path: '/admin/services', icon: 'ti-user-cog' },
    { label: 'Locations', path: '/admin/locations', icon: 'ti-map-pin' },
  ]},
  { title: 'IPD Management', items: [
    { label: 'Admissions', path: '/admin/ipd/admissions', icon: 'ti-hospital' },
    { label: 'Admit Patient', path: '/admin/ipd/admit', icon: 'ti-user-plus' },
    { label: 'Treatments', path: '/admin/ipd/treatments', icon: 'ti-stethoscope' },
    { label: 'Services', path: '/admin/ipd/services', icon: 'ti-clipboard-list' },
    { label: 'Discharges', path: '/admin/ipd/discharges', icon: 'ti-logout' },
    { label: 'Wards', path: '/admin/ipd/wards', icon: 'ti-building' },
    { label: 'Rooms', path: '/admin/ipd/rooms', icon: 'ti-door' },
    { label: 'Beds', path: '/admin/ipd/beds', icon: 'ti-bed' },
  ]},
  { title: 'Diagnostics & OT', items: [
    { label: 'OT Management', path: '/admin/ot', icon: 'ti-medical-cross' },
    { label: 'OT Equipments', path: '/admin/ot-equipments', icon: 'ti-tools' },
  ]},
  { title: 'HRM', items: [
    { label: 'Staffs', path: '/admin/staffs', icon: 'ti-users-group' },
    { label: 'Departments', path: '/admin/hrm/departments', icon: 'ti-building-bank' },
    { label: 'Attendance', path: '/admin/attendance', icon: 'ti-user-check' },
    { label: 'Leaves', path: '/admin/leaves', icon: 'ti-users-minus' },
    { label: 'Holidays', path: '/admin/holidays', icon: 'ti-home-exclamation' },
    { label: 'Payroll', path: '/admin/payroll', icon: 'ti-coin' },
  ]},
  { title: 'Finance', items: [
    { label: 'Invoices', path: '/admin/invoices', icon: 'ti-file-invoice' },
    { label: 'Payments', path: '/admin/payments', icon: 'ti-cards' },
    { label: 'Expenses', path: '/admin/expenses', icon: 'ti-credit-card' },
    { label: 'Transactions', path: '/admin/transactions', icon: 'ti-transition-right' },
  ]},
  { title: 'Administration', items: [
    { label: 'Users', path: '/admin/users', icon: 'ti-user' },
    { label: 'Roles & Permissions', path: '/admin/roles', icon: 'ti-shield-lock' },
    { label: 'Reports', path: '/admin/reports', icon: 'ti-report' },
    { label: 'Tickets', path: '/admin/tickets', icon: 'ti-ticket', badge: 2 },
    { label: 'Announcements', path: '/admin/announcements', icon: 'ti-speakerphone' },
  ]},
  { title: 'Settings', items: [
    { label: 'Profile Settings', path: '/admin/settings/profile', icon: 'ti-user-cog' },
    { label: 'System Settings', path: '/admin/settings/system', icon: 'ti-settings' },
  ]},
]
export default function AdminLayout() { return <RoleLayout sections={adminSections} /> }
