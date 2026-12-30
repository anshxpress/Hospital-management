/**
 * SuspenseRoute wraps lazy-loaded route trees with a consistent
 * full-screen loading spinner so every bundle transition
 * feels instant and polished.
 */
import { Suspense } from 'react'

function PageSpinner() {
  return (
    <div style={{
      display:'flex', flexDirection:'column',
      alignItems:'center', justifyContent:'center',
      minHeight:'100vh', gap:16,
      background:'#f8fafc'
    }}>
      <div style={{
        width:48, height:48, borderRadius:'50%',
        border:'4px solid #e2e8f0',
        borderTopColor:'#3b82f6',
        animation:'spin 0.7s linear infinite'
      }}></div>
      <p style={{color:'#64748b', fontSize:14, margin:0}}>Loading module…</p>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}

interface Props {
  children: React.ReactNode
}

export default function SuspenseRoute({ children }: Props) {
  return <Suspense fallback={<PageSpinner />}>{children}</Suspense>
}
