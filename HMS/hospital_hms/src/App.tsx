/**
 * App.tsx — Route-based code splitting
 *
 * Every role module is loaded on demand via React.lazy.
 * Until a user logs in as "doctor", the doctor bundle is never fetched.
 * Bundle isolation is enforced via webpackChunkName in lazyRoutes.ts.
 */
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore, ROLE_HOME } from './store'

// Central lazy-import registry
import {
  LoginPage, StarterPage, NotFound,
  AdminLayout,       AdminDashboard,    AdminDoctors,          AdminDoctorProfile,
  AdminAppointments, AdminBookAppointment, AdminEditAppointment,
  OTList, OTForm, OTEquipmentList, OTEquipmentForm,
  DoctorLayout,      DoctorDashboard,
  PatientLayout,     PatientDashboard,
  ReceptionistLayout,ReceptionistDashboard, PatientList, AddPatient, AppointmentList, BookAppointment, EditAppointment, CheckIn,
  PharmacyLayout,    PharmacyDashboard,
  AccountantLayout,  AccountantDashboard, InvoiceList, InvoiceForm, InvoiceDetails,
  LabLayout,         LabDashboard,
  HRLayout,          HRDashboard,
  InsuranceLayout,   InsuranceDashboard,
  AdminIPDAdmissions,
  AdminIPDAdmit,
  AdminIPDTreatments,
  AdminIPDServices,
  AdminIPDDischarges,
  AdminIPDWards,
  AdminIPDRooms,
  AdminIPDBeds,
} from './routes/lazyRoutes'

import SuspenseRoute   from './routes/SuspenseRoute'
import ProtectedRoute  from './routes/ProtectedRoute'
import AddResult from './pages/lab/AddResult'
import TestResults from './pages/lab/TestResults'
import TestRequests from './pages/lab/TestRequests'
import TestRequestDetails from './pages/lab/TestRequestDetails'
import LabPatients from './pages/lab/LabPatients'
import PatientTestHistory from './pages/lab/PatientTestHistory'
import Users from './pages/admin/Users'
import Patients from "./pages/admin/Patients";
import CreatePatient from "./pages/admin/CreatePatient";
import ViewPatient from "./pages/admin/ViewPatient";
import AddInsurance from "./pages/admin/AddInsurance";
import Departments from "./pages/admin/hrm/Departments"
import ViewDepartment from "./pages/admin/hrm/ViewDepartment"
import { Toaster } from "react-hot-toast"

// Smart root redirect based on stored role
function RootRedirect() {
  const { user, isAuthenticated } = useAuthStore()
  if (!isAuthenticated || !user) return <Navigate to="/login" replace />
  return <Navigate to={ROLE_HOME[user.role]} replace />
}

