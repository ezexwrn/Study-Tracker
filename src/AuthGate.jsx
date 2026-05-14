// src/AuthGate.jsx
import React from 'react'
import { supabase } from './supabase'
import App from './App'

const glass = {
  card: {
    background: 'rgba(255,255,255,0.06)',
    backdropFilter: 'blur(32px) saturate(200%)',
    WebkitBackdropFilter: 'blur(32px) saturate(200%)',
    border: '1px solid rgba(255,255,255,0.13)',
    borderRadius: '32px',
    padding: '48px 40px',
    boxShadow: '0 8px 48px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.15)',
  },
}

function LoginScreen() {
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState(null)

  async function handleGoogleLogin() {
    setLoading(true)
    setError(null)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    if (error) { setError(error.message); setLoading(false) }
  }

  return (
    <div style={{
      minHeight: '100vh', width: '100%',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: '#050816', fontFamily: '"SF Pro Display", -apple-system, sans-serif',
      color: 'white', position: 'relative', overflow: 'hidden',
    }}>
      {/* Background blobs */}
      <div style={{ position: 'fixed', inset: 0, zIndex: 0 }}>
        <div style={{ position: 'absolute', top: '-15%', left: '-10%', width: '55vw', height: '55vw', background: 'radial-gradient(circle, rgba(139,92,246,0.14) 0%, transparent 65%)', borderRadius: '50%', animation: 'floatA 22s ease-in-out infinite' }} />
        <div style={{ position: 'absolute', bottom: '-15%', right: '-10%', width: '50vw', height: '50vw', background: 'radial-gradient(circle, rgba(59,130,246,0.12) 0%, transparent 65%)', borderRadius: '50%', animation: 'floatB 28s ease-in-out infinite' }} />
      </div>

      <div style={{ ...glass.card, width: '400px', maxWidth: '90vw', textAlign: 'center', position: 'relative', zIndex: 1 }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>✦</div>
        <h1 style={{
          fontSize: '36px', fontWeight: '800', margin: '0 0 8px',
          background: 'linear-gradient(135deg, #ffffff, rgba(167,139,250,0.9), rgba(96,165,250,0.8))',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
          letterSpacing: '-0.03em',
        }}>Study Tracker</h1>
        <p style={{ color: 'rgba(255,255,255,0.35)', fontSize: '15px', margin: '0 0 40px' }}>
          Seguimiento inteligente de horas de estudio
        </p>

        <button
          onClick={handleGoogleLogin}
          disabled={loading}
          style={{
            width: '100%', padding: '15px 24px',
            borderRadius: '999px',
            border: '1px solid rgba(255,255,255,0.2)',
            background: loading ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.08)',
            backdropFilter: 'blur(16px)',
            color: 'white', fontWeight: '600', fontSize: '16px',
            cursor: loading ? 'not-allowed' : 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px',
            transition: 'all 0.2s',
            boxShadow: '0 4px 20px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.15)',
          }}
          onMouseEnter={e => { if (!loading) e.currentTarget.style.background = 'rgba(255,255,255,0.13)' }}
          onMouseLeave={e => { e.currentTarget.style.background = loading ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.08)' }}
        >
          {/* Google SVG icon */}
          <svg width="20" height="20" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
          </svg>
          {loading ? 'Redirigiendo...' : 'Continuar con Google'}
        </button>

        {error && (
          <p style={{ marginTop: '16px', color: 'rgba(239,68,68,0.8)', fontSize: '13px' }}>{error}</p>
        )}

        <p style={{ marginTop: '28px', color: 'rgba(255,255,255,0.2)', fontSize: '12px', lineHeight: 1.6 }}>
          Al continuar, tus datos quedan asociados exclusivamente a tu cuenta de Google.
        </p>
      </div>
    </div>
  )
}

export default function AuthGate() {
  const [session, setSession] = React.useState(undefined) // undefined = loading

  React.useEffect(() => {
    // Sesión actual
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    // Escuchar cambios (login / logout)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })
    return () => subscription.unsubscribe()
  }, [])

  if (session === undefined) {
    // Cargando sesión inicial
    return (
      <div style={{ minHeight: '100vh', background: '#050816', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ color: 'rgba(255,255,255,0.3)', fontFamily: 'sans-serif', fontSize: '15px' }}>Cargando…</div>
      </div>
    )
  }

  if (!session) return <LoginScreen />
  return <App session={session} />
}