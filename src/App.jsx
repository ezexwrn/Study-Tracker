import React from 'react'
import { supabase } from './supabase'
import { useIsMobile } from './hooks/useIsMobile'

// ─── Constants ───────────────────────────────────────────────────────────────

const STUDY_TYPES = ['Teoría', 'Práctica', 'Parcial', 'TP', 'Lectura']
const TAGS = ['Difícil', 'Productivo', 'Repaso', 'Nuevo tema', 'Grupal']
const POMODORO_DURATION = 25 * 60
const SHORT_BREAK = 5 * 60
const LONG_BREAK = 15 * 60
const DAYS_ES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
const MONTHS_ES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre']

const SUBJECT_COLORS = [
  { bg: 'rgba(139,92,246,0.25)', border: 'rgba(139,92,246,0.5)', glow: 'rgba(139,92,246,0.3)', text: '#c4b5fd', accent: '#8b5cf6' },
  { bg: 'rgba(59,130,246,0.25)', border: 'rgba(59,130,246,0.5)', glow: 'rgba(59,130,246,0.3)', text: '#93c5fd', accent: '#3b82f6' },
  { bg: 'rgba(6,182,212,0.25)', border: 'rgba(6,182,212,0.5)', glow: 'rgba(6,182,212,0.3)', text: '#67e8f9', accent: '#06b6d4' },
  { bg: 'rgba(236,72,153,0.25)', border: 'rgba(236,72,153,0.5)', glow: 'rgba(236,72,153,0.3)', text: '#f9a8d4', accent: '#ec4899' },
  { bg: 'rgba(251,146,60,0.25)', border: 'rgba(251,146,60,0.5)', glow: 'rgba(251,146,60,0.3)', text: '#fdba74', accent: '#fb923c' },
  { bg: 'rgba(34,197,94,0.25)', border: 'rgba(34,197,94,0.5)', glow: 'rgba(34,197,94,0.3)', text: '#86efac', accent: '#22c55e' },
  { bg: 'rgba(251,191,36,0.25)', border: 'rgba(251,191,36,0.5)', glow: 'rgba(251,191,36,0.3)', text: '#fde68a', accent: '#fbbf24' },
  { bg: 'rgba(239,68,68,0.25)', border: 'rgba(239,68,68,0.5)', glow: 'rgba(239,68,68,0.3)', text: '#fca5a5', accent: '#ef4444' },
]

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getWeekStart(date = new Date()) {
  const d = new Date(date)
  const day = d.getDay()
  const diff = day === 0 ? -6 : 1 - day
  d.setDate(d.getDate() + diff)
  d.setHours(0, 0, 0, 0)
  return d
}

function isSameWeek(dateStr, refDate = new Date()) {
  const d = new Date(dateStr + 'T00:00:00')
  const weekStart = getWeekStart(refDate)
  const weekEnd = new Date(weekStart)
  weekEnd.setDate(weekStart.getDate() + 7)
  return d >= weekStart && d < weekEnd
}

function formatDate(dateStr) {
  const d = new Date(dateStr + 'T00:00:00')
  return `${DAYS_ES[d.getDay()]} ${d.getDate()} ${MONTHS_ES[d.getMonth()]}`
}

