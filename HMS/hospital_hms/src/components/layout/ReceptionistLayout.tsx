import RoleLayout from './RoleLayout'
const sections = [
  { title: 'Front Desk', items: [
    { label: 'Dashboard', path: '/receptionist/dashboard', icon: 'ti-layout-dashboard' },
    { label: 'Appointments', path: '/receptionist/appointments', icon: 'ti-calendar-check', badge: 8 },
    { label: 'New Appointment', path: '/receptionist/appointments/new', icon: 'ti-calendar-plus' },
    { label: 'Patients', path: '/receptionist/patients', icon: 'ti-user-heart' },
    { label: 'New Patient', path: '/receptionist/patients/create', icon: 'ti-user-plus' },
    { label: 'Check-In', path: '/receptionist/checkin', icon: 'ti-login' },
  ]},
  { title: 'Management', items: [
    { label: 'Doctors', path: '/receptionist/doctors', icon: 'ti-stethoscope' },
    { label: 'Messages', path: '/receptionist/messages', icon: 'ti-messages', badge: 2 },
  ]},
  { title: 'Account', items: [
    { label: 'Notifications', path: '/receptionist/notifications', icon: 'ti-bell' },
    { label: 'Settings', path: '/receptionist/settings', icon: 'ti-settings' },
  ]},
]
export default function ReceptionistLayout() { return <RoleLayout sections={sections} /> }
