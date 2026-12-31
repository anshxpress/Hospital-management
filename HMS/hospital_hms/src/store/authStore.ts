import { create } from 'zustand'
import type { User, Role } from '../types'
import api, { bindSession, setSession } from '../utils/axiosInstance'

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

export const useAuthStore = create<AuthStore>()((set, get) => ({
  user: null, token: null, isAuthenticated: false, isLoading: false, error: null,
  login: async (email, password) => {
    set({ isLoading: true, error: null })
    try {
      const res = await api.post('/auth/login', { usernameOrEmail: email, password })
      setSession(res.data.data)
      return true
    } catch (error: any) {
      set({ error: error.response?.data?.message || 'Unable to sign in.' })
      return false
    } finally {
      set({ isLoading: false })
    }
  },
  logout: async () => {
    setSession(null)
    try {
      await api.post('/auth/logout')
    } catch {
      set({ error: 'Signed out locally. Server logout could not be confirmed.' })
    }
  },
  clearError: () => set({ error: null }),
  updateProfile: data => {
    const { user } = get()
    if (user) set({ user: { ...user, ...data, id: user.id, role: user.role } })
  }
}))

bindSession(session => useAuthStore.setState({
  token: session?.accessToken ?? null, user: session?.user ?? null, isAuthenticated: !!session, error: null
}))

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
