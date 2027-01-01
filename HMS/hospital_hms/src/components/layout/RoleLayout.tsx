import { Outlet, Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuthStore, useUIStore } from '../../store'
import type { Role } from '../../types'
import React from 'react'

interface NavItem {
  label: string
  path: string
  icon: string
  badge?: number
}

interface SidebarSection {
  title: string
  items: NavItem[]
}

interface RoleLayoutProps {
  sections: SidebarSection[]
  accentColor?: string
}

// ─── Shared topbar used by all roles ─────────────────────────────────────────
function Topbar() {
  const { user, logout } = useAuthStore()
  const { notificationCount } = useUIStore()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const roleColors: Record<Role, string> = {
    admin: 'primary', doctor: 'success', patient: 'info',
    receptionist: 'warning', pharmacy: 'danger',
    accountant: 'secondary', lab: 'info', hr: 'dark', insurance: 'warning'
  }
  const color = user ? roleColors[user.role] : 'primary'

  return (
    <header className="navbar-header">
      <div className="page-container topbar-menu">
        <div className="d-flex align-items-center gap-2">
          <Link to="/" className="logo">
            <span className="logo-light">
              <span className="logo-lg"><img src="/assets/img/logo.svg" alt="logo" /></span>
              <span className="logo-sm"><img src="/assets/img/logo-small.svg" alt="logo" /></span>
            </span>
            <span className="logo-dark">
              <span className="logo-lg"><img src="/assets/img/logo-white.svg" alt="logo" /></span>
            </span>
          </Link>
          <a id="mobile_btn" className="mobile-btn" href="#sidebar">
            <i className="ti ti-menu-deep fs-24"></i>
          </a>
          <button className="sidenav-toggle-btn btn border-0 p-0 active" id="toggle_btn2">
            <i className="ti ti-arrow-right"></i>
          </button>
          <div className="me-auto d-lg-flex d-none align-items-center header-search">
            <div className="input-icon-start position-relative me-2">
              <span className="input-icon-addon"><i className="ti ti-search"></i></span>
              <input type="text" className="form-control shadow-sm" placeholder="Search..." />
              <span className="input-icon-addon text-dark shadow fs-18 d-inline-flex p-0 header-search-icon">
                <i className="ti ti-command"></i>
              </span>
            </div>
          </div>
        </div>

        <div className="d-flex align-items-center gap-2">
          {/* Mobile search */}
          <button className="topbar-link btn btn-icon d-lg-none" data-bs-toggle="modal" data-bs-target="#searchModal">
            <i className="ti ti-search fs-16"></i>
          </button>

          {/* Role badge */}
          <span className={`badge bg-soft-${color} text-${color} d-none d-sm-inline-flex align-items-center gap-1 px-3 py-2 fs-13`}>
            <i className="ti ti-shield-check"></i>
            {user?.designation}
          </span>

          {/* Dark mode */}
          <button className="topbar-link btn btn-icon d-none d-sm-flex" id="light-dark-mode">
            <i className="ti ti-moon fs-16"></i>
          </button>

          {/* Notifications */}
          {user && ['patient','doctor','pharmacy','lab'].includes(user.role) ? <Link aria-label="Notifications" className="topbar-link btn btn-icon" to={'/'+user.role+'/notifications'}><i className="ti ti-bell fs-16" /></Link> : <div className="dropdown">
            <button className="topbar-link btn btn-icon dropdown-toggle drop-arrow-none position-relative"
              data-bs-toggle="dropdown" data-bs-offset="0,24">
              <i className="ti ti-bell-check fs-16 animate-ring"></i>
              {notificationCount > 0 && <span className="notification-badge"></span>}
            </button>
            <div className="dropdown-menu p-0 dropdown-menu-end dropdown-menu-lg" style={{ minHeight: 200 }}>
              <div className="p-3 border-bottom d-flex justify-content-between align-items-center">
                <h6 className="mb-0 fw-semibold">Notifications</h6>
                <span className={`badge bg-${color}`}>{notificationCount} New</span>
              </div>
              <div className="p-3 text-center text-muted fs-13">
                <i className="ti ti-bell-off fs-24 d-block mb-2 opacity-50"></i>
                No new notifications
              </div>
              <div className="p-2 border-top text-center">
                <a href="#" className="text-primary fs-13 text-decoration-underline">View All</a>
              </div>
            </div>
          </div>}

          {/* User */}
          <div className="dropdown profile-dropdown d-flex align-items-center">
            <a href="#" onClick={(e)=>e.preventDefault()} className="topbar-link dropdown-toggle drop-arrow-none position-relative"
              data-bs-toggle="dropdown" data-bs-offset="0,22">
              <img src={user?.avatar || '/assets/img/users/user-01.jpg'} width="32" className="rounded-circle d-flex" alt="user" />
              <span className="online text-success">
                <i className="ti ti-circle-filled d-flex bg-white rounded-circle border border-white"></i>
              </span>
            </a>
            <div className="dropdown-menu dropdown-menu-end dropdown-menu-md p-2">
              <div className={`d-flex align-items-center bg-soft-${color} rounded-3 p-2 mb-2`}>
                <img src={user?.avatar || '/assets/img/users/user-01.jpg'} className="rounded-circle" width="40" height="40" alt="" />
                <div className="ms-2 overflow-hidden">
                  <p className="fw-semibold text-dark mb-0 text-truncate">{user?.name}</p>
                  <span className="d-block fs-12 text-muted">{user?.email}</span>
                </div>
              </div>
              {user && ['patient','doctor','pharmacy','lab'].includes(user.role) ? <Link className="dropdown-item" to={'/'+user.role+'/settings'}>Profile and preferences</Link> : <>
              <a href="#" className="dropdown-item"><i className="ti ti-user-circle me-2"></i>My Profile</a>
              <a href="#" className="dropdown-item"><i className="ti ti-settings me-2"></i>Settings</a></>}
              <div className="dropdown-divider"></div>
              <button onClick={handleLogout} className="dropdown-item text-danger border-0 bg-transparent w-100 text-start">
                <i className="ti ti-logout me-2"></i>Sign Out
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Search Modal */}
      <div className="modal fade" id="searchModal">
        <div className="modal-dialog modal-lg">
          <div className="modal-content bg-transparent">
            <div className="card shadow-none mb-0">
              <div className="px-3 py-2 d-flex align-items-center" id="search-top">
                <i className="ti ti-search fs-22"></i>
                <input type="search" className="form-control border-0" placeholder="Search..." />
                <button type="button" className="btn p-0" data-bs-dismiss="modal">
                  <i className="ti ti-x fs-22"></i>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}

