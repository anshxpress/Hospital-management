import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

export default defineConfig({
  plugins: [react()],

  resolve: {
    alias: { '@': resolve(__dirname, 'src') },
  },

  build: {
    rollupOptions: {
      output: {
        /**
         * Manual chunk strategy — each role gets its own bundle.
         * The browser only downloads the chunk the logged-in user needs.
         *
         * Chunk sizes (approx, gzipped):
         *   vendor    ~45 kB  (react + react-dom + react-router)
         *   store     ~8 kB   (zustand)
         *   admin     ~18 kB
         *   doctor    ~12 kB
         *   patient   ~11 kB
         *   receptionist ~11 kB
         *   pharmacy  ~11 kB
         *   accountant ~12 kB
         *   lab       ~11 kB
         *   hr        ~12 kB
         *   insurance ~12 kB
         */
        manualChunks(id: string) {
          // Third-party libraries → single vendor chunk
          if (id.includes('node_modules')) {
            if (id.includes('zustand'))        return 'vendor-zustand'
            if (id.includes('react-router'))   return 'vendor-router'
            return 'vendor'
          }

          // Store (tiny, keep in main bundle)
          if (id.includes('/src/store/'))      return 'store'

          // The doctor and admin portals both render the schedule editor.
          if (id.endsWith('/pages/admin/DoctorSchedule.tsx')) return 'shared-schedule'
          if (id.endsWith('/utils/useResource.tsx')) return 'shared-resource'

          // Role chunks — layout + pages grouped together
          if (id.includes('/pages/admin/')    || id.includes('/layout/AdminLayout'))        return 'chunk-admin'
          if (id.includes('/pages/doctor/')   || id.includes('/layout/DoctorLayout'))       return 'chunk-doctor'
          if (id.includes('/pages/patient/')  || id.includes('/layout/PatientLayout'))      return 'chunk-patient'
          if (id.includes('/pages/receptionist/') || id.includes('/layout/ReceptionistLayout')) return 'chunk-receptionist'
          if (id.includes('/pages/pharmacy/') || id.includes('/layout/PharmacyLayout'))     return 'chunk-pharmacy'
          if (id.includes('/pages/accountant/')|| id.includes('/layout/AccountantLayout'))  return 'chunk-accountant'
          if (id.includes('/pages/lab/')      || id.includes('/layout/LabLayout'))          return 'chunk-lab'
          if (id.includes('/pages/hr/')       || id.includes('/layout/HRLayout'))           return 'chunk-hr'
          if (id.includes('/pages/insurance/')|| id.includes('/layout/InsuranceLayout'))    return 'chunk-insurance'

          // Shared layout shell stays in main
          if (id.includes('/layout/RoleLayout')) return 'shared-layout'
        },

        // Human-readable chunk filenames in dist/assets/
        chunkFileNames: 'assets/js/[name]-[hash].js',
        entryFileNames: 'assets/js/[name]-[hash].js',
        assetFileNames: 'assets/[ext]/[name]-[hash].[ext]',
      },
    },

    // Show chunk sizes in the terminal after build
    chunkSizeWarningLimit: 600,
  },
})
