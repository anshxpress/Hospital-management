import RoleLayout from './RoleLayout'
const sections = [
  { title: 'Main Menu', items: [
    { label: 'Dashboard', path: '/doctor/dashboard', icon: 'ti-layout-dashboard' },
    { label: 'Appointments', path: '/doctor/appointments', icon: 'ti-calendar-check', badge: 5 },
    { label: 'My Patients', path: '/doctor/patients', icon: 'ti-user-heart' },
    { label: 'Prescriptions', path: '/doctor/prescriptions', icon: 'ti-pill' },
    { label: 'Schedule', path: '/doctor/schedule', icon: 'ti-clock' },
    { label: 'Leaves', path: '/doctor/leaves', icon: 'ti-calendar-off' },
  ]},
  { title: 'Medical', items: [
    { label: 'Medical Records', path: '/doctor/records', icon: 'ti-file-text' },
    { label: 'Lab Reports', path: '/doctor/lab', icon: 'ti-microscope' },
  ]},
  { title: 'Account', items: [
    { label: 'Reviews', path: '/doctor/reviews', icon: 'ti-star' },
    { label: 'Notifications', path: '/doctor/notifications', icon: 'ti-bell' },
    { label: 'Settings', path: '/doctor/settings', icon: 'ti-settings' },
  ]},
]
export default function DoctorLayout() { return <RoleLayout sections={sections} /> }
