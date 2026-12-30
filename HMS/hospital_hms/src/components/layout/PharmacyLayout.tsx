import RoleLayout from './RoleLayout'
const sections = [
  { title: 'Pharmacy', items: [
    { label: 'Dashboard', path: '/pharmacy/dashboard', icon: 'ti-layout-dashboard' },
    { label: 'Prescriptions', path: '/pharmacy/prescriptions', icon: 'ti-pill', badge: 4 },
    { label: 'Medicines', path: '/pharmacy/medicines', icon: 'ti-medicine-syrup' },
    { label: 'Stock', path: '/pharmacy/stock', icon: 'ti-package' },
    { label: 'Low Stock Alerts', path: '/pharmacy/alerts', icon: 'ti-alert-triangle', badge: 3 },
    { label: 'Dispense Log', path: '/pharmacy/dispense', icon: 'ti-clipboard-list' },
  ]},
  { title: 'Finance', items: [
    { label: 'Sales', path: '/pharmacy/sales', icon: 'ti-cash' },
    { label: 'Purchase Orders', path: '/pharmacy/orders', icon: 'ti-shopping-cart' },
  ]},
  { title: 'Account', items: [
    { label: 'Notifications', path: '/pharmacy/notifications', icon: 'ti-bell' },
    { label: 'Settings', path: '/pharmacy/settings', icon: 'ti-settings' },
  ]},
]
export default function PharmacyLayout() { return <RoleLayout sections={sections} /> }
