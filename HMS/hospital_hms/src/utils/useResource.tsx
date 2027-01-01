import { useEffect, useState } from 'react'
import api from '@/utils/axiosInstance'

export const message = (err:unknown) => (err as {response?:{data?:{message?:string}}})?.response?.data?.message || 'Could not save. Check the record before retrying.'
export const timestamp = (s:string) => new Date(s).toLocaleString()
export function useResource<T>(path:string) {
  const [data,setData] = useState<T>()
  const [error,setError] = useState('')
  const [revision,setRevision] = useState(0)
  useEffect(()=>{
    const controller = new AbortController()
    setData(undefined)
    setError('')
    api.get<{data:T}>(path,{signal:controller.signal})
      .then(res=>{if (!controller.signal.aborted) setData(res.data.data)})
      .catch(err=>{if (!controller.signal.aborted) setError(err.response?.data?.message || 'Unable to load this view.')})
    return ()=>controller.abort()
  },[path,revision])
  const reload = ()=>setRevision(n=>n+1)
  const state = error ? <div className="alert alert-danger" role="alert">{error}
      <button className="btn btn-link" onClick={reload} type="button">Retry</button></div>
    : data===undefined ? <p role="status">Loading…</p> : null
  return {data,setData,reload,state}
}

export function useSave() {
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  const [notice,setNotice] = useState('')
  async function save(action:()=>Promise<unknown>,success:string) {
    if (busy) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      if (await action() !== false) setNotice(success)
    } catch(e) { setError(message(e)) }
    finally {setBusy(false)}
  }
  const feedback = error ? <p className="alert alert-danger" role="alert">{error}</p> :
    notice ? <p className="alert alert-success" role="status">{notice}</p> : null
  return {busy,save,feedback}
}
