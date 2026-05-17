import { useEffect, useState, useRef } from 'react'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell,
} from 'recharts'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'

const CAT_CONFIG = {
  Educational: { color: '#10b981', icon: '📚', bg: 'from-emerald-500/20 to-emerald-500/5', border: 'border-emerald-500/30', text: 'text-emerald-400' },
  Entertainment: { color: '#f59e0b', icon: '🎬', bg: 'from-amber-500/20 to-amber-500/5', border: 'border-amber-500/30', text: 'text-amber-400' },
  Toxic: { color: '#ef4444', icon: '☠️', bg: 'from-red-500/20 to-red-500/5', border: 'border-red-500/30', text: 'text-red-400' },
}

function formatDate(dateStr) {
  const d = new Date(dateStr)
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr)
  const m = Math.floor(diff / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return m + 'm ago'
  const h = Math.floor(m / 60)
  if (h < 24) return h + 'h ago'
  return Math.floor(h / 24) + 'd ago'
}

function AnimatedNumber({ value, duration = 1200 }) {
  const [display, setDisplay] = useState(0)
  const frameRef = useRef(null)
  useEffect(() => {
    const start = performance.now()
    const to = value ?? 0
    const step = (now) => {
      const progress = Math.min((now - start) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(Math.round(to * eased))
      if (progress < 1) frameRef.current = requestAnimationFrame(step)
    }
    frameRef.current = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frameRef.current)
  }, [value, duration])
  return display.toLocaleString()
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  const val = payload[0].value
  return (
    <div style={{ background: '#0d1117', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, padding: '10px 14px' }}>
      <p style={{ color: '#94a3b8', fontSize: 11, marginBottom: 4 }}>{label}</p>
      <p style={{ color: val >= 0 ? '#a5b4fc' : '#f87171', fontSize: 18, fontWeight: 800 }}>
        {val >= 0 ? '+' : ''}{val} pts
      </p>
    </div>
  )
}

function Skeleton({ className }) {
  return <div className={'animate-pulse bg-white/5 rounded-lg ' + className} />
}

