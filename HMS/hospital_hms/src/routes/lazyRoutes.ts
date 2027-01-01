/**
 * Route-based code splitting with React.lazy
 *
 * Each role gets its own JS chunk that is ONLY loaded
 * when the browser navigates to that role's route.
 *
 * Bundle map (produced by Vite's rollup):
 *  chunk-admin.js        → AdminLayout + AdminDashboard + all /admin/* pages
 *  chunk-doctor.js       → DoctorLayout + DoctorDashboard
 *  chunk-patient.js      → PatientLayout + PatientDashboard
 *  chunk-receptionist.js → ReceptionistLayout + ReceptionistDashboard
 *  chunk-pharmacy.js     → PharmacyLayout + PharmacyDashboard
 *  chunk-accountant.js   → AccountantLayout + AccountantDashboard
 *  chunk-lab.js          → LabLayout + LabDashboard
 *  chunk-hr.js           → HRLayout + HRDashboard
 *  chunk-insurance.js    → InsuranceLayout + InsuranceDashboard
 *
 *  The magic comment / webpackChunkName is consumed by Vite/Rollup
 *  and controls the chunk filename in the build output.
 */
import { lazy } from 'react'

// ─── Shared / Auth (always in main bundle) ─────────────────────────────────
export const LoginPage     = lazy(() => import(/* webpackChunkName:"auth"         */ '../pages/auth/LoginPage'))
export const StarterPage   = lazy(() => import(/* webpackChunkName:"starter"      */ '../pages/StarterPage'))
export const NotFound      = lazy(() => import(/* webpackChunkName:"not-found"    */ '../pages/NotFound'))

// ─── Admin bundle ───────────────────────────────────────────────────────────
export const AdminLayout         = lazy(() => import(/* webpackChunkName:"admin"  */ '../components/layout/AdminLayout'))
export const AdminDashboard      = lazy(() => import(/* webpackChunkName:"admin"  */ '../pages/admin/AdminDashboard'))
export const AdminDoctors          = lazy(() => import(/* webpackChunkName:"admin" */ '@/pages/admin/DoctorManagement'))
export const AdminDoctorProfile    = lazy(() => import(/* webpackChunkName:"admin" */ '@/pages/admin/DoctorProfile'))
export const AdminIPDDetails = lazy(() => import('@/pages/admin/ipd/AdmissionDetails'))
export const AdminIPDAdmissions    = lazy(() => import(/* webpackChunkName:"admin" */ '@/pages/admin/ipd/Admissions'))
export const AdminIPDAdmit         = lazy(() => import(/* webpackChunkName:"admin" */ '@/pages/admin/ipd/AdmitPatient'))
export const AdminIPDTreatments    = lazy(() => import(/* webpackChunkName:"admin" */ '@/pages/admin/ipd/Treatments'))
export const AdminIPDServices      = lazy(() => import(/* webpackChunkName:"admin" */ '@/pages/admin/ipd/Services'))
export const AdminIPDDischarges    = lazy(() => import(/* webpackChunkName:"admin" */ '@/pages/admin/ipd/Discharges'))
export const AdminIPDWards         = lazy(() => import(/* webpackChunkName:"admin" */ '@/pages/admin/ipd/Wards'))
export const AdminIPDRooms         = lazy(() => import(/* webpackChunkName:"admin" */ '@/pages/admin/ipd/Rooms'))
export const AdminIPDBeds          = lazy(() => import(/* webpackChunkName:"admin" */ '@/pages/admin/ipd/Beds'))
export const AdminAppointments     = lazy(() => import(/* webpackChunkName:"admin" */ '@/pages/admin/AppointmentManagement'))
export const AdminBookAppointment  = lazy(() => import(/* webpackChunkName:"admin" */ '@/pages/receptionist/BookAppointment'))
export const AdminEditAppointment  = lazy(() => import(/* webpackChunkName:"admin" */ '@/pages/receptionist/BookAppointment'))
export const OTList              = lazy(() => import(/* webpackChunkName:"admin"  */ '@/pages/admin/OTList'))
export const OTForm              = lazy(() => import(/* webpackChunkName:"admin"  */ '@/pages/admin/OTForm'))
export const OTEquipmentList     = lazy(() => import(/* webpackChunkName:"admin"  */ '@/pages/admin/OTEquipmentList'))
export const OTEquipmentForm     = lazy(() => import(/* webpackChunkName:"admin"  */ '@/pages/admin/OTEquipmentForm'))

