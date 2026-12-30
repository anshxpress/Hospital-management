import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface UIStore {
  sidebarCollapsed: boolean
  theme: 'light' | 'dark'
  notificationCount: number

  toggleSidebar: () => void
  setSidebarCollapsed: (v: boolean) => void
  setTheme: (t: 'light' | 'dark') => void
  setNotificationCount: (n: number) => void
  decrementNotifications: () => void
}

export const useUIStore = create<UIStore>()(
  persist(
    (set, get) => ({
      sidebarCollapsed: false,
      theme: 'light',
      notificationCount: 4,

      toggleSidebar: () => set(s => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (v) => set({ sidebarCollapsed: v }),
      setTheme: (t) => {
        set({ theme: t })
        document.body.setAttribute('data-theme', t)
      },
      setNotificationCount: (n) => set({ notificationCount: n }),
      decrementNotifications: () => set(s => ({ notificationCount: Math.max(0, s.notificationCount - 1) })),
    }),
    { name: 'Hashedbit Innovations-ui', partialize: s => ({ theme: s.theme, sidebarCollapsed: s.sidebarCollapsed }) }
  )
)
