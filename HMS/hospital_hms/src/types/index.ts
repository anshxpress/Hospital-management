// ─── Roles ────────────────────────────────────────────────────────────────────
export type Role =
  | 'admin'
  | 'doctor'
  | 'patient'
  | 'receptionist'
  | 'pharmacy'
  | 'accountant'
  | 'lab'
  | 'hr'
  | 'insurance'

// ─── User ─────────────────────────────────────────────────────────────────────
export interface User {
  id: string
  name: string
  email: string
  role: Role
  avatar?: string
  designation?: string
  phone?: string
  // Doctor
  specialization?: string
  department?: string
  licenseNumber?: string
  degree?: string
  awards?: { title: string; year: string }[]
  certifications?: string[]
  // Patient
  dateOfBirth?: string
  gender?: string
  bloodGroup?: string
  address?: string
  // Lab
  labSection?: string
  // Insurance
  insuranceCode?: string
}

export interface Appointment {
  id: string; token: string; isToday: number; patientId: number; patientName: string
  doctorId: number; doctorName: string; department: string
  date: string; time: string
  type: 'General'|'Follow-up'|'Consultation'|'Emergency'|'Routine'
  status: 'Scheduled' | 'Confirmed' | 'Checked In' | 'Waiting' | 'Cancelled' | 'Completed' | 'No Show'
  notes: string | null
}
export interface Doctor {
  id: string; name: string; specialization: string; department: string
  avatar?: string; rating: number; totalPatients: number; available: boolean
  email: string; phone: string; experience: number
  licenseNumber?: string | null
  degree?: string
  awards?: { title: string; year: string }[]
  certifications?: string[]
}
export interface Patient {
  id: string; name: string; age: number; gender: string; avatar?: string
  phone: string; email: string; bloodGroup: string; address: string
  lastVisit?: string; assignedDoctor?: string; status: 'Active'|'Inactive'
}
export interface Medicine {
  id: string; name: string; category: string; stock: number; minStock: number
  price: number; expiryDate: string; manufacturer: string
  status: 'In Stock'|'Low Stock'|'Out of Stock'
}
export interface Staff {
  id: string; name: string; role: string; department: string
  email: string; phone: string; avatar?: string; joinDate: string
  status: 'Active'|'Inactive'|'On Leave'
  salary?: number; leaveBalance?: number
}
export interface LabTest {
  id: string; patientId: string; patientName: string; doctorId: string
  doctorName: string; testName: string; category: string
  orderedDate: string; status: 'Pending'|'Processing'|'Completed'|'Cancelled'
  result?: string; reportUrl?: string
}
export interface InsuranceClaim {
  id: string; patientId: string; patientName: string
  provider: string; policyNumber: string; amount: number
  submittedDate: string; status: 'Pending'|'Approved'|'Rejected'|'Under Review'
  notes?: string
}
export interface Invoice {
  id: string; patientId: string; patientName: string; amount: number
  date: string; dueDate: string; status: 'Paid'|'Pending'|'Overdue'|'Cancelled'
  items: { description: string; qty: number; rate: number; total: number }[]
}
