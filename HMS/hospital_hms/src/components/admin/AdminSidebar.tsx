import { useState } from 'react'
import { NavLink, Link } from 'react-router-dom'
import { useAuthStore } from '../../store'

interface SubItem {
  label: string
  path: string
  external?: boolean
  badge?: string
  badgeClass?: string
}

interface SubItem2 {
  label: string
  path: string
  children?: SubItem[]
}

interface NavItem {
  label: string
  icon: string
  path?: string
  children?: (SubItem | SubItem2)[]
  badge?: string
  badgeClass?: string
}

interface SectionGroup {
  title: string
  items: NavItem[]
}

const menuConfig: SectionGroup[] = [
  {
    title: 'Main Menu',
    items: [
      {
        label: 'Dashboard', icon: 'ti-layout-dashboard',
        children: [
          { label: 'Admin Dashboard', path: '/admin/dashboard' },
          { label: 'Doctor Dashboard', path: '/doctor/dashboard' },
          { label: 'Patient Dashboard', path: '/patient/dashboard' },
        ],
      },
      {
        label: 'Applications', icon: 'ti-apps',
        children: [
          { label: 'Chat', path: '/admin/chat' },
          { label: 'Calendar', path: '/admin/calendar' },
          { label: 'Contacts', path: '/admin/contacts' },
          { label: 'Email', path: '/admin/email' },
          { label: 'To Do', path: '/admin/todo' },
        ],
      },
    ],
  },
  {
    title: 'Clinic',
    items: [
      {
        label: 'Doctors', icon: 'ti-user-plus',
        children: [
          { label: 'Doctors', path: '/admin/doctors' },
          { label: 'Doctor Details', path: '/admin/doctors/details' },
          { label: 'Add Doctor', path: '/admin/doctors/add' },
          { label: 'Doctor Schedule', path: '/admin/doctors/schedule' },
        ],
      },
      {
        label: 'Patients', icon: 'ti-user-heart',
        children: [
          { label: 'Patients', path: '/admin/patients' },
          { label: 'Patient Details', path: '/admin/patients/details' },
          { label: 'Create Patient', path: '/admin/patients/create' },
        ],
      },
      {
        label: 'Appointments', icon: 'ti-calendar-check',
        children: [
          { label: 'Appointments', path: '/admin/appointments' },
          { label: 'New Appointment', path: '/admin/appointments/new' },
          { label: 'Calendar', path: '/admin/appointments/calendar' },
        ],
      },
      { label: 'Locations', icon: 'ti-map-pin', path: '/admin/locations' },
      { label: 'Services', icon: 'ti-user-cog', path: '/admin/services' },
      { label: 'Specializations', icon: 'ti-user-shield', path: '/admin/specializations' },
      { label: 'Assets', icon: 'ti-asset', path: '/admin/assets' },
      { label: 'Activities', icon: 'ti-activity', path: '/admin/activities' },
      { label: 'Messages', icon: 'ti-messages', path: '/admin/messages' },
    ],
  },
  {
    title: 'HRM',
    items: [
      { label: 'Staffs', icon: 'ti-users-group', path: '/admin/staffs' },
      {  label: 'Departments', icon: 'ti-building-bank', path: '/admin/hrm/departments' },
      { label: 'Designation', icon: 'ti-user-cog', path: '/admin/designation' },
      { label: 'Attendance', icon: 'ti-user-check', path: '/admin/attendance' },
      {
        label: 'Leaves', icon: 'ti-users-minus',
        children: [
          { label: 'Leaves', path: '/admin/leaves' },
          { label: 'Leave Type', path: '/admin/leaves/types' },
        ],
      },
      { label: 'Holidays', icon: 'ti-home-exclamation', path: '/admin/holidays' },
      { label: 'Payroll', icon: 'ti-coin', path: '/admin/payroll' },
    ],
  },
  {
    title: 'Finance & Accounts',
    items: [
      {
        label: 'Expenses', icon: 'ti-credit-card',
        children: [
          { label: 'Expenses', path: '/admin/expenses' },
          { label: 'Expense Category', path: '/admin/expenses/category' },
        ],
      },
      { label: 'Income', icon: 'ti-coins', path: '/admin/income' },
      {
        label: 'Invoices', icon: 'ti-file-invoice',
        children: [
          { label: 'Invoices', path: '/admin/invoices' },
          { label: 'Invoice Details', path: '/admin/invoices/details' },
        ],
      },
      { label: 'Payments', icon: 'ti-cards', path: '/admin/payments' },
      { label: 'Transactions', icon: 'ti-transition-right', path: '/admin/transactions' },
    ],
  },
  {
    title: 'Administration',
    items: [
      {
        label: 'Users', icon: 'ti-user',
        children: [
          { label: 'Roles & Permissions', path: '/admin/roles' },
          { label: 'Delete Account Request', path: '/admin/users/delete-requests' },
        ],
      },
      {
        label: 'Reports', icon: 'ti-report',
        children: [
          { label: 'Income Report', path: '/admin/reports/income' },
          { label: 'Expense Report', path: '/admin/reports/expense' },
          { label: 'Profit & Loss', path: '/admin/reports/profit-loss' },
          { label: 'Appointment Report', path: '/admin/reports/appointments' },
          { label: 'Patient Report', path: '/admin/reports/patients' },
        ],
      },
    ],
  },
  {
    title: 'Support',
    items: [
      { label: 'Contact Messages', icon: 'ti-message-dots', path: '/admin/contact-messages' },
      { label: 'Tickets', icon: 'ti-ticket', path: '/admin/tickets' },
      { label: 'Announcements', icon: 'ti-speakerphone', path: '/admin/announcements' },
      { label: 'Newsletters', icon: 'ti-mail-bolt', path: '/admin/newsletters' },
    ],
  },
  {
    title: 'Settings',
    items: [
      {
        label: 'Account Settings', icon: 'ti-user-cog',
        children: [
          { label: 'Profile', path: '/admin/settings/profile' },
          { label: 'Security', path: '/admin/settings/security' },
          { label: 'Notifications', path: '/admin/settings/notifications' },
          { label: 'Integrations', path: '/admin/settings/integrations' },
        ],
      },
      {
        label: 'Website Settings', icon: 'ti-world-cog',
        children: [
          { label: 'Organization', path: '/admin/settings/organization' },
          { label: 'Localization', path: '/admin/settings/localization' },
          { label: 'SEO Setup', path: '/admin/settings/seo' },
          { label: 'Language', path: '/admin/settings/language' },
          { label: 'Preferences', path: '/admin/settings/preferences' },
        ],
      },
      {
        label: 'Clinic Settings', icon: 'ti-building-hospital',
        children: [
          { label: 'Appointment', path: '/admin/settings/appointment' },
          { label: 'Working Hours', path: '/admin/settings/working-hours' },
          { label: 'Cancellation Reason', path: '/admin/settings/cancellation' },
        ],
      },
      {
        label: 'Finance & Accounts', icon: 'ti-settings-dollar',
        children: [
          { label: 'Payment Methods', path: '/admin/settings/payment-methods' },
          { label: 'Bank Accounts', path: '/admin/settings/bank-accounts' },
          { label: 'Tax Rates', path: '/admin/settings/tax-rates' },
          { label: 'Currencies', path: '/admin/settings/currencies' },
        ],
      },
    ],
  },
]

