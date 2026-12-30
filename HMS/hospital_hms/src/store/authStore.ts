import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { User, Role } from '../types'
import axiosInstance from '../utils/axiosInstance'

// ─── Demo credentials (UI quick-fill only, not used for actual auth) ──────────
export const DEMO_CREDENTIALS: Record<string, { password: string }> = {
  'admin@hbi.com': { password: 'admin123' },
  'doctor@hbi.com': { password: 'doctor123' },
  'patient@hbi.com': { password: 'patient123' },
  'receptionist@hbi.com': { password: 'reception123' },
  'pharmacy@hbi.com': { password: 'pharmacy123' },
  'accountant@hbi.com': { password: 'account123' },
  'lab@hbi.com': { password: 'lab123' },
  'hr@hbi.com': { password: 'hr123' },
  'insurance@hbi.com': { password: 'insurance123' },
}

interface AuthStore {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null
  login: (email: string, password: string) => Promise<boolean>
  logout: () => Promise<void>
  clearError: () => void
  updateProfile: (data: Partial<User>) => void
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      user: null, token: null, isAuthenticated: false, isLoading: false, error: null,

      login: async (email, password) => {
        set({ isLoading: true, error: null })
        try {
          const res = await axiosInstance.post('/auth/login', {
            usernameOrEmail: email,
            password,
          })

          const { accessToken, user: apiUser } = res.data.data

          // Store token for axiosInstance interceptor
          localStorage.setItem('token', accessToken)

          const user: User = {
            id: apiUser.id,
            name: apiUser.name,
            email: apiUser.email,
            role: apiUser.role as Role,
            avatar: apiUser.avatar || undefined,
            designation: apiUser.designation || undefined,
            phone: apiUser.phone || undefined,
            specialization: apiUser.specialization || undefined,
            department: apiUser.department || undefined,
          }

          set({ user, token: accessToken, isAuthenticated: true, isLoading: false, error: null })
          return true
        } catch (err: any) {
          const msg =
            err?.response?.data?.message ||
            (err?.response?.status === 404 ? 'User not found.' :
              err?.response?.status === 401 ? 'Incorrect password.' :
                'Login failed. Please try again.')
          set({ isLoading: false, error: msg })
          return false
        }
      },

      logout: async () => {
        try {
          await axiosInstance.post('/auth/logout')
        } catch (_) {
          // ignore logout errors
        }
        localStorage.removeItem('token')
        set({ user: null, token: null, isAuthenticated: false, error: null })
      },

      clearError: () => set({ error: null }),

      updateProfile: (data) => {
        const { user } = get()
        if (user) set({ user: { ...user, ...data } })
      },
    }),
    {
      name: 'hms-auth',
      partialize: s => ({ user: s.user, token: s.token, isAuthenticated: s.isAuthenticated }),
    }
  )
)

export const ROLE_HOME: Record<Role, string> = {
  admin: '/admin/dashboard',
  doctor: '/doctor/dashboard',
  patient: '/patient/dashboard',
  receptionist: '/receptionist/dashboard',
  pharmacy: '/pharmacy/dashboard',
  accountant: '/accountant/dashboard',
  lab: '/lab/dashboard',
  hr: '/hr/dashboard',
  insurance: '/insurance/dashboard',
}

export const ROLE_LABEL: Record<Role, string> = {
  admin: 'Administrator', doctor: 'Doctor', patient: 'Patient',
  receptionist: 'Receptionist', pharmacy: 'Pharmacist',
  accountant: 'Accountant', lab: 'Lab Technician',
  hr: 'HR Manager', insurance: 'Insurance Manager',
}