function getConsecutiveDays(sessions) {
  if (!sessions.length) return 0
  const dates = [...new Set(sessions.map((s) => s.session_date))].sort().reverse()
  let streak = 1
  for (let i = 0; i < dates.length - 1; i++) {
    const a = new Date(dates[i] + 'T00:00:00')
    const b = new Date(dates[i + 1] + 'T00:00:00')
    const diff = (a - b) / (1000 * 60 * 60 * 24)
    if (diff === 1) streak++
    else break
  }
  const now = new Date()
  const today = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`
  const yest = new Date(now); yest.setDate(now.getDate() - 1)
  const yesterday = `${yest.getFullYear()}-${String(yest.getMonth()+1).padStart(2,'0')}-${String(yest.getDate()).padStart(2,'0')}`
  if (dates[0] !== today && dates[0] !== yesterday) return 0
  return streak
}

function getLast12Weeks(sessions) {
  const weeks = []
  for (let i = 11; i >= 0; i--) {
    const refDate = new Date()
    refDate.setDate(refDate.getDate() - i * 7)
    const weekStart = getWeekStart(refDate)
    const label = `${weekStart.getDate()}/${weekStart.getMonth() + 1}`
    const hours = sessions.filter((s) => isSameWeek(s.session_date, refDate)).reduce((acc, s) => acc + Number(s.hours), 0)
    weeks.push({ label, hours })
  }
  return weeks
}

function getHeatmapData(sessions, weeks = 14) {
  const map = {}
  sessions.forEach((s) => { map[s.session_date] = (map[s.session_date] || 0) + Number(s.hours) })
  const days = []
  const today = new Date()
  const end = new Date(today)
  end.setDate(end.getDate() - today.getDay() + 6)
  const start = new Date(end)
  start.setDate(end.getDate() - weeks * 7 + 1)
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
    days.push({ date: key, hours: map[key] || 0 })
  }
  return days
}

function getHeatColor(hours) {
  if (hours === 0) return 'rgba(255,255,255,0.05)'
  if (hours < 1) return 'rgba(139,92,246,0.25)'
  if (hours < 2) return 'rgba(139,92,246,0.45)'
  if (hours < 4) return 'rgba(99,102,241,0.65)'
  if (hours < 6) return 'rgba(59,130,246,0.80)'
  return 'rgba(6,182,212,0.95)'
}

function getDaysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate()
}

function getFirstDayOfMonth(year, month) {
  const d = new Date(year, month, 1).getDay()
  return d === 0 ? 6 : d - 1 // Monday-first
}

// ─── Liquid Glass Tokens ─────────────────────────────────────────────────────

const glass = {
  base: {
    background: 'rgba(255,255,255,0.06)',
    backdropFilter: 'blur(32px) saturate(200%)',
    WebkitBackdropFilter: 'blur(32px) saturate(200%)',
    border: '1px solid rgba(255,255,255,0.13)',
    borderRadius: '32px',
  },
  card: {
    background: 'rgba(255,255,255,0.06)',
    backdropFilter: 'blur(32px) saturate(200%)',
    WebkitBackdropFilter: 'blur(32px) saturate(200%)',
    border: '1px solid rgba(255,255,255,0.13)',
    borderRadius: '32px',
    padding: '32px',
    boxShadow: '0 8px 48px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.15), inset 0 -1px 0 rgba(0,0,0,0.1)',
    position: 'relative',
    overflow: 'hidden',
  },
  pill: {
    background: 'rgba(255,255,255,0.08)',
    backdropFilter: 'blur(16px)',
    WebkitBackdropFilter: 'blur(16px)',
    border: '1px solid rgba(255,255,255,0.15)',
    borderRadius: '999px',
    padding: '8px 18px',
  },
  input: {
    width: '100%',
    padding: '14px 18px',
    borderRadius: '20px',
    border: '1px solid rgba(255,255,255,0.12)',
    background: 'rgba(255,255,255,0.05)',
    backdropFilter: 'blur(12px)',
    WebkitBackdropFilter: 'blur(12px)',
    color: 'rgba(255,255,255,0.9)',
    fontSize: '15px',
    outline: 'none',
    boxSizing: 'border-box',
    transition: 'border-color 0.25s, box-shadow 0.25s, background 0.25s',
    fontFamily: 'inherit',
  },
  button: {
    padding: '14px 28px',
    border: '1px solid rgba(255,255,255,0.2)',
    borderRadius: '999px',
    background: 'linear-gradient(135deg, rgba(139,92,246,0.5), rgba(59,130,246,0.6))',
    backdropFilter: 'blur(16px)',
    WebkitBackdropFilter: 'blur(16px)',
    color: 'white',
    fontWeight: '600',
    fontSize: '15px',
    cursor: 'pointer',
    boxShadow: '0 4px 20px rgba(139,92,246,0.3), inset 0 1px 0 rgba(255,255,255,0.25)',
    transition: 'transform 0.2s, box-shadow 0.2s',
    letterSpacing: '0.01em',
  },
  dangerButton: {
    padding: '9px 14px',
    border: '1px solid rgba(239,68,68,0.3)',
    borderRadius: '12px',
    background: 'rgba(239,68,68,0.12)',
    backdropFilter: 'blur(8px)',
    color: 'rgba(252,165,165,0.9)',
    fontSize: '13px',
    cursor: 'pointer',
  },
  ghostButton: {
    padding: '10px 20px',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: '999px',
    background: 'rgba(255,255,255,0.05)',
    backdropFilter: 'blur(12px)',
    color: 'rgba(255,255,255,0.6)',
    fontWeight: '500',
    fontSize: '14px',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
}

// ─── Global Styles Injection ──────────────────────────────────────────────────

const GlobalStyles = () => {
  React.useEffect(() => {
    const style = document.createElement('style')
    style.textContent = `
      *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
      html, body, #root { width: 100%; min-height: 100vh; }
      body { overflow-x: hidden; }
      input[type="date"]::-webkit-calendar-picker-indicator { filter: invert(0.6); cursor: pointer; }
      select option { background: #0f0a1e; color: white; }
      textarea { resize: vertical; }
      ::-webkit-scrollbar { width: 6px; height: 6px; }
      ::-webkit-scrollbar-track { background: rgba(255,255,255,0.03); }
      ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.15); border-radius: 999px; }
      @keyframes floatA { 0%,100%{transform:translate(0,0) scale(1)} 33%{transform:translate(40px,-30px) scale(1.05)} 66%{transform:translate(-20px,20px) scale(0.97)} }
      @keyframes floatB { 0%,100%{transform:translate(0,0) scale(1)} 33%{transform:translate(-50px,25px) scale(1.04)} 66%{transform:translate(30px,-40px) scale(0.96)} }
      @keyframes floatC { 0%,100%{transform:translate(-50%,-50%) scale(1)} 50%{transform:translate(-50%,-50%) scale(1.08)} }
      @keyframes floatD { 0%,100%{transform:translate(0,0) scale(1)} 50%{transform:translate(25px,-35px) scale(1.06)} }
      @keyframes fadeUp { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
      @keyframes pulseGlow { 0%,100%{opacity:0.6} 50%{opacity:1} }
      .glass-hover:hover { transform: translateY(-2px); box-shadow: 0 16px 56px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.18) !important; }
      .btn-hover:hover { transform: translateY(-2px) scale(1.02); box-shadow: 0 8px 32px rgba(139,92,246,0.45), inset 0 1px 0 rgba(255,255,255,0.3) !important; }
      .btn-hover:active { transform: scale(0.98); }
      .tab-btn { transition: all 0.25s cubic-bezier(0.4,0,0.2,1) !important; }
    `
    document.head.appendChild(style)
    return () => document.head.removeChild(style)
  }, [])
  return null
}

// ─── Animated Background ──────────────────────────────────────────────────────

function Background() {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 0, overflow: 'hidden', background: '#050816' }}>
      {/* Deep gradient base */}
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 80% 60% at 20% 10%, rgba(88,28,220,0.18) 0%, transparent 60%), radial-gradient(ellipse 60% 70% at 80% 90%, rgba(6,100,180,0.15) 0%, transparent 60%)' }} />
      {/* Animated blobs */}
      <div style={{ position: 'absolute', top: '-15%', left: '-10%', width: '55vw', height: '55vw', background: 'radial-gradient(circle, rgba(139,92,246,0.14) 0%, transparent 65%)', borderRadius: '50%', animation: 'floatA 22s ease-in-out infinite' }} />
      <div style={{ position: 'absolute', bottom: '-15%', right: '-10%', width: '50vw', height: '50vw', background: 'radial-gradient(circle, rgba(59,130,246,0.12) 0%, transparent 65%)', borderRadius: '50%', animation: 'floatB 28s ease-in-out infinite' }} />
      <div style={{ position: 'absolute', top: '50%', left: '50%', width: '40vw', height: '40vw', background: 'radial-gradient(circle, rgba(6,182,212,0.07) 0%, transparent 65%)', borderRadius: '50%', animation: 'floatC 18s ease-in-out infinite' }} />
      <div style={{ position: 'absolute', top: '20%', right: '20%', width: '30vw', height: '30vw', background: 'radial-gradient(circle, rgba(236,72,153,0.08) 0%, transparent 65%)', borderRadius: '50%', animation: 'floatD 25s ease-in-out infinite' }} />
      {/* Noise grain overlay */}
      <div style={{ position: 'absolute', inset: 0, opacity: 0.025, backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 256 256\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.9\' numOctaves=\'4\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\'/%3E%3C/svg%3E")', backgroundSize: '180px' }} />
    </div>
  )
}

// ─── Tab Bar ─────────────────────────────────────────────────────────────────

function TabBar({ tabs, active, onChange, isMobile }) {
  const [menuOpen, setMenuOpen] = React.useState(false)
  if (isMobile) {
   return (
     <div style={{ marginBottom: '28px', position: 'relative' }}>
       <button
         onClick={() => setMenuOpen(o => !o)}
         style={{
           width: '100%', padding: '14px 20px',
           borderRadius: '20px',
           border: '1px solid rgba(255,255,255,0.12)',
           background: 'rgba(255,255,255,0.07)',
           backdropFilter: 'blur(16px)',
           color: 'white', fontSize: '15px', fontWeight: '600',
           fontFamily: 'inherit', cursor: 'pointer',
           display: 'flex', justifyContent: 'space-between', alignItems: 'center',
         }}
       >
         <span>{tabs.find(t => t.id === active)?.icon} {tabs.find(t => t.id === active)?.label}</span>
         <span style={{ fontSize: '12px', opacity: 0.5, transition: 'transform 0.2s', transform: menuOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}>▼</span>
       </button>
       {menuOpen && (
         <div style={{
           position: 'absolute', top: 'calc(100% + 8px)', left: 0, right: 0,
           background: 'rgba(15,10,30,0.95)',
           backdropFilter: 'blur(24px)',
           border: '1px solid rgba(255,255,255,0.12)',
           borderRadius: '20px', zIndex: 100,
           overflow: 'hidden',
           boxShadow: '0 16px 48px rgba(0,0,0,0.5)',
           animation: 'fadeUp 0.2s ease-out',
         }}>
           {tabs.map(t => (
             <button key={t.id} onClick={() => { onChange(t.id); setMenuOpen(false) }} style={{
               width: '100%', padding: '14px 20px',
               background: active === t.id ? 'rgba(139,92,246,0.2)' : 'transparent',
               border: 'none',
               borderBottom: '1px solid rgba(255,255,255,0.05)',
               color: active === t.id ? 'white' : 'rgba(255,255,255,0.55)',
               fontWeight: active === t.id ? '600' : '400',
               fontSize: '15px', fontFamily: 'inherit', cursor: 'pointer',
               display: 'flex', alignItems: 'center', gap: '10px',
               textAlign: 'left',
             }}>
               <span>{t.icon}</span>{t.label}
               {active === t.id && <span style={{ marginLeft: 'auto', color: 'rgba(139,92,246,0.9)' }}>✓</span>}
             </button>
           ))}
         </div>
       )}
     </div>
   )
  }

  return (
    <div style={{
      display: 'flex', gap: '4px', padding: '6px',
      background: 'rgba(255,255,255,0.05)',
      backdropFilter: 'blur(24px)',
      WebkitBackdropFilter: 'blur(24px)',
      border: '1px solid rgba(255,255,255,0.1)',
      borderRadius: '999px',
      width: 'fit-content',
      marginBottom: '36px',
      boxShadow: '0 4px 24px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.1)',
      flexWrap: 'wrap',
    }}>
      {tabs.map(t => (
        <button key={t.id} onClick={() => onChange(t.id)} className="tab-btn" style={{
          padding: '10px 22px',
          borderRadius: '999px',
          border: 'none',
          background: active === t.id ? 'linear-gradient(135deg, rgba(139,92,246,0.55), rgba(59,130,246,0.65))' : 'transparent',
          color: active === t.id ? 'white' : 'rgba(255,255,255,0.45)',
          fontWeight: active === t.id ? '600' : '400',
          fontSize: '14px',
          cursor: 'pointer',
          boxShadow: active === t.id ? '0 2px 12px rgba(139,92,246,0.35), inset 0 1px 0 rgba(255,255,255,0.2)' : 'none',
          display: 'flex', alignItems: 'center', gap: '6px',
          whiteSpace: 'nowrap',
        }}>
          <span style={{ fontSize: '15px' }}>{t.icon}</span>{t.label}
        </button>
      ))}
    </div>
  )
}

// ─── Stat Card ────────────────────────────────────────────────────────────────

function StatCard({ label, value, sub, accentColor, isMobile }) {
  return (
    <div className="glass-hover" style={{
      ...glass.card,
      padding: isMobile ? '18px' : '32px',
      borderRadius: isMobile ? '20px' : '32px',
      transition: 'transform 0.25s, box-shadow 0.25s',
    }}>
      <div style={{
        position: 'absolute', top: '-30px', right: '-30px',
        width: '80px', height: '80px',
        background: accentColor || 'rgba(139,92,246,0.2)',
        borderRadius: '50%', filter: 'blur(24px)',
        pointerEvents: 'none',
      }} />
      <p style={{ margin: '0 0 8px 0', color: 'rgba(255,255,255,0.45)', fontSize: isMobile ? '10px' : '12px', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: '500' }}>{label}</p>
      <p style={{ margin: 0, fontSize: isMobile ? '26px' : '38px', fontWeight: '700', color: 'white', lineHeight: 1, letterSpacing: '-0.02em' }}>{value}</p>
      {sub && <p style={{ margin: '6px 0 0 0', color: 'rgba(255,255,255,0.35)', fontSize: isMobile ? '11px' : '13px' }}>{sub}</p>}
    </div>
  )
}

// ─── Progress Bar ─────────────────────────────────────────────────────────────

function ProgressBar({ label, value, max, color }) {
  const pct = Math.min((value / max) * 100, 100)
  return (
    <div style={{ marginBottom: '18px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
        <span style={{ fontSize: '14px', color: 'rgba(255,255,255,0.75)' }}>{label}</span>
        <span style={{ fontSize: '14px', color: 'rgba(255,255,255,0.4)' }}>{value.toFixed(1)}h / {max}h</span>
      </div>
      <div style={{ height: '8px', background: 'rgba(255,255,255,0.07)', borderRadius: '999px', overflow: 'hidden' }}>
        <div style={{
          height: '100%', width: `${pct}%`,
          background: color || 'linear-gradient(90deg, rgba(139,92,246,0.9), rgba(59,130,246,1))',
          borderRadius: '999px',
          transition: 'width 0.7s cubic-bezier(0.34,1.56,0.64,1)',
          boxShadow: '0 0 14px rgba(139,92,246,0.5)',
        }} />
      </div>
    </div>
  )
}

// ─── Heatmap ─────────────────────────────────────────────────────────────────

function Heatmap({ sessions, onDayClick }) {
  const data = getHeatmapData(sessions, 14)
  const weeks = []
  for (let i = 0; i < data.length; i += 7) weeks.push(data.slice(i, i + 7))

  return (
    <div style={{ overflowX: 'auto' }}>
      <div style={{ display: 'flex', gap: '6px', minWidth: 'fit-content' }}>
        {weeks.map((week, wi) => (
          <div key={wi} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {week.map((day) => (
              <div key={day.date} title={`${formatDate(day.date)}: ${day.hours.toFixed(1)}h`}
                onClick={() => onDayClick(day.date)}
                style={{
                  width: '30px', height: '30px', borderRadius: '8px',
                  background: getHeatColor(day.hours),
                  border: '1px solid rgba(255,255,255,0.06)',
                  cursor: 'pointer',
                  transition: 'transform 0.18s, box-shadow 0.18s',
                  boxShadow: day.hours > 0 ? `0 0 10px ${getHeatColor(day.hours)}` : 'none',
                }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.3)'; e.currentTarget.style.zIndex = '2' }}
                onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.style.zIndex = '1' }}
              />
            ))}
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '14px' }}>
        <span style={{ color: 'rgba(255,255,255,0.3)', fontSize: '12px' }}>Menos</span>
        {[0, 0.5, 2, 4, 6].map((h, i) => (
          <div key={i} style={{ width: '14px', height: '14px', borderRadius: '4px', background: getHeatColor(h) }} />
        ))}
        <span style={{ color: 'rgba(255,255,255,0.3)', fontSize: '12px' }}>Más</span>
      </div>
    </div>
  )
}

// ─── Weekly Chart ─────────────────────────────────────────────────────────────

function WeeklyChart({ sessions }) {
  const data = getLast12Weeks(sessions)
  const max = Math.max(...data.map(d => d.hours), 1)
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px', height: '120px' }}>
      {data.map((w, i) => (
        <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', height: '100%', justifyContent: 'flex-end' }}>
          <div style={{
            width: '100%', height: `${(w.hours / max) * 90}%`, minHeight: w.hours > 0 ? '4px' : '0',
            background: i === data.length - 1 ? 'linear-gradient(180deg, rgba(139,92,246,0.9), rgba(59,130,246,0.6))' : 'rgba(255,255,255,0.1)',
            borderRadius: '8px 8px 0 0',
            transition: 'height 0.5s cubic-bezier(0.34,1.56,0.64,1)',
            boxShadow: i === data.length - 1 ? '0 0 14px rgba(139,92,246,0.5)' : 'none',
          }} title={`${w.label}: ${w.hours.toFixed(1)}h`} />
          <span style={{ fontSize: '10px', color: 'rgba(255,255,255,0.3)', whiteSpace: 'nowrap' }}>{w.label}</span>
        </div>
      ))}
    </div>
  )
}

// ─── Subject Chart ────────────────────────────────────────────────────────────

function SubjectChart({ sessions, subjects }) {
  const grouped = sessions.reduce((acc, s) => {
    acc[s.subject] = (acc[s.subject] || 0) + Number(s.hours)
    return acc
  }, {})
  const total = Object.values(grouped).reduce((a, b) => a + b, 0)
  return (
    <div>
      {Object.entries(grouped).sort((a, b) => b[1] - a[1]).map(([subj, hrs], i) => {
        const color = SUBJECT_COLORS[subjects.indexOf(subj) % SUBJECT_COLORS.length] || SUBJECT_COLORS[0]
        return (
          <div key={subj} style={{ marginBottom: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
              <span style={{ fontSize: '13px', color: 'rgba(255,255,255,0.8)' }}>{subj}</span>
              <span style={{ fontSize: '13px', color: 'rgba(255,255,255,0.4)' }}>{hrs.toFixed(1)}h · {total > 0 ? ((hrs / total) * 100).toFixed(0) : 0}%</span>
            </div>
            <div style={{ height: '6px', background: 'rgba(255,255,255,0.06)', borderRadius: '999px', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${total > 0 ? (hrs / total) * 100 : 0}%`, background: color.accent, borderRadius: '999px', boxShadow: `0 0 8px ${color.glow}` }} />
            </div>
          </div>
        )
      })}
      {Object.keys(grouped).length === 0 && <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '14px' }}>Sin datos todavía</p>}
    </div>
  )
}

