import { Outlet, NavLink, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const navItems = [
  { to: '/', label: 'Dashboard', icon: '▦', end: true },
  { to: '/history', label: 'History', icon: '≡', end: false },
]

export default function Layout() {
  const { user, logout } = useAuth()

  return (
    <div className="flex min-h-screen" style={{ background: '#060910' }}>
      {/* Sidebar */}
      <aside className="w-52 flex flex-col py-6 px-3 shrink-0" style={{ background: 'rgba(255,255,255,0.02)', borderRight: '1px solid rgba(255,255,255,0.05)' }}>
        <Link to="/" className="flex items-center gap-2 px-3 mb-8">
          <span className="text-xl">🛡️</span>
          <span className="text-base font-bold" style={{ color: '#818cf8', letterSpacing: '-0.3px' }}>LexiSentry</span>
        </Link>

        <nav className="flex-1 space-y-1">
          {navItems.map(({ to, label, icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                'flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ' +
                (isActive
                  ? 'text-white'
                  : 'text-slate-500 hover:text-slate-300')
              }
              style={({ isActive }) => isActive
                ? { background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.2)' }
                : {}
              }
            >
              <span className="text-base opacity-80">{icon}</span>
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="px-3 pt-4" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
          <div className="flex items-center gap-2 mb-3">
            <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold" style={{ background: 'rgba(99,102,241,0.2)', color: '#a5b4fc' }}>
              {(user?.username || 'U')[0].toUpperCase()}
            </div>
            <p className="text-sm font-medium truncate" style={{ color: '#cbd5e1' }}>{user?.username || 'User'}</p>
          </div>
          <button
            onClick={logout}
            className="w-full text-xs text-left transition-colors px-1"
            style={{ color: '#ef4444', opacity: 0.7 }}
            onMouseEnter={e => e.target.style.opacity = 1}
            onMouseLeave={e => e.target.style.opacity = 0.7}
          >
            Sign out →
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  )
}