export default function App() {
  return (
    <BrowserRouter>
      {/*
        SuspenseRoute at the top level catches ALL lazy boundaries.
        Individual role trees each get their own Suspense so only
        the switching transition shows a spinner, not the whole app.
      */}
      <SuspenseRoute>
        <Toaster position="top-right" />
        <Routes>

          {/* ── Public ──────────────────────────────────────────────── */}
          <Route path="/"      element={<RootRedirect />} />
          <Route path="/login" element={<LoginPage />} />

          {/* ════════════════════════════════════════════════════════════
              ADMIN  — chunk: admin.js
              Loads AdminLayout + AdminDashboard only when /admin/* hit
          ════════════════════════════════════════════════════════════ */}
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard"           element={<AdminDashboard />} />
              {/* Clinic */}
              <Route path="doctors"             element={<AdminDoctors />} />
              <Route path="doctors/add"         element={<AdminDoctors />} />
              <Route path="doctors/:id"         element={<AdminDoctorProfile />} />
              <Route path="patients" element={<Patients />} />
              <Route path="patients/create"     element={<CreatePatient />} />
              <Route path="patients/edit/:id" element={<CreatePatient />} />
              <Route path="patients/:id"        element={<ViewPatient />} />
              <Route path="patients/:id/insurance" element={<AddInsurance />} />
              <Route path="appointments"        element={<AdminAppointments />} />
              <Route path="appointments/new"    element={<AdminBookAppointment />} />
              <Route path="appointments/edit/:id" element={<AdminEditAppointment />} />
              <Route path="specializations"     element={<StarterPage />} />
              <Route path="services"            element={<StarterPage />} />
              <Route path="locations"           element={<StarterPage />} />
              <Route path="messages"            element={<StarterPage />} />
              <Route path="calendar"            element={<StarterPage />} />
              {/* IPD */}
              <Route path="/admin/ipd/admissions" element={<AdminIPDAdmissions />} />
              <Route path="/admin/ipd/admit" element={<AdminIPDAdmit />} />
              <Route path="/admin/ipd/treatments" element={<AdminIPDTreatments />} />
              <Route path="/admin/ipd/services" element={<AdminIPDServices />} />
              <Route path="/admin/ipd/discharges" element={<AdminIPDDischarges />} />
              <Route path="/admin/ipd/wards" element={<AdminIPDWards />} />
              <Route path="/admin/ipd/rooms" element={<AdminIPDRooms />} />
              <Route path="/admin/ipd/beds" element={<AdminIPDBeds />} />
              {/* HRM */}
              <Route path="staffs"              element={<StarterPage />} />
              <Route path="departments"         element={<StarterPage />} />
              <Route path="attendance"          element={<StarterPage />} />
              <Route path="leaves"              element={<StarterPage />} />
              <Route path="holidays"            element={<StarterPage />} />
              <Route path="payroll"             element={<StarterPage />} />
              <Route path="hrm/departments" element={<Departments />} />
  <Route path="hrm/departments/:id" element={<ViewDepartment />} />
              {/* Finance */}
              <Route path="invoices"            element={<StarterPage />} />
              <Route path="payments"            element={<StarterPage />} />
              <Route path="expenses"            element={<StarterPage />} />
              <Route path="transactions"        element={<StarterPage />} />
              {/* Admin */}
              <Route path="users"               element={<Users/>} />
              <Route path="roles"               element={<StarterPage />} />
              <Route path="reports"             element={<StarterPage />} />
              <Route path="tickets"             element={<StarterPage />} />
              <Route path="announcements"       element={<StarterPage />} />
              <Route path="notifications"       element={<StarterPage />} />
              {/* OT Management */}
              <Route path="ot"                  element={<OTList />} />
              <Route path="ot/create"           element={<OTForm />} />
              <Route path="ot/edit/:id"         element={<OTForm />} />
              <Route path="ot-equipments"        element={<OTEquipmentList />} />
              <Route path="ot-equipments/create" element={<OTEquipmentForm />} />
              <Route path="ot-equipments/edit/:id" element={<OTEquipmentForm />} />

              <Route path="settings/*"          element={<StarterPage />} />
            </Route>
          </Route>

          {/* ════════════════════════════════════════════════════════════
              DOCTOR  — chunk: doctor.js
          ════════════════════════════════════════════════════════════ */}
          <Route element={<ProtectedRoute allowedRoles={['doctor']} />}>
            <Route path="/doctor" element={<DoctorLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard"       element={<DoctorDashboard />} />
              <Route path="appointments"    element={<StarterPage />} />
              <Route path="patients" element={<Patients />} />
              <Route path="patients/:id"    element={<ViewPatient />} />
              <Route path="patients/:id/insurance" element={<AddInsurance />} />
              <Route path="prescriptions"   element={<StarterPage />} />
              <Route path="schedule"        element={<StarterPage />} />
              <Route path="leaves"          element={<StarterPage />} />
              <Route path="records"         element={<StarterPage />} />
              <Route path="lab"             element={<StarterPage />} />
              <Route path="reviews"         element={<StarterPage />} />
              <Route path="notifications"   element={<StarterPage />} />
              <Route path="settings"        element={<StarterPage />} />
            </Route>
          </Route>

          {/* ════════════════════════════════════════════════════════════
              PATIENT  — chunk: patient.js
          ════════════════════════════════════════════════════════════ */}
          <Route element={<ProtectedRoute allowedRoles={['patient']} />}>
            <Route path="/patient" element={<PatientLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard"           element={<PatientDashboard />} />
              <Route path="appointments"        element={<StarterPage />} />
              <Route path="appointments/new"    element={<StarterPage />} />
              <Route path="doctors"             element={<StarterPage />} />
              <Route path="prescriptions"       element={<StarterPage />} />
              <Route path="records"             element={<StarterPage />} />
              <Route path="invoices"            element={<StarterPage />} />
              <Route path="payments"            element={<StarterPage />} />
              <Route path="notifications"       element={<StarterPage />} />
              <Route path="settings"            element={<StarterPage />} />
            </Route>
          </Route>

          {/* ════════════════════════════════════════════════════════════
              RECEPTIONIST  — chunk: receptionist.js
          ════════════════════════════════════════════════════════════ */}
          <Route element={<ProtectedRoute allowedRoles={['receptionist']} />}>
            <Route path="/receptionist" element={<ReceptionistLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard"       element={<ReceptionistDashboard />} />

{/* //               <Route path="appointments"    element={<AppointmentList />} />
//               <Route path="appointments/new"element={<BookAppointment />} />
//               <Route path="patients"        element={<PatientList />} />
//               <Route path="patients/create" element={<AddPatient />} />
//               <Route path="checkin"         element={<CheckIn />} />
// =======
//               <Route path="appointments"    element={<StarterPage />} />
//               <Route path="appointments/new"element={<StarterPage />} />
//               <Route path="patients" element={<Patients />} />
//               <Route path="patients/create" element={<CreatePatient />} />
//               <Route path="patients/edit/:id" element={<CreatePatient />} />
//               <Route path="checkin"         element={<StarterPage />} /> */}

              <Route path="appointments" element={<AppointmentList />} />
              <Route path="appointments/new" element={<BookAppointment />} />
              <Route path="appointments/edit/:id" element={<EditAppointment />} />

                  {/* 🔥 MERGE BOTH */ }
              <Route path="patients" element={<PatientList />} />
              <Route path="patients/create" element={<AddPatient />} />
              <Route path="patients/edit/:id" element={<CreatePatient />} />

              <Route path="checkin" element={<CheckIn />} />

              <Route path="doctors"         element={<StarterPage />} />
              <Route path="messages"        element={<StarterPage />} />
              <Route path="notifications"   element={<StarterPage />} />
              <Route path="settings"        element={<StarterPage />} />
            </Route>
          </Route>

          {/* ════════════════════════════════════════════════════════════
              PHARMACY  — chunk: pharmacy.js
          ════════════════════════════════════════════════════════════ */}
          <Route element={<ProtectedRoute allowedRoles={['pharmacy']} />}>
            <Route path="/pharmacy" element={<PharmacyLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard"       element={<PharmacyDashboard />} />
              <Route path="prescriptions"   element={<StarterPage />} />
              <Route path="medicines"       element={<StarterPage />} />
              <Route path="stock"           element={<StarterPage />} />
              <Route path="alerts"          element={<StarterPage />} />
              <Route path="dispense"        element={<StarterPage />} />
              <Route path="sales"           element={<StarterPage />} />
              <Route path="orders"          element={<StarterPage />} />
              <Route path="notifications"   element={<StarterPage />} />
              <Route path="settings"        element={<StarterPage />} />
            </Route>
          </Route>

          {/* ════════════════════════════════════════════════════════════
              ACCOUNTANT  — chunk: accountant.js
          ════════════════════════════════════════════════════════════ */}
          <Route element={<ProtectedRoute allowedRoles={['accountant']} />}>
            <Route path="/accountant" element={<AccountantLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard"       element={<AccountantDashboard />} />
              <Route path="invoices"        element={<InvoiceList />} />
              <Route path="invoices/new"    element={<InvoiceForm />} />
              <Route path="invoices/edit/:id" element={<InvoiceForm />} />
              <Route path="invoices/:id"    element={<InvoiceDetails />} />
              <Route path="payments"        element={<StarterPage />} />
              <Route path="expenses"        element={<StarterPage />} />
              <Route path="transactions"    element={<StarterPage />} />
              <Route path="payroll"         element={<StarterPage />} />
              <Route path="salary-slips"    element={<StarterPage />} />
              <Route path="reports"         element={<StarterPage />} />
              <Route path="tax"             element={<StarterPage />} />
              <Route path="notifications"   element={<StarterPage />} />
              <Route path="settings"        element={<StarterPage />} />
            </Route>
          </Route>

          {/* ════════════════════════════════════════════════════════════
              LAB  — chunk: lab.js
          ════════════════════════════════════════════════════════════ */}
          <Route element={<ProtectedRoute allowedRoles={['lab']} />}>
            <Route path="/lab" element={<LabLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard"       element={<LabDashboard />} />


{/* //               <Route path="tests"           element={<TestRequests />} />
//               <Route path="results"         element={<TestResults />} />
//               <Route path="results/new"     element={<AddResult />} />
//               <Route path="/lab/tests/:testid" element={<TestRequestDetails />} />
//               <Route path="/lab/patients"        element={<LabPatients />} />
//               <Route path="/lab/patients/:patient_id" element={<PatientTestHistory />} />
// =======
//               <Route path="tests"           element={<StarterPage />} />
//               <Route path="results"         element={<StarterPage />} />
//               <Route path="results/new"     element={<StarterPage />} />
//               <Route path="patients" element={<Patients />} /> */}

              <Route path="tests" element={<TestRequests />} />
              <Route path="results" element={<TestResults />} />
              <Route path="results/new" element={<AddResult />} />
              <Route path="tests/:testid" element={<TestRequestDetails />} />
              <Route path="/lab/tests/:testid" element={<TestRequestDetails />} />
//            <Route path="/lab/patients"        element={<LabPatients />} />
//            <Route path="/lab/patients/:patient_id" element={<PatientTestHistory />} />
              {/* MERGED */}
              <Route path="patients" element={<LabPatients />} />

              <Route path="stock"           element={<StarterPage />} />
              <Route path="equipment"       element={<StarterPage />} />
              <Route path="reports"         element={<StarterPage />} />
              <Route path="notifications"   element={<StarterPage />} />
              <Route path="settings"        element={<StarterPage />} />
            </Route>
          </Route>

          {/* ════════════════════════════════════════════════════════════
              HR  — chunk: hr.js
          ════════════════════════════════════════════════════════════ */}
          <Route element={<ProtectedRoute allowedRoles={['hr']} />}>
            <Route path="/hr" element={<HRLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard"       element={<HRDashboard />} />
              <Route path="staff"           element={<StarterPage />} />
              <Route path="staff/new"       element={<StarterPage />} />
              <Route path="staff/:id"       element={<StarterPage />} />
              <Route path="departments"     element={<StarterPage />} />
              <Route path="attendance"      element={<StarterPage />} />
              <Route path="leaves"          element={<StarterPage />} />
              <Route path="leave-types"     element={<StarterPage />} />
              <Route path="holidays"        element={<StarterPage />} />
              <Route path="payroll"         element={<StarterPage />} />
              <Route path="reports"         element={<StarterPage />} />
              <Route path="notifications"   element={<StarterPage />} />
              <Route path="settings"        element={<StarterPage />} />
            </Route>
          </Route>

          {/* ════════════════════════════════════════════════════════════
              INSURANCE  — chunk: insurance.js
          ════════════════════════════════════════════════════════════ */}
          <Route element={<ProtectedRoute allowedRoles={['insurance']} />}>
            <Route path="/insurance" element={<InsuranceLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard"       element={<InsuranceDashboard />} />
              <Route path="claims"          element={<StarterPage />} />
              <Route path="claims/new"      element={<StarterPage />} />
              <Route path="claims/:id"      element={<StarterPage />} />
              <Route path="providers"       element={<StarterPage />} />
              <Route path="patients" element={<Patients />} />
              <Route path="policies"        element={<StarterPage />} />
              <Route path="settlements"     element={<StarterPage />} />
              <Route path="invoices"        element={<StarterPage />} />
              <Route path="reports"         element={<StarterPage />} />
              <Route path="notifications"   element={<StarterPage />} />
              <Route path="settings"        element={<StarterPage />} />
            </Route>
          </Route>

          {/* ── 404 ─────────────────────────────────────────────────── */}
          <Route path="*" element={<NotFound />} />

        </Routes>
      </SuspenseRoute>
    </BrowserRouter>
  )
}