interface SubMenuItemProps {
  item: SubItem
}

function SubMenuItem({ item }: SubMenuItemProps) {
  return (
    <li>
      {item.external ? (
        <a href={item.path} target="_blank" rel="noreferrer">
          {item.label}
          {item.badge && (
            <span className={`badge ms-2 badge-md rounded-2 fs-12 fw-medium ${item.badgeClass || 'bg-danger'}`}>
              {item.badge}
            </span>
          )}
        </a>
      ) : (
        <NavLink to={item.path}>
          {item.label}
          {item.badge && (
            <span className={`badge ms-2 badge-md rounded-2 fs-12 fw-medium ${item.badgeClass || 'bg-danger'}`}>
              {item.badge}
            </span>
          )}
        </NavLink>
      )}
    </li>
  )
}

interface NavMenuItemProps {
  item: NavItem
}

function NavMenuItem({ item }: NavMenuItemProps) {
  const [open, setOpen] = useState(false)

  if (!item.children) {
    return (
      <li>
        <NavLink to={item.path!} className={({ isActive }) => isActive ? 'active' : ''}>
          <i className={`ti ${item.icon}`}></i>
          <span>{item.label}</span>
        </NavLink>
      </li>
    )
  }

  return (
    <li className={`submenu ${open ? 'active subdrop' : ''}`}>
      <a
        href="javascript:void(0);"
        className={open ? 'active subdrop' : ''}
        onClick={() => setOpen(!open)}
      >
        <i className={`ti ${item.icon}`}></i>
        <span>{item.label}</span>
        <span className="menu-arrow"></span>
      </a>
      {open && (
        <ul>
          {item.children.map((child, idx) => (
            <SubMenuItem key={idx} item={child as SubItem} />
          ))}
        </ul>
      )}
    </li>
  )
}