// ─── Doctor bundle ──────────────────────────────────────────────────────────
export const DoctorLayout        = lazy(() => import(/* webpackChunkName:"doctor" */ '../components/layout/DoctorLayout'))
export const DoctorPortal = lazy(() => import('../pages/doctor/DoctorPortal'))
export const DoctorLeave = lazy(() => import('../pages/doctor/LeaveRequests'))
export const DoctorDashboard     = lazy(() => import(/* webpackChunkName:"doctor" */ '../pages/doctor/DoctorDashboard'))

// ─── Patient bundle ─────────────────────────────────────────────────────────
export const PatientLayout       = lazy(() => import(/* webpackChunkName:"patient"*/ '../components/layout/PatientLayout'))
export const PatientPortal = lazy(() => import('../pages/patient/PatientPortal'))
export const PatientDashboard    = lazy(() => import(/* webpackChunkName:"patient"*/ '../pages/patient/PatientDashboard'))

// ─── Receptionist bundle ────────────────────────────────────────────────────
export const ReceptionistLayout     = lazy(() => import(/* webpackChunkName:"receptionist" */ '../components/layout/ReceptionistLayout'))
export const ReceptionistDashboard  = lazy(() => import(/* webpackChunkName:"receptionist" */ '../pages/receptionist/ReceptionistDashboard'))
export const PatientList            = lazy(() => import(/* webpackChunkName:"receptionist" */ '../pages/receptionist/PatientList'))
export const AddPatient              = lazy(() => import(/* webpackChunkName:"receptionist" */ '../pages/receptionist/AddPatient'))
export const AppointmentList        = lazy(() => import(/* webpackChunkName:"receptionist" */ '../pages/receptionist/AppointmentList'))
export const BookAppointment        = lazy(() => import(/* webpackChunkName:"receptionist" */ '../pages/receptionist/BookAppointment'))
export const EditAppointment        = lazy(() => import(/* webpackChunkName:"receptionist" */ '../pages/receptionist/BookAppointment'))
export const CheckIn                = lazy(() => import(/* webpackChunkName:"receptionist" */ '../pages/receptionist/CheckIn'))

// ─── Pharmacy bundle ────────────────────────────────────────────────────────
export const PharmacyLayout      = lazy(() => import(/* webpackChunkName:"pharmacy"   */ '../components/layout/PharmacyLayout'))
export const PharmacyOperations = lazy(() => import('../pages/pharmacy/Operations'))
export const LabOperations = lazy(() => import('../pages/lab/Operations'))
export const Inventory = lazy(() => import('../pages/pharmacy/Inventory'))
export const PharmacyDashboard   = lazy(() => import(/* webpackChunkName:"pharmacy"   */ '../pages/pharmacy/PharmacyDashboard'))

// ─── Accountant bundle ──────────────────────────────────────────────────────
export const AccountantLayout    = lazy(() => import(/* webpackChunkName:"accountant" */ '../components/layout/AccountantLayout'))
export const AccountantDashboard = lazy(() => import(/* webpackChunkName:"accountant" */ '../pages/accountant/AccountantDashboard'))
export const InvoiceList         = lazy(() => import(/* webpackChunkName:"accountant" */ '../pages/accountant/InvoiceList'))
export const InvoiceForm         = lazy(() => import(/* webpackChunkName:"accountant" */ '../pages/accountant/InvoiceForm'))
export const InvoiceDetails      = lazy(() => import(/* webpackChunkName:"accountant" */ '../pages/accountant/InvoiceDetails'))

// ─── Lab bundle ─────────────────────────────────────────────────────────────
export const LabLayout           = lazy(() => import(/* webpackChunkName:"lab"         */ '../components/layout/LabLayout'))
export const LabDashboard        = lazy(() => import(/* webpackChunkName:"lab"         */ '../pages/lab/LabDashboard'))

// ─── HR bundle ──────────────────────────────────────────────────────────────
export const HRLayout            = lazy(() => import(/* webpackChunkName:"hr"          */ '../components/layout/HRLayout'))
export const HRDashboard         = lazy(() => import(/* webpackChunkName:"hr"          */ '../pages/hr/HRDashboard'))

// ─── Insurance bundle ───────────────────────────────────────────────────────
export const InsuranceLayout     = lazy(() => import(/* webpackChunkName:"insurance"   */ '../components/layout/InsuranceLayout'))
export const InsuranceDashboard  = lazy(() => import(/* webpackChunkName:"insurance"   */ '../pages/insurance/InsuranceDashboard'))