// ─── Shared sidebar used by all roles ─────────────────────────────────────────
function Sidebar({ sections }: { sections: SidebarSection[] }) {
  const { user } = useAuthStore()

  return (
    <div className="sidebar" id="sidebar">
      <div className="sidebar-logo">
        <div>
          <Link to="/" className="logo logo-normal">
            <img src="/assets/img/logo.svg" alt="Logo" />
          </Link>
          <Link to="/" className="logo-small">
            <img src="/assets/img/logo-small.svg" alt="Logo" />
          </Link>
          <Link to="/" className="dark-logo">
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

      <div className="sidebar-inner" data-simplebar>
        {/* User info card */}
        <div className="p-3 mb-2">
          <div className="d-flex align-items-center gap-2 bg-light rounded-3 p-2">
            <img src={user?.avatar || '/assets/img/users/user-01.jpg'} className="rounded-circle flex-shrink-0" width="36" height="36" alt="" />
            <div className="overflow-hidden">
              <p className="fw-semibold text-dark mb-0 fs-13 text-truncate">{user?.name}</p>
              <span className="fs-12 text-muted">{user?.designation}</span>
            </div>
          </div>
        </div>

        <div id="sidebar-menu" className="sidebar-menu">
          <ul>
            {sections.map((section, si) => (
              <React.Fragment key={si}>
                <li className="menu-title"><span>{section.title}</span></li>
                <li>
                  <ul>
                    {section.items.map((item, ii) => (
                      <li key={item.path}>
                        <NavLink
                          to={item.path}
                          className={({ isActive }) => isActive ? 'active' : ''}
                        >
                          <i className={`ti ${item.icon}`}></i>
                          <span>{item.label}</span>
                          {item.badge !== undefined && item.badge > 0 && (
                            <span className="badge bg-danger ms-auto rounded-pill">{item.badge}</span>
                          )}
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                </li>
              </React.Fragment>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

// ─── Role Layout shell ────────────────────────────────────────────────────────
export default function RoleLayout({ sections }: RoleLayoutProps) {
  return (
    <div className="main-wrapper">
      <Topbar />
      <Sidebar sections={sections} />
      <div className="page-wrapper">
        <Outlet />
      </div>
    </div>
  )
}
