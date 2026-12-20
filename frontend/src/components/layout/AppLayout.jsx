import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  Briefcase,
  CalendarCheck,
  GoogleLogo,
  List,
  SignOut,
  SquaresFour,
  UserCircle,
  X,
} from '@phosphor-icons/react'
import { useAuth } from '../../contexts/AuthContext.jsx'

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: SquaresFour },
  { to: '/applications', label: 'Applications', icon: Briefcase },
  { to: '/interviews', label: 'Interviews', icon: CalendarCheck },
  { to: '/settings/calendar', label: 'Calendar', icon: GoogleLogo },
  { to: '/profile', label: 'Profile', icon: UserCircle },
]

function SidebarContent({ onNavigate }) {
  return (
    <div className="flex h-full flex-col gap-6">
      <div className="flex items-center gap-3 px-2">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary font-display text-xl font-semibold text-white">
          A
        </span>
        <div>
          <p className="font-display text-lg font-semibold">Applio</p>
          <p className="text-xs text-muted">Organize Applications</p>
        </div>
      </div>
      <nav className="flex flex-1 flex-col gap-1" aria-label="Navigasi utama">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex min-h-11 items-center gap-3 rounded-pill px-4 py-2 text-sm font-medium transition-colors ${
                isActive ? 'bg-primary text-white' : 'text-ink hover:bg-surface/50'
              }`
            }
          >
            <Icon size={20} aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-canvas">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-surface bg-canvas p-5 lg:flex lg:flex-col">
        <SidebarContent />
      </aside>

      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-ink/30"
            aria-label="Tutup menu"
            onClick={() => setMenuOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col bg-canvas p-5 shadow-elevated">
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-pill hover:bg-surface/50"
              aria-label="Tutup menu"
            >
              <X size={22} aria-hidden="true" />
            </button>
            <SidebarContent onNavigate={() => setMenuOpen(false)} />
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-4 border-b border-surface bg-canvas/95 px-4 py-3 backdrop-blur sm:px-6">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="flex h-11 w-11 items-center justify-center rounded-pill hover:bg-surface/50 lg:hidden"
            aria-label="Buka menu"
          >
            <List size={22} aria-hidden="true" />
          </button>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-medium leading-tight">{user?.name}</p>
              <p className="text-xs text-muted">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="flex h-11 w-11 items-center justify-center rounded-pill hover:bg-surface/50"
              aria-label="Logout"
              title="Logout"
            >
              <SignOut size={20} aria-hidden="true" />
            </button>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