// ─── Day of Week Chart ────────────────────────────────────────────────────────

function DayOfWeekChart({ sessions }) {
  const days = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
  const byDay = Array(7).fill(0)
  sessions.forEach(s => {
    const d = new Date(s.session_date + 'T00:00:00')
    const idx = d.getDay() === 0 ? 6 : d.getDay() - 1
    byDay[idx] += Number(s.hours)
  })
  const max = Math.max(...byDay, 1)
  return (
    <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-end', height: '100px' }}>
      {byDay.map((h, i) => (
        <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', height: '100%', justifyContent: 'flex-end' }}>
          <div style={{
            width: '100%', height: `${(h / max) * 80}%`, minHeight: h > 0 ? '4px' : '0',
            background: 'linear-gradient(180deg, rgba(6,182,212,0.8), rgba(59,130,246,0.5))',
            borderRadius: '6px 6px 0 0',
          }} title={`${days[i]}: ${h.toFixed(1)}h`} />
          <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.4)' }}>{days[i]}</span>
        </div>
      ))}
    </div>
  )
}

// ─── Comparison Card ──────────────────────────────────────────────────────────

function ComparisonCard({ current, previous }) {
  const diff = current - previous
  const pct = previous > 0 ? ((diff / previous) * 100).toFixed(0) : null
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
        <div style={{ textAlign: 'center', flex: 1 }}>
          <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '12px', marginBottom: '6px' }}>Semana pasada</div>
          <div style={{ fontSize: '32px', fontWeight: '700' }}>{previous.toFixed(1)}h</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', color: diff >= 0 ? 'rgba(34,197,94,0.9)' : 'rgba(239,68,68,0.9)', fontSize: '20px', fontWeight: '700', padding: '0 16px' }}>
          {diff >= 0 ? '↑' : '↓'} {Math.abs(diff).toFixed(1)}h
        </div>
        <div style={{ textAlign: 'center', flex: 1 }}>
          <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '12px', marginBottom: '6px' }}>Esta semana</div>
          <div style={{ fontSize: '32px', fontWeight: '700', color: 'rgba(139,92,246,0.9)' }}>{current.toFixed(1)}h</div>
        </div>
      </div>
      {pct && (
        <div style={{
          textAlign: 'center', padding: '12px',
          background: diff >= 0 ? 'rgba(34,197,94,0.08)' : 'rgba(239,68,68,0.08)',
          borderRadius: '16px',
          border: `1px solid ${diff >= 0 ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.2)'}`,
          color: diff >= 0 ? 'rgba(34,197,94,0.9)' : 'rgba(239,68,68,0.9)',
          fontSize: '14px', fontWeight: '600',
        }}>
          {diff >= 0 ? '+' : ''}{pct}% respecto a la semana anterior
        </div>
      )}
    </div>
  )
}

// ─── Pomodoro Timer ───────────────────────────────────────────────────────────