export default function DashboardPage() {
  const { user } = useAuth()
  const [score, setScore] = useState(null)
  const [dailyData, setDailyData] = useState([])
  const [recentSessions, setRecentSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [lastUpdated, setLastUpdated] = useState(null)

  const fetchAll = async () => {
    try {
      setError(null)
      const [scoreRes, dailyRes, historyRes] = await Promise.all([
        api.get('/user-score'),
        api.get('/history/daily-scores'),
        api.get('/history?page=1&page_size=6'),
      ])
      setScore(scoreRes.data)
      setDailyData(
        [...dailyRes.data].reverse().map(d => ({ ...d, date: formatDate(d.date) }))
      )
      setRecentSessions(historyRes.data.sessions || [])
      setLastUpdated(new Date())
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load dashboard data. Is the backend running?')
      console.error('Dashboard fetch error:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAll()
    const interval = setInterval(fetchAll, 30000)
    return () => clearInterval(interval)
  }, [])

  const pieData = score
    ? [
      { name: 'Educational', value: score.educational_count },
      { name: 'Entertainment', value: score.entertainment_count },
      { name: 'Toxic', value: score.toxic_count },
    ].filter(d => d.value > 0)
    : []

  const totalVisits = (score?.educational_count ?? 0) + (score?.entertainment_count ?? 0) + (score?.toxic_count ?? 0)
  const mindHealthPct = totalVisits > 0 ? Math.round((score.educational_count / totalVisits) * 100) : 0
  const scoreVal = score?.total_score ?? 0
  const scoreLevel = scoreVal >= 100 ? 'Genius' : scoreVal >= 50 ? 'Explorer' : scoreVal >= 20 ? 'Learner' : 'Beginner'
  const scoreLevelColor = scoreVal >= 100 ? 'text-violet-400' : scoreVal >= 50 ? 'text-indigo-400' : scoreVal >= 20 ? 'text-blue-400' : 'text-slate-400'

  return (
    <div className="min-h-screen" style={{ background: '#060910', fontFamily: 'system-ui, sans-serif' }}>
      {/* Ambient glows */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div style={{ position: 'absolute', top: -160, left: -160, width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(circle, rgba(99,102,241,0.12) 0%, transparent 70%)' }} />
        <div style={{ position: 'absolute', top: '50%', right: -160, width: 320, height: 320, borderRadius: '50%', background: 'radial-gradient(circle, rgba(139,92,246,0.08) 0%, transparent 70%)' }} />
        <div style={{ position: 'absolute', bottom: -80, left: '33%', width: 260, height: 260, borderRadius: '50%', background: 'radial-gradient(circle, rgba(16,185,129,0.07) 0%, transparent 70%)' }} />
      </div>

      <div className="relative z-10 p-6 lg:p-8 max-w-7xl mx-auto">

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <p className="text-xs font-semibold tracking-widest uppercase text-indigo-400 opacity-70 mb-1">LexiSentry</p>
            <h1 className="text-2xl lg:text-3xl font-bold text-white">
              {user?.username ? <>Welcome back, <span className="text-indigo-300">{user.username}</span> 👋</> : 'Dashboard'}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            {lastUpdated && (
              <span className="hidden sm:block text-xs text-slate-600">Updated {timeAgo(lastUpdated)}</span>
            )}
            <button
              onClick={fetchAll}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs transition-all"
              style={{ background: 'rgba(255,255,255,0.04)', borderColor: 'rgba(255,255,255,0.08)', color: '#94a3b8' }}
            >
              ↻ Refresh
            </button>
          </div>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="mb-6 px-4 py-3 rounded-xl border text-sm flex items-center gap-2" style={{ background: 'rgba(239,68,68,0.08)', borderColor: 'rgba(239,68,68,0.2)', color: '#f87171' }}>
            <span>⚠️</span><span>{error}</span>
            <button onClick={fetchAll} className="ml-auto underline hover:no-underline text-xs">Retry</button>
          </div>
        )}

        {/* Hero Score + Stats */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 mb-5">
          {/* Score card */}
          <div className="lg:col-span-1 relative overflow-hidden rounded-2xl p-6" style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.25), rgba(99,102,241,0.08))', border: '1px solid rgba(99,102,241,0.25)' }}>
            <div style={{ position: 'absolute', top: 0, right: 0, width: 120, height: 120, borderRadius: '50%', background: 'rgba(99,102,241,0.12)', transform: 'translate(40px, -40px)', filter: 'blur(30px)' }} />
            <p className="text-xs tracking-widest uppercase mb-1" style={{ color: 'rgba(165,180,252,0.6)', fontWeight: 600 }}>MindScore™</p>
            {loading
              ? <Skeleton className="h-14 w-28 mb-2" />
              : <div className="text-5xl font-black text-white mb-1" style={{ fontVariantNumeric: 'tabular-nums', letterSpacing: '-2px' }}><AnimatedNumber value={scoreVal} /></div>
            }
            <span className={'text-sm font-bold ' + scoreLevelColor}>{scoreLevel}</span>
            <div className="mt-4 h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.08)' }}>
              <div className="h-full rounded-full transition-all duration-1000" style={{ width: Math.min(100, (scoreVal / 200) * 100) + '%', background: 'linear-gradient(90deg, #6366f1, #a855f7)' }} />
            </div>
            <p className="text-xs mt-1" style={{ color: '#475569' }}>{Math.min(200, scoreVal)} / 200 to next level</p>
          </div>

          {/* Category cards */}
          {[
            { key: 'Educational', label: 'Educational', count: score?.educational_count, pts: '+10 pts each' },
            { key: 'Entertainment', label: 'Entertainment', count: score?.entertainment_count, pts: '+2 pts each' },
            { key: 'Toxic', label: 'Toxic Sites', count: score?.toxic_count, pts: '−5 pts each' },
          ].map(({ key, label, count, pts }) => {
            const cfg = CAT_CONFIG[key]
            return (
              <div key={key} className={'relative overflow-hidden rounded-2xl border p-5 ' + cfg.border} style={{ background: 'linear-gradient(135deg, rgba(255,255,255,0.04), transparent)' }}>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs text-slate-400 font-medium mb-2">{label}</p>
                    {loading ? <Skeleton className="h-9 w-16 mb-1" /> : <p className={'text-4xl font-black ' + cfg.text}><AnimatedNumber value={count ?? 0} /></p>}
                    <p className="text-xs mt-1" style={{ color: '#374151' }}>{pts}</p>
                  </div>
                  <span className="text-3xl">{cfg.icon}</span>
                </div>
              </div>
            )
          })}
        </div>

        {/* Mind Health Bar */}
        <div className="mb-5 rounded-2xl p-5" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}>
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-sm font-semibold text-white">Mind Health Index</p>
              <p className="text-xs" style={{ color: '#475569' }}>{totalVisits} total pages analyzed</p>
            </div>
            <span className={'text-2xl font-black ' + (mindHealthPct >= 60 ? 'text-emerald-400' : mindHealthPct >= 30 ? 'text-amber-400' : 'text-red-400')}>
              {loading ? '—' : mindHealthPct + '%'}
            </span>
          </div>
          <div className="h-3 rounded-full overflow-hidden flex" style={{ background: 'rgba(255,255,255,0.06)' }}>
            {loading
              ? <div className="h-full w-full animate-pulse rounded-full" style={{ background: 'rgba(255,255,255,0.05)' }} />
              : <>
                <div className="h-full transition-all duration-1000" style={{ width: totalVisits > 0 ? (score.educational_count / totalVisits * 100) + '%' : '0%', background: 'rgba(16,185,129,0.7)', borderRadius: '9999px 0 0 9999px' }} />
                <div className="h-full transition-all duration-1000" style={{ width: totalVisits > 0 ? (score.entertainment_count / totalVisits * 100) + '%' : '0%', background: 'rgba(245,158,11,0.7)' }} />
                <div className="h-full transition-all duration-1000" style={{ width: totalVisits > 0 ? (score.toxic_count / totalVisits * 100) + '%' : '0%', background: 'rgba(239,68,68,0.7)', borderRadius: '0 9999px 9999px 0' }} />
              </>
            }
          </div>
          <div className="flex gap-5 mt-2.5">
            {[['Educational', '#10b981'], ['Entertainment', '#f59e0b'], ['Toxic', '#ef4444']].map(([name, color]) => (
              <div key={name} className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full" style={{ background: color }} />
                <span className="text-xs" style={{ color: '#64748b' }}>{name}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Charts row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-5">
          {/* Area chart */}
          <div className="lg:col-span-2 rounded-2xl p-6" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}>
            <div className="flex items-center justify-between mb-5">
              <div>
                <p className="text-sm font-semibold text-white">Score Timeline</p>
                <p className="text-xs" style={{ color: '#475569' }}>Daily delta — last 30 days</p>
              </div>
              {dailyData.length > 0 && (
                <span className="text-xs px-2.5 py-1 rounded-full font-medium" style={{ background: 'rgba(99,102,241,0.12)', color: '#a5b4fc', border: '1px solid rgba(99,102,241,0.2)' }}>
                  {dailyData.length} days
                </span>
              )}
            </div>
            {loading
              ? <Skeleton className="h-52 w-full" />
              : dailyData.length > 0
                ? (
                  <ResponsiveContainer width="100%" height={210}>
                    <AreaChart data={dailyData} margin={{ top: 5, right: 5, bottom: 0, left: -22 }}>
                      <defs>
                        <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                      <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#475569' }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                      <YAxis tick={{ fontSize: 10, fill: '#475569' }} tickLine={false} axisLine={false} />
                      <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'rgba(99,102,241,0.2)', strokeWidth: 1.5 }} />
                      <Area type="monotone" dataKey="score" stroke="#6366f1" strokeWidth={2.5} fill="url(#areaGrad)" dot={false} activeDot={{ r: 5, fill: '#818cf8', stroke: '#1e1b4b', strokeWidth: 2 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                )
                : (
                  <div className="flex flex-col items-center justify-center h-52 gap-2">
                    <span className="text-4xl opacity-20">📈</span>
                    <p className="text-sm" style={{ color: '#475569' }}>No timeline data yet</p>
                    <p className="text-xs" style={{ color: '#334155' }}>Browse with the extension to populate this chart</p>
                  </div>
                )
            }
          </div>

          {/* Donut chart */}
          <div className="rounded-2xl p-6" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}>
            <p className="text-sm font-semibold text-white mb-1">Content Mix</p>
            <p className="text-xs mb-4" style={{ color: '#475569' }}>Distribution by category</p>
            {loading
              ? <Skeleton className="h-44 w-full" />
              : pieData.length > 0
                ? (
                  <>
                    <ResponsiveContainer width="100%" height={160}>
                      <PieChart>
                        <Pie data={pieData} cx="50%" cy="50%" innerRadius={48} outerRadius={68} paddingAngle={4} dataKey="value" strokeWidth={0}>
                          {pieData.map(entry => (
                            <Cell key={entry.name} fill={CAT_CONFIG[entry.name]?.color} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ background: '#0d1117', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 10 }} itemStyle={{ color: '#e2e8f0', fontSize: 12 }} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="space-y-2 mt-1">
                      {pieData.map(d => {
                        const cfg = CAT_CONFIG[d.name]
                        const pct = totalVisits > 0 ? Math.round((d.value / totalVisits) * 100) : 0
                        return (
                          <div key={d.name} className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <div className="w-2 h-2 rounded-full" style={{ background: cfg.color }} />
                              <span className="text-xs" style={{ color: '#94a3b8' }}>{d.name}</span>
                            </div>
                            <span className="text-xs font-bold" style={{ color: cfg.color }}>{pct}%</span>
                          </div>
                        )
                      })}
                    </div>
                  </>
                )
                : (
                  <div className="flex flex-col items-center justify-center h-48 gap-2">
                    <span className="text-3xl opacity-20">🍩</span>
                    <p className="text-sm" style={{ color: '#475569' }}>No visits yet</p>
                  </div>
                )
            }
          </div>
        </div>

        {/* Recent Activity */}
        <div className="rounded-2xl p-6" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}>
          <div className="flex items-center justify-between mb-5">
            <div>
              <p className="text-sm font-semibold text-white">Recent Activity</p>
              <p className="text-xs" style={{ color: '#475569' }}>Latest analyzed pages</p>
            </div>
            <a href="/history" className="text-xs transition-colors" style={{ color: '#818cf8' }}>View all →</a>
          </div>
          {loading
            ? <div className="space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
            : recentSessions.length === 0
              ? (
                <div className="flex flex-col items-center justify-center py-12 gap-2">
                  <span className="text-4xl opacity-20">🌐</span>
                  <p className="text-sm" style={{ color: '#475569' }}>No browsing activity yet</p>
                  <p className="text-xs" style={{ color: '#334155' }}>Ensure the Chrome extension is installed and you're signed in</p>
                </div>
              )
              : (
                <div className="space-y-2">
                  {recentSessions.map(session => {
                    const cfg = CAT_CONFIG[session.category] || CAT_CONFIG.Entertainment
                    let hostname = session.url
                    try { hostname = new URL(session.url).hostname } catch { }
                    return (
                      <div key={session.id} className={'flex items-center gap-3 p-3.5 rounded-xl border transition-all ' + cfg.border} style={{ background: 'rgba(255,255,255,0.02)' }}>
                        <span className="text-xl shrink-0">{cfg.icon}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate" style={{ color: '#e2e8f0' }}>
                            {session.page_title || hostname}
                          </p>
                          <p className="text-xs truncate" style={{ color: '#475569' }}>{hostname} · {timeAgo(session.created_at)}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className={'text-sm font-bold ' + (session.score_delta >= 0 ? 'text-emerald-400' : 'text-red-400')}>
                            {session.score_delta >= 0 ? '+' : ''}{session.score_delta}
                          </span>
                          <p className="text-xs" style={{ color: '#374151' }}>{Math.round(session.confidence)}% sure</p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )
          }
        </div>

        <p className="text-center text-xs mt-8" style={{ color: '#1e293b' }}>
          LexiSentry · AI-powered content classification · Auto-refreshes every 30s
        </p>
      </div>
    </div>
  )
}
