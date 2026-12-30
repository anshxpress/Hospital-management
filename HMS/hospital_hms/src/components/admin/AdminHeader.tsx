import { Link } from 'react-router-dom'
import { useAuthStore } from '../../store'

export default function AdminHeader() {
  const { user, logout } = useAuthStore()

  return (
    <header className="navbar-header">
      <div className="page-container topbar-menu">
        <div className="d-flex align-items-center gap-2">

          {/* Logo (topbar) */}
          <Link to="/admin/dashboard" className="logo">
            <span className="logo-light">
              <span className="logo-lg"><img src="/assets/img/logo.svg" alt="logo" /></span>
              <span className="logo-sm"><img src="/assets/img/logo-small.svg" alt="small logo" /></span>
            </span>
            <span className="logo-dark">
              <span className="logo-lg"><img src="/assets/img/logo-white.svg" alt="dark logo" /></span>
            </span>
          </Link>

          {/* Mobile Sidebar Button */}
          <a id="mobile_btn" className="mobile-btn" href="#sidebar">
            <i className="ti ti-menu-deep fs-24"></i>
          </a>

          {/* Desktop Sidebar Toggle */}
          <button className="sidenav-toggle-btn btn border-0 p-0 active" id="toggle_btn2">
            <i className="ti ti-arrow-right"></i>
          </button>

          {/* Search (Desktop) */}
          <div className="me-auto d-flex align-items-center header-search d-lg-flex d-none">
            <div className="input-icon-start position-relative me-2">
              <span className="input-icon-addon">
                <i className="ti ti-search"></i>
              </span>
              <input type="text" className="form-control shadow-sm" placeholder="Search" />
              <span className="input-icon-addon text-dark shadow fs-18 d-inline-flex p-0 header-search-icon">
                <i className="ti ti-command"></i>
              </span>
            </div>
          </div>

        </div>

        <div className="d-flex align-items-center">

          {/* Mobile Search */}
          <div className="header-item d-flex d-lg-none me-2">
            <button className="topbar-link btn btn-icon" data-bs-toggle="modal" data-bs-target="#searchModal" type="button">
              <i className="ti ti-search fs-16"></i>
            </button>
          </div>

          {/* AI Assistance */}
          <a href="javascript:void(0);" className="btn btn-liner-gradient me-3 d-lg-flex d-none">
            AI Assistance<i className="ti ti-chart-bubble-filled ms-1"></i>
          </a>

          {/* New Appointment */}
          <div className="header-item">
            <div className="dropdown me-2">
              <Link to="/admin/appointments/new" className="btn topbar-link">
                <i className="ti ti-calendar-due"></i>
              </Link>
            </div>
          </div>

          {/* Settings */}
          <div className="header-item">
            <div className="dropdown me-2">
              <Link to="/admin/settings/profile" className="btn topbar-link">
                <i className="ti ti-settings-2"></i>
              </Link>
            </div>
          </div>

          {/* Light/Dark Mode */}
          <div className="header-item d-none d-sm-flex me-2">
            <button className="topbar-link btn btn-icon" id="light-dark-mode" type="button">
              <i className="ti ti-moon fs-16"></i>
            </button>
          </div>

          {/* Notifications */}
          <div className="header-item">
            <div className="dropdown me-3">
              <button
                className="topbar-link btn btn-icon dropdown-toggle drop-arrow-none"
                data-bs-toggle="dropdown"
                data-bs-offset="0,24"
                type="button"
                aria-haspopup="false"
                aria-expanded="false"
              >
                <i className="ti ti-bell-check fs-16 animate-ring"></i>
                <span className="notification-badge"></span>
              </button>

              <div className="dropdown-menu p-0 dropdown-menu-end dropdown-menu-lg" style={{ minHeight: 300 }}>
                <div className="p-2 border-bottom">
                  <div className="row align-items-center">
                    <div className="col">
                      <h6 className="m-0 fs-16 fw-semibold">Notifications</h6>
                    </div>
                  </div>
                </div>

                <div className="notification-body position-relative z-2 rounded-0" data-simplebar>
                  {[
                    { img: 'doctor-01.jpg', name: 'Dr. Smith', msg: 'updated the surgery schedule.', time: '4 min ago', id: 1 },
                    { img: 'doctor-06.jpg', name: 'Dr. Patel', msg: 'completed a follow-up report for patient Emily.', time: '8 min ago', id: 2 },
                    { img: 'doctor-02.jpg', name: 'Emily', msg: 'booked an appointment with Dr. Patel for April 15.', time: '15 min ago', id: 3 },
                    { img: 'doctor-07.jpg', name: 'Amelia', msg: 'completed the pre-visit health questionnaire.', time: '20 min ago', id: 4 },
                  ].map((n) => (
                    <div key={n.id} className="dropdown-item notification-item py-3 text-wrap border-bottom">
                      <div className="d-flex">
                        <div className="me-2 position-relative flex-shrink-0">
                          <img src={`/assets/img/doctors/${n.img}`} className="avatar-md rounded-circle" alt="" />
                        </div>
                        <div className="flex-grow-1">
                          <p className="mb-0 fw-medium text-dark">{n.name}</p>
                          <p className="mb-1 text-wrap">{n.msg}</p>
                          <div className="d-flex justify-content-between align-items-center">
                            <span className="fs-12"><i className="ti ti-clock me-1"></i>{n.time}</span>
                            <div className="notification-action d-flex align-items-center float-end gap-2">
                              <a href="javascript:void(0);" className="notification-read rounded-circle bg-danger"></a>
                              <button className="btn rounded-circle p-0">
                                <i className="ti ti-x"></i>
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="p-2 rounded-bottom border-top text-center">
                  <Link to="/admin/notifications" className="text-center text-decoration-underline fs-14 mb-0">
                    View All Notifications
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* User Dropdown */}
          <div className="dropdown profile-dropdown d-flex align-items-center justify-content-center">
            <a
              href="javascript:void(0);"
              className="topbar-link dropdown-toggle drop-arrow-none position-relative"
              data-bs-toggle="dropdown"
              data-bs-offset="0,22"
              aria-haspopup="false"
              aria-expanded="false"
            >
              <img src={user?.avatar || '/assets/img/users/user-01.jpg'} width="32" className="rounded-circle d-flex" alt="user" />
              <span className="online text-success">
                <i className="ti ti-circle-filled d-flex bg-white rounded-circle border border-1 border-white"></i>
              </span>
            </a>
            <div className="dropdown-menu dropdown-menu-end dropdown-menu-md p-2">
              <div className="d-flex align-items-center bg-light rounded-3 p-2 mb-2">
                <img src={user?.avatar || '/assets/img/users/user-01.jpg'} className="rounded-circle" width="42" height="42" alt="" />
                <div className="ms-2">
                  <p className="fw-medium text-dark mb-0">{user?.name}</p>
                  <span className="d-block fs-13">{user?.designation}</span>
                </div>
              </div>
              <Link to="/admin/settings/profile" className="dropdown-item">
                <i className="ti ti-user-circle me-1 align-middle"></i>
                <span className="align-middle">Profile Settings</span>
              </Link>
              <Link to="/admin/settings/account" className="dropdown-item">
                <i className="ti ti-settings me-1 align-middle"></i>
                <span className="align-middle">Account Settings</span>
              </Link>
              <div className="form-check form-switch form-check-reverse d-flex align-items-center justify-content-between dropdown-item mb-0">
                <label className="form-check-label" htmlFor="notify">
                  <i className="ti ti-bell me-1"></i>Notifications
                </label>
                <input className="form-check-input me-0" type="checkbox" role="switch" id="notify" />
              </div>
              <Link to="/admin/transactions" className="dropdown-item">
                <i className="ti ti-transition-right me-1 align-middle"></i>
                <span className="align-middle">Transactions</span>
              </Link>
              <div className="pt-2 mt-2 border-top">
                <button onClick={logout} className="dropdown-item text-danger border-0 bg-transparent w-100 text-start">
                  <i className="ti ti-logout me-1 fs-17 align-middle"></i>
                  <span className="align-middle">Log Out</span>
                </button>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Search Modal */}
      <div className="modal fade" id="searchModal">
        <div className="modal-dialog modal-lg">
          <div className="modal-content bg-transparent">
            <div className="card shadow-none mb-0">
              <div className="px-3 py-2 d-flex flex-row align-items-center" id="search-top">
                <i className="ti ti-search fs-22"></i>
                <input type="search" className="form-control border-0" placeholder="Search" />
                <button type="button" className="btn p-0" data-bs-dismiss="modal" aria-label="Close">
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