function PomodoroTimer({ onSessionComplete, subjects, isMobile }) {
  const defaultPresets = [
    { label: 'Clásico', work: 25, short: 5, long: 15 },
    { label: 'Largo', work: 50, short: 10, long: 20 },
    { label: 'Rápido', work: 15, short: 3, long: 10 },
  ]

  const [presets, setPresets] = React.useState(defaultPresets)
  const [activePreset, setActivePreset] = React.useState(0)
  const [subject, setSubject] = React.useState(subjects[0] || '')
  const [mode, setMode] = React.useState('work')
  const [timeLeft, setTimeLeft] = React.useState(defaultPresets[0].work * 60)
  const [running, setRunning] = React.useState(false)
  const [count, setCount] = React.useState(0)
  const [history, setHistory] = React.useState([])
  const intervalRef = React.useRef(null)

  // Custom preset form
  const [showCustom, setShowCustom] = React.useState(false)
  const [customLabel, setCustomLabel] = React.useState('')
  const [customWork, setCustomWork] = React.useState(25)
  const [customShort, setCustomShort] = React.useState(5)
  const [customLong, setCustomLong] = React.useState(15)

  const preset = presets[activePreset]
  const durations = { work: preset.work * 60, short: preset.short * 60, long: preset.long * 60 }
  const labels = { work: 'Foco', short: 'Descanso corto', long: 'Descanso largo' }
  const modeColors = { work: 'rgba(139,92,246,0.8)', short: 'rgba(34,197,94,0.8)', long: 'rgba(6,182,212,0.8)' }
  const modeGlows = { work: 'rgba(139,92,246,0.6)', short: 'rgba(34,197,94,0.6)', long: 'rgba(6,182,212,0.6)' }

  React.useEffect(() => {
    if (subjects.length && !subject) setSubject(subjects[0])
  }, [subjects])

  React.useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        setTimeLeft(t => {
          if (t <= 1) {
            clearInterval(intervalRef.current)
            setRunning(false)
            // Notificación sonora simple
            try { new Audio('data:audio/wav;base64,UklGRl9vT19XQVZFZm10IBAAAA').play() } catch(e) {}
            if (mode === 'work') {
              const newCount = count + 1
              setCount(newCount)
              const hrs = preset.work / 60
              setHistory(h => [...h, { subject, hrs, time: new Date().toLocaleTimeString() }])
              if (subject) onSessionComplete(subject, hrs)
              const nextMode = newCount % 4 === 0 ? 'long' : 'short'
              setMode(nextMode)
              // Auto-arrancar descanso después de 1.5s
              setTimeout(() => {
                setTimeLeft(durations[nextMode])
                setRunning(true)
              }, 1500)
            } else {
              setMode('work')
              setTimeout(() => {
                setTimeLeft(durations['work'])
                setRunning(true)
              }, 1500)
            }
            return 0
          }
          return t - 1
        })
      }, 1000)
    } else clearInterval(intervalRef.current)
    return () => clearInterval(intervalRef.current)
  }, [running, mode, count, preset])

  function switchPreset(i) {
    setActivePreset(i)
    setRunning(false)
    setMode('work')
    setTimeLeft(presets[i].work * 60)
  }

  function switchMode(m) {
    setMode(m)
    setRunning(false)
    setTimeLeft(durations[m])
  }

  function addCustomPreset() {
    if (!customLabel.trim()) return
    const newPreset = { label: customLabel.trim(), work: Number(customWork), short: Number(customShort), long: Number(customLong) }
    const updated = [...presets, newPreset]
    setPresets(updated)
    setShowCustom(false)
    setCustomLabel('')
    switchPreset(updated.length - 1)
  }

  function deletePreset(i) {
    if (presets.length <= 1) return
    const updated = presets.filter((_, idx) => idx !== i)
    setPresets(updated)
    switchPreset(0)
  }

  const mins = String(Math.floor(timeLeft / 60)).padStart(2, '0')
  const secs = String(timeLeft % 60).padStart(2, '0')
  const progress = 1 - timeLeft / durations[mode]
  const circumference = 2 * Math.PI * 90

  return (
    <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '24px' }}>
      <div style={glass.card}>
        <h2 style={styles.cardTitle}>Temporizador Pomodoro</h2>

        {/* Preset selector */}
        <div style={{ marginBottom: '20px' }}>
          <p style={styles.label}>Preset</p>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {presets.map((p, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <button onClick={() => switchPreset(i)} style={{
                  ...glass.pill, cursor: 'pointer', fontSize: '13px',
                  background: activePreset === i ? 'rgba(139,92,246,0.35)' : 'rgba(255,255,255,0.06)',
                  color: activePreset === i ? 'white' : 'rgba(255,255,255,0.5)',
                  border: `1px solid ${activePreset === i ? 'rgba(139,92,246,0.5)' : 'rgba(255,255,255,0.1)'}`,
                  fontWeight: activePreset === i ? '600' : '400',
                }}>
                  {p.label} <span style={{ opacity: 0.6, fontSize: '11px' }}>{p.work}m</span>
                </button>
                {i >= defaultPresets.length && (
                  <button onClick={() => deletePreset(i)} style={{ ...glass.dangerButton, padding: '4px 8px', fontSize: '11px' }}>✕</button>
                )}
              </div>
            ))}
            <button onClick={() => setShowCustom(s => !s)} style={{
              ...glass.pill, cursor: 'pointer', fontSize: '13px',
              background: showCustom ? 'rgba(6,182,212,0.2)' : 'rgba(255,255,255,0.05)',
              color: 'rgba(103,232,249,0.8)', border: '1px solid rgba(6,182,212,0.25)',
            }}>+ Custom</button>
          </div>
        </div>

        {/* Custom preset form */}
        {showCustom && (
          <div style={{ marginBottom: '20px', padding: '16px', background: 'rgba(6,182,212,0.07)', borderRadius: '20px', border: '1px solid rgba(6,182,212,0.2)', animation: 'fadeUp 0.2s ease-out' }}>
            <p style={styles.label}>Nuevo preset</p>
            <input placeholder="Nombre" value={customLabel} onChange={e => setCustomLabel(e.target.value)}
              style={{ ...glass.input, marginBottom: '10px' }} />
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : '1fr 1fr 1fr', gap: '8px', marginBottom: '12px' }}>
              <div>
                <p style={{ ...styles.label, marginBottom: '4px' }}>Foco (min)</p>
                <input type="number" min="1" max="120" value={customWork} onChange={e => setCustomWork(e.target.value)} style={{ ...glass.input }} />
              </div>
              <div>
                <p style={{ ...styles.label, marginBottom: '4px' }}>Desc. corto</p>
                <input type="number" min="1" max="60" value={customShort} onChange={e => setCustomShort(e.target.value)} style={{ ...glass.input }} />
              </div>
              <div>
                <p style={{ ...styles.label, marginBottom: '4px' }}>Desc. largo</p>
                <input type="number" min="1" max="60" value={customLong} onChange={e => setCustomLong(e.target.value)} style={{ ...glass.input }} />
              </div>
            </div>
            <button onClick={addCustomPreset} className="btn-hover" style={{ ...glass.button, width: '100%', fontSize: '14px' }}>Crear preset</button>
          </div>
        )}

        {/* Mode selector */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
          {Object.keys(durations).map(m => (
            <button key={m} onClick={() => switchMode(m)} style={{
              ...glass.pill, cursor: 'pointer', fontSize: '13px',
              background: mode === m ? `${modeColors[m].replace('0.8','0.25')}` : 'rgba(255,255,255,0.06)',
              color: mode === m ? 'white' : 'rgba(255,255,255,0.5)',
              border: `1px solid ${mode === m ? modeColors[m].replace('0.8','0.4') : 'rgba(255,255,255,0.1)'}`,
              fontWeight: mode === m ? '600' : '400',
            }}>{labels[m]}</button>
          ))}
        </div>

        {/* Timer ring */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '24px' }}>
          <div style={{ position: 'relative', width: '200px', height: '200px' }}>
            <svg width="200" height="200" style={{ transform: 'rotate(-90deg)' }}>
              <circle cx="100" cy="100" r="90" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8" />
              <circle cx="100" cy="100" r="90" fill="none"
                stroke={modeColors[mode]}
                strokeWidth="8" strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - progress)}
                style={{ transition: 'stroke-dashoffset 1s linear', filter: `drop-shadow(0 0 8px ${modeGlows[mode]})` }}
              />
            </svg>
            <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', textAlign: 'center' }}>
              <div style={{ fontSize: '44px', fontWeight: '700', color: 'white', lineHeight: 1, letterSpacing: '-0.02em' }}>{mins}:{secs}</div>
              <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.5)', marginTop: '4px' }}>{labels[mode]}</div>
              {running && <div style={{ fontSize: '11px', color: modeColors[mode], marginTop: '2px', animation: 'pulseGlow 2s infinite' }}>● EN CURSO</div>}
            </div>
          </div>
        </div>

        {/* Subject selector */}
        {subjects.length > 0 ? (
          <select value={subject} onChange={e => setSubject(e.target.value)} style={{ ...glass.input, marginBottom: '14px' }}>
            {subjects.map(s => <option key={s}>{s}</option>)}
          </select>
        ) : (
          <p style={{ color: 'rgba(255,255,255,0.35)', fontSize: '13px', marginBottom: '14px', textAlign: 'center' }}>Agrega materias en la pestaña Materias</p>
        )}

        <div style={{ display: 'flex', gap: '10px' }}>
          <button onClick={() => setRunning(r => !r)} className="btn-hover" style={{ ...glass.button, flex: 1 }}>
            {running ? '⏸ Pausar' : '▶ Iniciar'}
          </button>
          <button onClick={() => { setRunning(false); setMode('work'); setTimeLeft(durations['work']) }}
            style={{ ...glass.button, background: 'rgba(255,255,255,0.07)', flex: 0, minWidth: '48px' }}>↺</button>
        </div>

        <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'space-between', padding: '14px', background: 'rgba(255,255,255,0.04)', borderRadius: '16px' }}>
          <span style={{ color: 'rgba(255,255,255,0.5)', fontSize: '14px' }}>🍅 Pomodoros completados</span>
          <strong style={{ color: 'rgba(139,92,246,0.9)' }}>{count}</strong>
        </div>
      </div>

      {/* History */}
      <div style={glass.card}>
        <h2 style={styles.cardTitle}>Historial de hoy</h2>
        {history.length === 0 && <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '14px' }}>Completá tu primer pomodoro para verlo aquí</p>}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '500px', overflowY: 'auto' }}>
          {history.map((h, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', background: 'rgba(255,255,255,0.04)', borderRadius: '16px' }}>
              <div>
                <div style={{ fontWeight: '600', fontSize: '14px' }}>🍅 {h.subject}</div>
                <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '12px' }}>{h.time}</div>
              </div>
              <div style={{ color: 'rgba(139,92,246,0.9)', fontWeight: '700' }}>{preset.work} min</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ─── Session Row ──────────────────────────────────────────────────────────────

function SessionRow({ session, onDelete, onEdit, subjects, isMobile }) {
  const typeColors = {
    Teoría: 'rgba(96,165,250,0.7)', Práctica: 'rgba(34,197,94,0.7)',
    Parcial: 'rgba(239,68,68,0.7)', TP: 'rgba(251,191,36,0.7)', Lectura: 'rgba(167,139,250,0.7)',
  }
  const subjIdx = subjects.indexOf(session.subject)
  const color = SUBJECT_COLORS[subjIdx >= 0 ? subjIdx % SUBJECT_COLORS.length : 0]
  return (
    <div style={{
      padding: isMobile ? '12px 14px' : '16px 18px',
      background: 'rgba(255,255,255,0.04)',
      border: `1px solid ${color.border.replace('0.5', '0.15')}`,
      borderRadius: '20px',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: color.accent, flexShrink: 0 }} />
            <span style={{ fontWeight: '600', fontSize: isMobile ? '14px' : '15px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{session.subject}</span>
          </div>
          <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '12px' }}>{formatDate(session.session_date)}</span>
            {session.study_type && (
              <span style={{
                fontSize: '11px', padding: '2px 7px', borderRadius: '999px',
                background: typeColors[session.study_type]?.replace('0.7', '0.12') || 'rgba(255,255,255,0.08)',
                color: typeColors[session.study_type] || 'rgba(255,255,255,0.5)',
                border: `1px solid ${typeColors[session.study_type]?.replace('0.7', '0.3') || 'rgba(255,255,255,0.1)'}`,
              }}>{session.study_type}</span>
            )}
            {!isMobile && session.tags?.map(tag => (
              <span key={tag} style={{ fontSize: '11px', padding: '2px 8px', borderRadius: '999px', background: 'rgba(139,92,246,0.1)', color: 'rgba(196,181,253,0.8)', border: '1px solid rgba(139,92,246,0.2)' }}>{tag}</span>
            ))}
          </div>
          {session.notes && !isMobile && (
            <div style={{ color: 'rgba(255,255,255,0.35)', fontSize: '12px', marginTop: '4px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{session.notes}</div>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0, marginLeft: '10px' }}>
          <span style={{ fontWeight: '700', color: color.text, fontSize: isMobile ? '15px' : '18px' }}>{Number(session.hours).toFixed(1)}h</span>
          {!isMobile && <button onClick={() => onEdit(session)} style={{ ...glass.pill, cursor: 'pointer', fontSize: '13px', color: 'rgba(255,255,255,0.5)' }}>✎</button>}
          <button onClick={() => onDelete(session.id)} style={glass.dangerButton}>✕</button>
        </div>
      </div>
      {isMobile && (
        <button onClick={() => onEdit(session)} style={{ ...glass.ghostButton, marginTop: '8px', fontSize: '12px', padding: '6px 14px', width: '100%' }}>✎ Editar</button>
      )}
    </div>
  )
}

// ─── Edit Modal ───────────────────────────────────────────────────────────────

function EditModal({ session, onSave, onClose }) {
  const [hours, setHours] = React.useState(session.hours)
  const [notes, setNotes] = React.useState(session.notes || '')
  const [studyType, setStudyType] = React.useState(session.study_type || STUDY_TYPES[0])
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(5,8,22,0.7)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200 }} onClick={onClose}>
      <div style={{ ...glass.card, width: '440px', maxWidth: '92vw', animation: 'fadeUp 0.25s ease-out' }} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px' }}>
          <h2 style={{ margin: 0, fontSize: '20px', fontWeight: '700' }}>Editar sesión</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.5)', fontSize: '20px', cursor: 'pointer' }}>✕</button>
        </div>
        <p style={styles.label}>Materia: <strong style={{ color: 'white' }}>{session.subject}</strong></p>
        <label style={styles.label}>Horas</label>
        <input type="number" step="0.25" value={hours} onChange={e => setHours(e.target.value)} style={{ ...glass.input, marginBottom: '14px' }} />
        <label style={styles.label}>Tipo de estudio</label>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '14px' }}>
          {STUDY_TYPES.map(t => (
            <button key={t} onClick={() => setStudyType(t)} style={{
              ...glass.pill, cursor: 'pointer', fontSize: '13px',
              background: studyType === t ? 'rgba(139,92,246,0.3)' : 'rgba(255,255,255,0.06)',
              color: studyType === t ? 'white' : 'rgba(255,255,255,0.5)', border: 'none',
            }}>{t}</button>
          ))}
        </div>
        <label style={styles.label}>Notas</label>
        <textarea value={notes} onChange={e => setNotes(e.target.value)} style={{ ...glass.input, minHeight: '80px', marginBottom: '18px' }} />
        <button onClick={() => onSave(session.id, { hours: parseFloat(hours), notes, study_type: studyType })} className="btn-hover" style={{ ...glass.button, width: '100%' }}>Guardar cambios</button>
      </div>
    </div>
  )
}