export default function AdminSidebar() {
  const { logout } = useAuthStore()

  return (
    <div className="sidebar" id="sidebar">

      {/* Logo */}
      <div className="sidebar-logo">
        <div>
          <Link to="/admin/dashboard" className="logo logo-normal">
            <img src="/assets/img/logo.svg" alt="Logo" />
          </Link>
          <Link to="/admin/dashboard" className="logo-small">
            <img src="/assets/img/logo-small.svg" alt="Logo" />
          </Link>
          <Link to="/admin/dashboard" className="dark-logo">
            <img src="/assets/img/logo-white.svg" alt="Logo" />
          </Link>
        </div>
        <button className="sidenav-toggle-btn btn border-0 p-0 active" id="toggle_btn">
          <i className="ti ti-arrow-left text-body"></i>
        </button>
        <button className="sidebar-close">
          <i className="ti ti-x align-middle"></i>
        </button>
      </div>

      {/* Sidenav Inner */}
      <div className="sidebar-inner" data-simplebar>
        <div id="sidebar-menu" className="sidebar-menu">

          {/* Clinic Switcher */}
          <div className="sidebar-top shadow-sm p-2 rounded-1 mb-3 dropend">
            <a
              href="javascript:void(0);"
              className="drop-arrow-none"
              data-bs-toggle="dropdown"
              data-bs-auto-close="outside"
              data-bs-offset="0,22"
              aria-haspopup="false"
              aria-expanded="false"
            >
              <div className="d-flex justify-content-between align-items-center">
                <div className="d-flex align-items-center">
                  <span className="avatar rounded-circle flex-shrink-0 p-2">
                    <img src="/assets/img/icons/trustcare.svg" alt="clinic" />
                  </span>
                  <div className="ms-2">
                    <h6 className="fs-14 fw-semibold mb-0">Trustcare Clinic</h6>
                    <p className="fs-13 mb-0">Las Vegas</p>
                  </div>
                </div>
                <i className="ti ti-arrows-transfer-up"></i>
              </div>
            </a>
            <div className="dropdown-menu dropdown-menu-lg">
              <div className="p-2">
                {[
                  { icon: 'clinic-01.svg', name: 'CureWell Medical Hub', city: 'Ohio' },
                  { icon: 'clinic-02.svg', name: 'Trustcare Clinic', city: 'Las Vegas' },
                  { icon: 'clinic-03.svg', name: 'NovaCare Medical', city: 'Washington' },
                  { icon: 'clinic-04.svg', name: 'Greeny Medical Clinic', city: 'Illinois' },
                ].map((c, i) => (
                  <label key={i} className="dropdown-item d-flex align-items-center justify-content-between p-1">
                    <span className="d-flex align-items-center">
                      <span className="me-2"><img src={`/assets/img/icons/${c.icon}`} alt="" /></span>
                      <span className="fw-semibold text-dark">
                        {c.name}
                        <small className="d-block text-muted fw-normal fs-13">{c.city}</small>
                      </span>
                    </span>
                    <input className="form-check-input m-0 me-2" type="checkbox" />
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Menu Sections */}
          <ul>
            {menuConfig.map((section, si) => (
              <>
                <li key={`title-${si}`} className="menu-title"><span>{section.title}</span></li>
                <li key={`items-${si}`}>
                  <ul>
                    {section.items.map((item, ii) => (
                      <NavMenuItem key={ii} item={item} />
                    ))}
                  </ul>
                </li>
              </>
            ))}
          </ul>
        </div>

        {/* Sidebar Footer */}
        <div className="sidebar-footer border-top mt-3">
          <div className="trial-item mt-0 p-3 text-center">
            <div className="trial-item-icon rounded-4 mb-3 p-2 text-center shadow-sm d-inline-flex">
              <img src="/assets/img/icons/sidebar-icon.svg" alt="img" />
            </div>
            <div>
              <h6 className="fs-14 fw-semibold mb-1">Upgrade To Pro</h6>
              <p className="fs-13 mb-0">Check 1 min video and begin using Hashedbit Innovations like a pro</p>
            </div>
            <a href="javascript:void(0);" className="close-icon shadow-sm">
              <i className="ti ti-x"></i>
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
