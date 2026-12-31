import axios from 'axios'
import type { User } from '../types'

export const baseURL = (import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? 'http://localhost:4000' : '/')).replace(/\/+$/, '')
const api = axios.create({ baseURL, withCredentials: true, timeout: 20000 })

type Session = { accessToken: string, user: User }
let session: Session | null = null
let generation = 0
let pending: Promise<void> | undefined
let notify: (session: Session | null) => void = () => {}

export function bindSession(listener: typeof notify) {
  notify = listener
}

export function setSession(next: Session | null) {
  if (!next || localStorage.getItem('hms-session') !== String(next.user.id)) {
    generation++
    pending = undefined
    for (const key of ['form', 'items', 'discount', 'tax']) localStorage.removeItem('invoice_draft_' + key)
  }
  session = next
  if (next) localStorage.setItem('hms-session', next.user.id)
  else localStorage.removeItem('hms-session')
  notify(next)
}

export async function restoreSession() {
  const expected = localStorage.getItem('hms-session')
  if (!expected) return
  const version = generation
  if (!pending) {
    pending = api.get<{ data: Session }>('/auth/refresh').then(({ data }) => {
      if (version !== generation) throw new Error('Session changed')
      if (String(data.data.user.id) !== expected) throw new Error('Account changed')
      setSession(data.data)
    }).catch(error => {
      if (version === generation) setSession(null)
      throw error
    }).finally(() => { if (version === generation) pending = undefined })
  }
  return pending
}

api.interceptors.request.use(config => {
  Object.assign(config, { sessionGeneration: generation })
  if (session && localStorage.getItem('hms-session') !== String(session.user.id)) {
    session = null
    generation++
    notify(null)
    throw new Error('Account changed in another tab')
  }
  if (session && !config.url?.startsWith('/auth/')) config.headers.Authorization = 'Bearer ' + session.accessToken
  return config
})

api.interceptors.response.use(response => response, async error => {
  const config = error.config
  if (config?.sessionGeneration !== generation) throw error
  if (error.response?.status !== 401 || !config || config.url?.startsWith('/auth/') || !session) throw error
  if (config._retried) {
    setSession(null)
    throw error
  }
  config._retried = true
  const original = session.user.id
  if (config.headers.Authorization === 'Bearer ' + session.accessToken) await restoreSession()
  if (!session || session.user.id !== original || localStorage.getItem('hms-session') !== String(original)) {
    setSession(null)
    throw error
  }
  return api(config)
})

export default api