// ─── Subjects Manager ─────────────────────────────────────────────────────────

function SubjectsManager({ subjects, onAdd, onDelete, isMobile }) {
  const [newName, setNewName] = React.useState('')

  function handleAdd() {
    const trimmed = newName.trim()
    if (!trimmed || subjects.includes(trimmed)) return
    onAdd(trimmed)
    setNewName('')
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '24px' }}>
      <div style={glass.card}>
        <h2 style={styles.cardTitle}>Agregar materia</h2>
        <label style={styles.label}>Nombre de la materia</label>
        <input
          value={newName}
          onChange={e => setNewName(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleAdd()}
          placeholder="Ej: Cálculo II"
          style={{ ...glass.input, marginBottom: '16px' }}
        />
        <button onClick={handleAdd} className="btn-hover" style={{ ...glass.button, width: '100%' }}>
          + Agregar materia
        </button>
        {subjects.length === 0 && (
          <div style={{ marginTop: '24px', padding: '20px', background: 'rgba(139,92,246,0.08)', borderRadius: '20px', border: '1px solid rgba(139,92,246,0.2)', textAlign: 'center' }}>
            <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '14px', margin: 0 }}>Todavía no tienes materias.<br />¡Agrega las que estás cursando!</p>
          </div>
        )}
      </div>
      <div style={glass.card}>
        <h2 style={styles.cardTitle}>Mis materias ({subjects.length})</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '450px', overflowY: 'auto' }}>
          {subjects.map((subj, i) => {
            const color = SUBJECT_COLORS[i % SUBJECT_COLORS.length]
            return (
              <div key={subj} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '14px 18px',
                background: color.bg,
                border: `1px solid ${color.border}`,
                borderRadius: '18px',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: color.accent, boxShadow: `0 0 8px ${color.glow}` }} />
                  <span style={{ fontWeight: '600', color: color.text }}>{subj}</span>
                </div>
                <button onClick={() => onDelete(subj)} style={glass.dangerButton}>✕</button>
              </div>
            )
          })}
          {subjects.length === 0 && <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '14px' }}>Sin materias todavía</p>}
        </div>
      </div>
    </div>
  )
}

// ─── Calendar & Notes ─────────────────────────────────────────────────────────

