import RoleLayout from './RoleLayout'
const sections = [
  { title: 'Patient Portal', items: [
    { label: 'Dashboard', path: '/patient/dashboard', icon: 'ti-layout-dashboard' },
    { label: 'Appointments', path: '/patient/appointments', icon: 'ti-calendar-check' },
    { label: 'Book Appointment', path: '/patient/appointments/new', icon: 'ti-calendar-plus' },
    { label: 'My Doctors', path: '/patient/doctors', icon: 'ti-user-plus' },
    { label: 'Prescriptions', path: '/patient/prescriptions', icon: 'ti-pill' },
    { label: 'Lab Reports', path: '/patient/lab', icon: 'ti-microscope' },
    { label: 'Medical Records', path: '/patient/records', icon: 'ti-file-text' },
  ]},
  { title: 'Billing', items: [
    { label: 'Invoices', path: '/patient/invoices', icon: 'ti-file-invoice' },
    { label: 'Payments', path: '/patient/payments', icon: 'ti-credit-card' },
  ]},
  { title: 'Account', items: [
    { label: 'Notifications', path: '/patient/notifications', icon: 'ti-bell' },
    { label: 'Settings', path: '/patient/settings', icon: 'ti-settings' },
  ]},
]
export default function PatientLayout() { return <RoleLayout sections={sections} /> }