function CalendarNotes({ notes, subjects, onAddNote, onDeleteNote }) {
  const today = new Date()
  const [viewYear, setViewYear] = React.useState(today.getFullYear())
  const [viewMonth, setViewMonth] = React.useState(today.getMonth())
  const [selectedDate, setSelectedDate] = React.useState(null)
  const [showForm, setShowForm] = React.useState(false)
  const [noteText, setNoteText] = React.useState('')
  const [noteSubject, setNoteSubject] = React.useState('')
  const [noteType, setNoteType] = React.useState('nota') // nota | recordatorio | evento

  const daysInMonth = getDaysInMonth(viewYear, viewMonth)
  const firstDay = getFirstDayOfMonth(viewYear, viewMonth)
  const todayStr = today.toISOString().split('T')[0]

  const notesByDate = notes.reduce((acc, n) => {
    if (!acc[n.note_date]) acc[n.note_date] = []
    acc[n.note_date].push(n)
    return acc
  }, {})

  const typeColors = { nota: '#8b5cf6', recordatorio: '#fb923c', evento: '#06b6d4' }
  const typeLabels = { nota: '📝 Nota', recordatorio: '⏰ Recordatorio', evento: '📅 Evento' }

  function prevMonth() {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1) }
    else setViewMonth(m => m - 1)
  }
  function nextMonth() {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1) }
    else setViewMonth(m => m + 1)
  }

  function handleDayClick(day) {
    const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    setSelectedDate(dateStr)
    setShowForm(false)
  }

  function handleAddNote() {
    if (!noteText.trim() || !selectedDate) return
    onAddNote({
      note_date: selectedDate,
      content: noteText.trim(),
      subject_pin: noteSubject || null,
      note_type: noteType,
    })
    setNoteText('')
    setNoteSubject('')
    setNoteType('nota')
    setShowForm(false)
  }

  const selectedNotes = selectedDate ? (notesByDate[selectedDate] || []) : []

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '24px' }}>
      {/* Calendar */}
      <div style={glass.card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <button onClick={prevMonth} style={{ ...glass.ghostButton, padding: '8px 14px' }}>‹</button>
          <h2 style={{ ...styles.cardTitle, margin: 0 }}>{MONTHS_ES[viewMonth]} {viewYear}</h2>
          <button onClick={nextMonth} style={{ ...glass.ghostButton, padding: '8px 14px' }}>›</button>
        </div>

        {/* Day headers */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px', marginBottom: '8px' }}>
          {['Lu','Ma','Mi','Ju','Vi','Sá','Do'].map(d => (
            <div key={d} style={{ textAlign: 'center', fontSize: '11px', color: 'rgba(255,255,255,0.35)', fontWeight: '600', padding: '4px 0', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{d}</div>
          ))}
        </div>

        {/* Calendar grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px' }}>
          {Array(firstDay).fill(null).map((_, i) => <div key={`e${i}`} />)}
          {Array(daysInMonth).fill(null).map((_, i) => {
            const day = i + 1
            const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
            const isToday = dateStr === todayStr
            const isSelected = dateStr === selectedDate
            const dayNotes = notesByDate[dateStr] || []
            const hasNotes = dayNotes.length > 0
            return (
              <div key={day} onClick={() => handleDayClick(day)} style={{
                aspectRatio: '1', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                borderRadius: '12px', cursor: 'pointer', position: 'relative',
                background: isSelected ? 'linear-gradient(135deg, rgba(139,92,246,0.5), rgba(59,130,246,0.5))' : isToday ? 'rgba(139,92,246,0.15)' : 'rgba(255,255,255,0.03)',
                border: isToday ? '1px solid rgba(139,92,246,0.4)' : isSelected ? '1px solid rgba(139,92,246,0.6)' : '1px solid transparent',
                transition: 'all 0.18s',
                boxShadow: isSelected ? '0 4px 16px rgba(139,92,246,0.3)' : 'none',
              }}
              onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = 'rgba(255,255,255,0.07)' }}
              onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = isToday ? 'rgba(139,92,246,0.15)' : 'rgba(255,255,255,0.03)' }}
              >
                <span style={{ fontSize: '14px', fontWeight: isToday || isSelected ? '700' : '400', color: isSelected ? 'white' : isToday ? 'rgba(167,139,250,1)' : 'rgba(255,255,255,0.75)' }}>{day}</span>
                {hasNotes && (
                  <div style={{ display: 'flex', gap: '2px', marginTop: '2px' }}>
                    {dayNotes.slice(0, 3).map((n, ni) => (
                      <div key={ni} style={{ width: '4px', height: '4px', borderRadius: '50%', background: typeColors[n.note_type] || '#8b5cf6' }} />
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* Legend */}
        <div style={{ display: 'flex', gap: '16px', marginTop: '20px', flexWrap: 'wrap' }}>
          {Object.entries(typeColors).map(([type, color]) => (
            <div key={type} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: color }} />
              <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.4)', textTransform: 'capitalize' }}>{type}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Notes panel */}
      <div style={glass.card}>
        {selectedDate ? (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ ...styles.cardTitle, margin: 0 }}>{formatDate(selectedDate)}</h2>
              <button onClick={() => setShowForm(f => !f)} className="btn-hover" style={{ ...glass.button, padding: '10px 18px', fontSize: '13px' }}>
                {showForm ? 'Cancelar' : '+ Agregar'}
              </button>
            </div>

            {showForm && (
              <div style={{ marginBottom: '20px', padding: '18px', background: 'rgba(139,92,246,0.08)', borderRadius: '20px', border: '1px solid rgba(139,92,246,0.2)', animation: 'fadeUp 0.2s ease-out' }}>
                {/* Type selector */}
                <div style={{ display: 'flex', gap: '6px', marginBottom: '14px' }}>
                  {Object.entries(typeLabels).map(([type, label]) => (
                    <button key={type} onClick={() => setNoteType(type)} style={{
                      ...glass.pill, cursor: 'pointer', fontSize: '12px', padding: '6px 12px',
                      background: noteType === type ? `${typeColors[type]}33` : 'rgba(255,255,255,0.05)',
                      color: noteType === type ? typeColors[type] : 'rgba(255,255,255,0.45)',
                      border: `1px solid ${noteType === type ? typeColors[type] + '66' : 'rgba(255,255,255,0.1)'}`,
                    }}>{label}</button>
                  ))}
                </div>
                <textarea
                  value={noteText}
                  onChange={e => setNoteText(e.target.value)}
                  placeholder="Escribe tu nota, recordatorio o evento..."
                  style={{ ...glass.input, minHeight: '90px', marginBottom: '12px' }}
                />
                {subjects.length > 0 && (
                  <>
                    <label style={{ ...styles.label, marginBottom: '8px' }}>📌 Vincular materia (opcional)</label>
                    <select value={noteSubject} onChange={e => setNoteSubject(e.target.value)} style={{ ...glass.input, marginBottom: '12px' }}>
                      <option value="">Sin materia</option>
                      {subjects.map(s => <option key={s}>{s}</option>)}
                    </select>
                  </>
                )}
                <button onClick={handleAddNote} className="btn-hover" style={{ ...glass.button, width: '100%', fontSize: '14px' }}>
                  Guardar
                </button>
              </div>
            )}

            {selectedNotes.length === 0 && !showForm && (
              <div style={{ textAlign: 'center', padding: '40px 20px', color: 'rgba(255,255,255,0.3)', fontSize: '14px' }}>
                <div style={{ fontSize: '36px', marginBottom: '12px' }}>📋</div>
                <p>Sin notas para este día.</p>
                <p>¡Agrega una!</p>
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '380px', overflowY: 'auto' }}>
              {selectedNotes.map(note => {
                const color = typeColors[note.note_type] || '#8b5cf6'
                const subjIdx = subjects.indexOf(note.subject_pin)
                const subjColor = subjIdx >= 0 ? SUBJECT_COLORS[subjIdx % SUBJECT_COLORS.length] : null
                return (
                  <div key={note.id} style={{
                    padding: '14px 16px',
                    background: `${color}11`,
                    border: `1px solid ${color}33`,
                    borderRadius: '18px',
                    borderLeft: `3px solid ${color}`,
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                      <span style={{ fontSize: '11px', color: color, fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                        {typeLabels[note.note_type] || note.note_type}
                      </span>
                      <button onClick={() => onDeleteNote(note.id)} style={{ ...glass.dangerButton, padding: '4px 8px', fontSize: '12px' }}>✕</button>
                    </div>
                    <p style={{ color: 'rgba(255,255,255,0.85)', fontSize: '14px', lineHeight: 1.6, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{note.content}</p>
                    {note.subject_pin && (
                      <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {subjColor && <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: subjColor.accent }} />}
                        <span style={{ fontSize: '12px', color: subjColor ? subjColor.text : 'rgba(255,255,255,0.4)' }}>📌 {note.subject_pin}</span>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </>
        ) : (
          <div style={{ textAlign: 'center', padding: '60px 20px', color: 'rgba(255,255,255,0.3)' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>📅</div>
            <p style={{ fontSize: '15px' }}>Seleccioná un día en el calendario para ver o agregar notas</p>
          </div>
        )}
      </div>
    </div>
  )
}

  // ─── Styles ───────────────────────────────────────────────────────────────────

  const styles = {
    container: {
      maxWidth: '1600px',
      margin: '0 auto',
      position: 'relative',
      width: '100%',
    },
    header: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: '40px',
      flexWrap: 'wrap',
      gap: '20px',
    },
    title: {
      fontSize: '58px',
      fontWeight: '800',
      margin: 0,
      background: 'linear-gradient(135deg, #ffffff 0%, rgba(167,139,250,0.9) 50%, rgba(96,165,250,0.8) 100%)',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      backgroundClip: 'text',
      letterSpacing: '-0.03em',
      lineHeight: 1,
    },
    subtitle: {
      color: 'rgba(255,255,255,0.3)',
      margin: '10px 0 0',
      fontSize: '16px',
      letterSpacing: '0.01em',
    },
    cardTitle: {
      margin: '0 0 24px 0',
      fontSize: '18px',
      fontWeight: '700',
      color: 'rgba(255,255,255,0.9)',
      letterSpacing: '-0.01em',
    },
    label: {
      display: 'block',
      fontSize: '11px',
      fontWeight: '600',
      color: 'rgba(255,255,255,0.35)',
      textTransform: 'uppercase',
      letterSpacing: '0.1em',
      marginBottom: '8px',
    },
  }

  const pageBase = {
    minHeight: '100vh',
    width: '100%',
    fontFamily: '"SF Pro Display", -apple-system, "Inter", "Helvetica Neue", sans-serif',
    color: 'rgba(255,255,255,0.88)',
    position: 'relative',
    boxSizing: 'border-box',
  }


// ─── Main App ─────────────────────────────────────────────────────────────────

export default function App({ session }) {
  const [sessions, setSessions] = React.useState([])
  const [subjects, setSubjects] = React.useState([])
  const [notes, setNotes] = React.useState([])
  const [loading, setLoading] = React.useState(true)
  const [tab, setTab] = React.useState('dashboard')
  const isMobile = useIsMobile()
  const pagePadding = isMobile ? '24px 16px 80px' : '40px 32px 80px'

  // Form state
  const [subject, setSubject] = React.useState('')
  const [hours, setHours] = React.useState('')
  const [date, setDate] = React.useState(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`
  })
  const [sessionNotes, setSessionNotes] = React.useState('')
  const [studyType, setStudyType] = React.useState(STUDY_TYPES[0])
  const [selectedTags, setSelectedTags] = React.useState([])

  // Goals
  const [weeklyGoal, setWeeklyGoal] = React.useState(() => {
    const saved = localStorage.getItem('weeklyGoal')
    return saved ? Number(saved) : 25
  })

  const [subjectGoals, setSubjectGoals] = React.useState(() => {
    const saved = localStorage.getItem('subjectGoals')
    return saved ? JSON.parse(saved) : {}
  })

  React.useEffect(() => {
    localStorage.setItem('weeklyGoal', weeklyGoal)
  }, [weeklyGoal])

  React.useEffect(() => {
    localStorage.setItem('subjectGoals', JSON.stringify(subjectGoals))
  }, [subjectGoals])

  const [editingGoals, setEditingGoals] = React.useState(false)

  // Modals
  const [selectedDay, setSelectedDay] = React.useState(null)
  const [editingSession, setEditingSession] = React.useState(null)

  React.useEffect(() => { fetchAll() }, [])

  async function fetchAll() {
    setLoading(true)
    const [sessionsRes, subjectsRes, notesRes] = await Promise.all([
      supabase.from('study_sessions').select('*').order('session_date', { ascending: false }),
      supabase.from('subjects').select('name').order('created_at'),
      supabase.from('notes').select('*').order('note_date', { ascending: false }),
    ])
    if (!sessionsRes.error) setSessions(sessionsRes.data || [])
    if (!subjectsRes.error) {
      const names = (subjectsRes.data || []).map(r => r.name)
      setSubjects(names)
      if (names.length && !subject) setSubject(names[0])
    }
    if (!notesRes.error) setNotes(notesRes.data || [])
    setLoading(false)
  }

  async function addSubject(name) {
    const { error } = await supabase.from('subjects').insert([{ name, user_id: session.user.id }])
    if (!error) {
      setSubjects(prev => {
        const updated = [...prev, name]
        if (!subject) setSubject(name)
        return updated
      })
    }
  }

  async function deleteSubject(name) {
    await supabase.from('subjects').delete().eq('name', name)
    setSubjects(prev => prev.filter(s => s !== name))
    if (subject === name) setSubject(subjects.filter(s => s !== name)[0] || '')
  }

  async function addSession() {
    if (!subject || !hours || !date) return
    const payload = {
      subject, hours: parseFloat(hours),
      session_date: date, notes: sessionNotes || null,
      study_type: studyType, tags: selectedTags.length ? selectedTags : null,
      user_id: session.user.id,
    }
    const { error } = await supabase.from('study_sessions').insert([payload])
    if (!error) { setHours(''); setSessionNotes(''); setSelectedTags([]); fetchAll() }
  }

  async function addPomodoroSession(subj, hrs) {
    const now = new Date()
    const today = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`
    await supabase.from('study_sessions').insert([{ 
      subject: subj, hours: hrs, session_date: today, 
      study_type: 'Práctica', notes: 'Registrado automáticamente desde Pomodoro', 
      user_id: session.user.id,
    }])
    fetchAll()
  }

  async function deleteSession(id) {
    await supabase.from('study_sessions').delete().eq('id', id)
    fetchAll()
  }

  async function updateSession(id, updates) {
    await supabase.from('study_sessions').update(updates).eq('id', id)
    setEditingSession(null)
    fetchAll()
  }

  async function addNote(noteData) {
    const { error } = await supabase.from('notes').insert([{ ...noteData, user_id: session.user.id }])
    if (!error) fetchAll()
  }

  async function deleteNote(id) {
    await supabase.from('notes').delete().eq('id', id)
    fetchAll()
  }

  async function handleLogout() {
    await supabase.auth.signOut()
  }

  function toggleTag(tag) {
    setSelectedTags(ts => ts.includes(tag) ? ts.filter(t => t !== tag) : [...ts, tag])
  }

  // ── Derived data ──────────────────────────────────────────────────────────

  const weekSessions = sessions.filter(s => isSameWeek(s.session_date))
  const totalHours = weekSessions.reduce((acc, s) => acc + Number(s.hours), 0)
  const grouped = weekSessions.reduce((acc, s) => { acc[s.subject] = (acc[s.subject] || 0) + Number(s.hours); return acc }, {})
  const progress = Math.min((totalHours / weeklyGoal) * 100, 100)
  const streak = getConsecutiveDays(sessions)
  const activeDays = new Set(weekSessions.map(s => s.session_date)).size
  const dailyAvg = activeDays > 0 ? totalHours / activeDays : 0
  const topSubject = Object.entries(grouped).sort((a, b) => b[1] - a[1])[0]
  const prevWeekRef = new Date()
  prevWeekRef.setDate(prevWeekRef.getDate() - 7)
  const prevSessions = sessions.filter(s => isSameWeek(s.session_date, prevWeekRef))
  const prevTotal = prevSessions.reduce((acc, s) => acc + Number(s.hours), 0)
  const weekChange = prevTotal > 0 ? ((totalHours - prevTotal) / prevTotal * 100).toFixed(0) : null
  const daySessions = selectedDay ? sessions.filter(s => s.session_date === selectedDay) : []

  const TABS = [
    { id: 'dashboard', label: 'Dashboard', icon: '◉' },
    { id: 'subjects', label: 'Materias', icon: '📚' },
    { id: 'sessions', label: 'Sesiones', icon: '＋' },
    { id: 'notes', label: 'Notas', icon: '📅' },
    { id: 'stats', label: 'Estadísticas', icon: '◈' },
    { id: 'goals', label: 'Metas', icon: '◎' },
    { id: 'pomodoro', label: 'Pomodoro', icon: '⏱' },
  ]

  if (loading) {
    return (
      <>
        <GlobalStyles />
        <Background />
        <div style={{ ...styles.page, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
          <div style={{ textAlign: 'center', animation: 'fadeUp 0.5s ease-out' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px', animation: 'pulseGlow 2s ease-in-out infinite' }}>✦</div>
            <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '16px' }}>Cargando Study Tracker…</p>
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      <GlobalStyles />
      <Background />
      <div style={{ ...pageBase, padding: pagePadding }}>
        <div style={styles.container}>
          {/* Header */}
          <div style={{
            ...styles.header,
            marginBottom: isMobile ? '24px' : '40px',
            flexDirection: isMobile ? 'column' : 'row',
          }}>
            <div>
               <div style={{ display: isMobile ? 'grid' : 'flex', gridTemplateColumns: isMobile ? '100px 1fr' : undefined, columnGap: isMobile ? '16px' : undefined, alignItems: isMobile ? 'center' : 'flex-start', marginBottom: '8px', width: '100%', minHeight: isMobile ? '100px' : undefined }}>
                  <img
                    src={'/logo-highcontrast-black.png'}
                    alt="Velin"
                    style={{
                      width: '100px',
                      height: '100px',
                      objectFit: 'contain',
                      filter: 'drop-shadow(0 0 12px rgba(139,92,246,0.5))',
                    }}
                  />
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
                    <h1 style={{
                      ...styles.title,
                      fontSize: isMobile ? '42px' : '58px',
                      margin: 0,
                    }}>Velin</h1>
                  </div>
                </div>          
              </div>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
              {streak > 0 && (
                <div style={{ ...glass.pill, color: 'rgba(251,191,36,0.95)', borderColor: 'rgba(251,191,36,0.3)', boxShadow: '0 0 16px rgba(251,191,36,0.15)' }}>
                  🔥 {streak} días seguidos
                </div>
              )}
              <div style={{ ...glass.pill, color: 'rgba(255,255,255,0.6)' }}>
                {MONTHS_ES[new Date().getMonth()]} {new Date().getFullYear()}
              </div>
              {/* Avatar + logout */}
              {session?.user?.user_metadata?.avatar_url && (
                <img
                  src={session.user.user_metadata.avatar_url}
                  alt="avatar"
                  style={{ width: '36px', height: '36px', borderRadius: '50%', border: '2px solid rgba(139,92,246,0.5)', boxShadow: '0 0 12px rgba(139,92,246,0.3)' }}
                />
              )}
              <button onClick={handleLogout} style={{ ...glass.ghostButton, fontSize: '13px', padding: '8px 16px' }}>
                Salir
              </button>
            </div>
          </div>

          <TabBar tabs={TABS} active={tab} onChange={setTab} isMobile={isMobile} />

          {/* ── Dashboard ──────────────────────────────────────────────────── */}
          {tab === 'dashboard' && (
            <>
              <div style={{
                display: 'grid',
                gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(auto-fit, minmax(190px, 1fr))',
                gap: isMobile ? '10px' : '18px',
                marginBottom: isMobile ? '16px' : '28px'
              }}>
                <StatCard label="Horas esta semana" value={`${totalHours.toFixed(1)}h`} isMobile={isMobile}
                  sub={weekChange !== null ? `${weekChange > 0 ? '+' : ''}${weekChange}% vs semana anterior` : 'Primera semana'}
                  accentColor="rgba(139,92,246,0.2)" />
                <StatCard label="Días activos" value={activeDays} sub="esta semana" accentColor="rgba(34,197,94,0.15)" isMobile={isMobile} />
                <StatCard label="Promedio diario" value={`${dailyAvg.toFixed(1)}h`} sub="por día activo" accentColor="rgba(6,182,212,0.15)" isMobile={isMobile} />
                <StatCard label="Racha actual" value={`${streak}d`} sub="días consecutivos" accentColor="rgba(251,191,36,0.15)" isMobile={isMobile} />
                {topSubject && <StatCard label="Materia top" value={topSubject[0]} sub={`${topSubject[1].toFixed(1)}h esta semana`} accentColor="rgba(236,72,153,0.15)" isMobile={isMobile} />}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '2fr 1fr', gap: isMobile ? '14px' : '24px', marginBottom: isMobile ? '14px' : '28px' }}>
                <div style={glass.card}>
                  <h2 style={styles.cardTitle}>Actividad — últimas 14 semanas</h2>
                  <Heatmap sessions={sessions} onDayClick={setSelectedDay} />
                </div>
                <div style={glass.card}>
                  <h2 style={styles.cardTitle}>Meta semanal</h2>
                  <div style={{ textAlign: 'center', marginBottom: '20px' }}>
                    <span style={{ fontSize: '52px', fontWeight: '800', color: 'white', letterSpacing: '-0.03em' }}>{totalHours.toFixed(1)}</span>
                    <span style={{ color: 'rgba(255,255,255,0.35)', fontSize: '22px' }}>/{weeklyGoal}h</span>
                  </div>
                  <div style={{ height: '10px', background: 'rgba(255,255,255,0.06)', borderRadius: '999px', overflow: 'hidden', marginBottom: '12px' }}>
                    <div style={{
                      height: '100%', width: `${progress}%`,
                      background: 'linear-gradient(90deg, rgba(139,92,246,0.9), rgba(59,130,246,1))',
                      borderRadius: '999px', transition: 'width 0.7s cubic-bezier(0.34,1.56,0.64,1)',
                      boxShadow: '0 0 16px rgba(139,92,246,0.5)',
                    }} />
                  </div>
                  <p style={{ color: 'rgba(255,255,255,0.35)', fontSize: '13px', textAlign: 'center' }}>
                    {progress.toFixed(0)}% completado — faltan {Math.max(weeklyGoal - totalHours, 0).toFixed(1)}h
                  </p>
                </div>
              </div>

              <div style={glass.card}>
                <h2 style={styles.cardTitle}>Sesiones recientes</h2>
                {weekSessions.length === 0 && (
                  <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '14px' }}>No hay sesiones esta semana. ¡Empezá a registrar!</p>
                )}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {weekSessions.slice(0, 5).map(s => (
                    <SessionRow key={s.id} session={s} onDelete={deleteSession} onEdit={setEditingSession} subjects={subjects} isMobile={isMobile} />
                  ))}
                </div>
                {weekSessions.length > 5 && (
                  <button onClick={() => setTab('sessions')} className="btn-hover" style={{ ...glass.button, marginTop: '14px', background: 'rgba(255,255,255,0.06)' }}>
                    Ver todas ({weekSessions.length})
                  </button>
                )}
              </div>
            </>
          )}

          {/* ── Subjects ───────────────────────────────────────────────────── */}
          {tab === 'subjects' && (
            <SubjectsManager subjects={subjects} onAdd={addSubject} onDelete={deleteSubject} isMobile={isMobile} />
          )}

          {/* ── Sessions ───────────────────────────────────────────────────── */}
          {tab === 'sessions' && (
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '24px' }}>
              <div style={glass.card}>
                <h2 style={styles.cardTitle}>Nueva sesión</h2>

                {subjects.length === 0 ? (
                  <div style={{ padding: '24px', background: 'rgba(139,92,246,0.08)', borderRadius: '20px', border: '1px solid rgba(139,92,246,0.2)', textAlign: 'center', marginBottom: '16px' }}>
                    <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '14px', margin: '0 0 12px' }}>Primero agrega materias en la pestaña <strong style={{ color: 'rgba(167,139,250,0.9)' }}>Materias</strong></p>
                    <button onClick={() => setTab('subjects')} className="btn-hover" style={{ ...glass.button, fontSize: '13px', padding: '10px 20px' }}>Ir a Materias →</button>
                  </div>
                ) : (
                  <>
                    <label style={styles.label}>Materia</label>
                    <select value={subject} onChange={e => setSubject(e.target.value)} style={{ ...glass.input, marginBottom: '14px' }}>
                      {subjects.map(s => <option key={s}>{s}</option>)}
                    </select>
                  </>
                )}

                <label style={styles.label}>Horas</label>
                <input type="number" step="0.25" min="0.25" max="12" placeholder="2.5"
                  value={hours} onChange={e => setHours(e.target.value)} style={{ ...glass.input, marginBottom: '14px' }} />

                <label style={styles.label}>Fecha</label>
                <input type="date" value={date} onChange={e => setDate(e.target.value)} style={{ ...glass.input, marginBottom: '14px' }} />

                <label style={styles.label}>Tipo de estudio</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '14px' }}>
                  {STUDY_TYPES.map(t => (
                    <button key={t} onClick={() => setStudyType(t)} style={{
                      ...glass.pill, fontSize: '13px', cursor: 'pointer',
                      background: studyType === t ? 'rgba(139,92,246,0.3)' : 'rgba(255,255,255,0.06)',
                      color: studyType === t ? 'white' : 'rgba(255,255,255,0.5)',
                      border: `1px solid ${studyType === t ? 'rgba(139,92,246,0.4)' : 'rgba(255,255,255,0.1)'}`,
                    }}>{t}</button>
                  ))}
                </div>

                <label style={styles.label}>Tags</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '14px' }}>
                  {TAGS.map(tag => (
                    <button key={tag} onClick={() => toggleTag(tag)} style={{
                      ...glass.pill, fontSize: '13px', cursor: 'pointer',
                      background: selectedTags.includes(tag) ? 'rgba(6,182,212,0.2)' : 'rgba(255,255,255,0.06)',
                      color: selectedTags.includes(tag) ? 'rgba(103,232,249,1)' : 'rgba(255,255,255,0.5)',
                      border: `1px solid ${selectedTags.includes(tag) ? 'rgba(6,182,212,0.35)' : 'rgba(255,255,255,0.1)'}`,
                    }}>{tag}</button>
                  ))}
                </div>

                <label style={styles.label}>Notas (opcional)</label>
                <textarea placeholder="¿Qué estudiaste hoy?"
                  value={sessionNotes} onChange={e => setSessionNotes(e.target.value)}
                  style={{ ...glass.input, minHeight: '80px', marginBottom: '18px' }} />

                <button onClick={addSession} className="btn-hover" style={{ ...glass.button, width: '100%' }}
                  disabled={!subject || !hours || !date}>
                  Guardar sesión
                </button>
              </div>

              <div style={glass.card}>
                <h2 style={styles.cardTitle}>Historial</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '600px', overflowY: 'auto' }}>
                  {sessions.length === 0 && <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '14px' }}>Sin sesiones todavía</p>}
                  {sessions.map(s => (
                    <SessionRow key={s.id} session={s} onDelete={deleteSession} onEdit={setEditingSession} subjects={subjects} isMobile={isMobile} />
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ── Notes / Calendar ───────────────────────────────────────────── */}
          {tab === 'notes' && (
            <CalendarNotes notes={notes} subjects={subjects} onAddNote={addNote} onDeleteNote={deleteNote} />
          )}

          {/* ── Stats ──────────────────────────────────────────────────────── */}
          {tab === 'stats' && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '24px', marginBottom: '24px' }}>
                <div style={glass.card}>
                  <h2 style={styles.cardTitle}>Horas por semana (últimas 12)</h2>
                  <WeeklyChart sessions={sessions} />
                </div>
                <div style={glass.card}>
                  <h2 style={styles.cardTitle}>Distribución por materia</h2>
                  <SubjectChart sessions={sessions} subjects={subjects} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '24px' }}>
                <div style={glass.card}>
                  <h2 style={styles.cardTitle}>Días más productivos</h2>
                  <DayOfWeekChart sessions={sessions} />
                </div>
                <div style={glass.card}>
                  <h2 style={styles.cardTitle}>Comparativa semanal</h2>
                  <ComparisonCard current={totalHours} previous={prevTotal} />
                </div>
              </div>
            </>
          )}

          {/* ── Goals ──────────────────────────────────────────────────────── */}
          {tab === 'goals' && (
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '24px' }}>
              <div style={glass.card}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                  <h2 style={{ ...styles.cardTitle, margin: 0 }}>Metas</h2>
                  <button onClick={() => setEditingGoals(e => !e)} style={{ ...glass.pill, cursor: 'pointer', fontSize: '13px', color: 'rgba(255,255,255,0.7)' }}>
                    {editingGoals ? 'Guardar' : 'Editar'}
                  </button>
                </div>
                <label style={styles.label}>Meta semanal global</label>
                {editingGoals
                  ? <input type="number" value={weeklyGoal} onChange={e => setWeeklyGoal(Number(e.target.value))} style={{ ...glass.input, marginBottom: '24px' }} />
                  : <div style={{ fontSize: '40px', fontWeight: '800', marginBottom: '24px', letterSpacing: '-0.02em' }}>{weeklyGoal}h</div>
                }
                <div style={{ height: '1px', background: 'rgba(255,255,255,0.07)', marginBottom: '20px' }} />
                <p style={styles.label}>Metas por materia</p>
                {subjects.map(subj => (
                  <div key={subj} style={{ marginBottom: '16px' }}>
                    {editingGoals ? (
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                        <span style={{ minWidth: '130px', fontSize: '14px', color: 'rgba(255,255,255,0.8)' }}>{subj}</span>
                        <input type="number" placeholder="0" value={subjectGoals[subj] || ''}
                          onChange={e => setSubjectGoals(g => ({ ...g, [subj]: Number(e.target.value) }))}
                          style={{ ...glass.input, marginBottom: 0 }} />
                      </div>
                    ) : (
                      subjectGoals[subj] > 0 && (
                        <ProgressBar label={subj} value={grouped[subj] || 0} max={subjectGoals[subj]} />
                      )
                    )}
                  </div>
                ))}
                {subjects.length === 0 && <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '14px' }}>Agrega materias primero</p>}
              </div>
              <div style={glass.card}>
                <h2 style={styles.cardTitle}>Progreso semanal</h2>
                <ProgressBar label="Total semanal" value={totalHours} max={weeklyGoal} />
                <div style={{ height: '1px', background: 'rgba(255,255,255,0.07)', margin: '20px 0' }} />
                {Object.entries(grouped).map(([subj, hrs]) => (
                  <ProgressBar key={subj} label={subj} value={hrs} max={subjectGoals[subj] || weeklyGoal}
                    color="linear-gradient(90deg, rgba(6,182,212,0.7), rgba(59,130,246,0.9))" />
                ))}
              </div>
            </div>
          )}

          {/* ── Pomodoro ───────────────────────────────────────────────────── */}
          {tab === 'pomodoro' && (
            <PomodoroTimer onSessionComplete={addPomodoroSession} subjects={subjects} isMobile={isMobile} />
          )}
        </div>

        {/* Day modal */}
        {selectedDay && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(5,8,22,0.7)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200 }} onClick={() => setSelectedDay(null)}>
            <div style={{ ...glass.card, width: '420px', maxWidth: '92vw', animation: 'fadeUp 0.25s ease-out' }} onClick={e => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
                <h2 style={{ margin: 0, fontSize: '20px', fontWeight: '700' }}>{formatDate(selectedDay)}</h2>
                <button onClick={() => setSelectedDay(null)} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.5)', fontSize: '20px', cursor: 'pointer' }}>✕</button>
              </div>
              {daySessions.length === 0
                ? <p style={{ color: 'rgba(255,255,255,0.3)' }}>Sin sesiones este día</p>
                : daySessions.map(s => <SessionRow key={s.id} session={s} onDelete={deleteSession} onEdit={setEditingSession} subjects={subjects} isMobile={isMobile} />)
              }
            </div>
          </div>
        )}

        {editingSession && (
          <EditModal session={editingSession} onSave={updateSession} onClose={() => setEditingSession(null)} />
        )}

        {/* Watermark */}
        <div style={{
          textAlign: 'center',
          padding: '40px 0 0',
          color: 'rgba(255,255,255,0.15)',
          fontSize: '12px',
          letterSpacing: '0.08em',
          userSelect: 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '10px',
        }}>
          <img src={'/logo-highcontrast-black.png'} alt="" style={{ width: '18px', height: '18px', objectFit: 'contain', opacity: 0.3 }} />
          <span>Velin · Creado por </span>
          <a
            href="https://github.com/ezexwrn"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: 'rgba(167,139,250,0.35)', textDecoration: 'none', transition: 'color 0.2s' }}
            onMouseEnter={e => e.currentTarget.style.color = 'rgba(167,139,250,0.8)'}
            onMouseLeave={e => e.currentTarget.style.color = 'rgba(167,139,250,0.35)'}
          >
            ezexwrn
          </a>
          <span>· © {new Date().getFullYear()} Todos los derechos reservados</span>
        </div>
      </div>
    </>
  )
} 