import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import {
  Bell,
  Briefcase,
  CalendarCheck,
  CaretDown,
  ChartBar,
  GoogleLogo,
  House,
  List,
  MagnifyingGlass,
  NoteBlank,
  SignOut,
  UserCircle,
  X,
} from '@phosphor-icons/react'
import { useAuth } from '../../contexts/AuthContext.jsx'
import AppBackdrop from './AppBackdrop.jsx'
import { PageTransition } from '../motion/MotionPrimitives.jsx'

const SMOOTH_OUT = [0.22, 1, 0.36, 1]

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: House },
  { to: '/applications', label: 'Applications', icon: Briefcase },
  { to: '/interviews', label: 'Interviews', icon: CalendarCheck },
  { to: '/notes', label: 'Notes', icon: NoteBlank },
  { to: '/analytics', label: 'Analytics', icon: ChartBar },
]

function navLinkClass({ isActive }) {
  return `relative flex min-h-11 items-center gap-4 rounded-lg px-5 py-2.5 text-[15px] font-semibold [-webkit-tap-highlight-color:transparent] transition-[color,background-color] duration-150 ease-out ${
    isActive ? 'text-white' : 'text-ink hover:bg-white/40'
  }`
}

function SidebarContent({ onNavigate, layoutPrefix }) {
  const pillId = `${layoutPrefix}-nav-pill`

  return (
    <div className="flex h-full flex-col">
      <Link to="/dashboard" onClick={onNavigate} className="flex items-center gap-2 pl-2.5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/70 bg-white/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_12px_26px_-16px_rgba(55,88,224,0.65)] backdrop-blur">
          <img src="/logo.png" alt="" className="h-8 w-8 object-contain" aria-hidden="true" />
        </span>
        <span className="font-display text-[21px] font-extrabold tracking-tight text-ink">
          Applio
        </span>
      </Link>

      <nav className="mt-8 flex flex-1 flex-col gap-1 sm:mt-10" aria-label="Navigasi utama">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} onClick={onNavigate} className={navLinkClass}>
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId={pillId}
                    transition={{ type: 'spring', duration: 0.4, bounce: 0 }}
                    className="absolute inset-0 rounded-lg bg-gradient-to-r from-[#5577f5] to-[#3453dc] shadow-glow"
                    aria-hidden="true"
                  />
                )}
                <Icon
                  size={21}
                  weight={isActive ? 'fill' : 'regular'}
                  className="relative z-10 shrink-0"
                  aria-hidden="true"
                />
                <span className="relative z-10">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mt-6 border-t border-white/50 pt-5">
        <NavLink to="/profile" onClick={onNavigate} className={navLinkClass}>
          {({ isActive }) => (
            <>
              {isActive && (
                <motion.span
                  layoutId={pillId}
                  transition={{ type: 'spring', duration: 0.4, bounce: 0 }}
                  className="absolute inset-0 rounded-lg bg-gradient-to-r from-[#5577f5] to-[#3453dc] shadow-glow"
                  aria-hidden="true"
                />
              )}
              <UserCircle
                size={22}
                weight={isActive ? 'fill' : 'regular'}
                className="relative z-10 shrink-0"
                aria-hidden="true"
              />
              <span className="relative z-10">Profile</span>
            </>
          )}
        </NavLink>
      </div>
    </div>
  )
}

export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const searchRef = useRef(null)
  const menuTriggerRef = useRef(null)
  const drawerCloseRef = useRef(null)
  const wasMenuOpenRef = useRef(false)
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const isDashboard = pathname === '/dashboard'
  const reduce = useReducedMotion()

  useEffect(() => {
    function handleShortcut(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchRef.current?.focus()
      }
      if (event.key === 'Escape') {
        setMenuOpen(false)
        setUserMenuOpen(false)
        setNotifOpen(false)
      }
    }
    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [])

  useEffect(() => {
    if (menuOpen) {
      wasMenuOpenRef.current = true
      drawerCloseRef.current?.focus()
    } else if (wasMenuOpenRef.current) {
      wasMenuOpenRef.current = false
      menuTriggerRef.current?.focus()
    }
  }, [menuOpen])

  useEffect(() => {
    const heading = document.querySelector('#main-content h1')
    if (heading) {
      document.title = `${heading.textContent.trim()} — Applio`
    }
    document.getElementById('main-content')?.focus()
  }, [pathname])

  function trapDrawerFocus(event) {
    if (event.key !== 'Tab') return
    const drawer = event.currentTarget
    const focusable = drawer.querySelectorAll(
      'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
    )
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (event.shiftKey && (document.activeElement === first || !drawer.contains(document.activeElement))) {
      event.preventDefault()
      last?.focus()
    } else if (!event.shiftKey && (document.activeElement === last || !drawer.contains(document.activeElement))) {
      event.preventDefault()
      first?.focus()
    }
  }

  async function handleLogout() {
    setUserMenuOpen(false)
    await logout()
    navigate('/login', { replace: true })
  }

  function handleSearchSubmit(event) {
    event.preventDefault()
    const term = searchTerm.trim()
    navigate(term ? `/applications?search=${encodeURIComponent(term)}` : '/applications')
  }

  const initial = (user?.name || user?.email || '?').charAt(0).toUpperCase()

  return (
    <div className="relative min-h-dvh">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-pill focus:bg-primary focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-glow"
      >
        Lewati ke konten
      </a>

      <AppBackdrop />

      <aside
        inert={menuOpen || undefined}
        className="fixed inset-y-0 left-0 z-40 hidden w-60 border-r border-white/45 bg-gradient-to-b from-white/35 via-white/15 to-white/25 px-9 pb-28 pt-9 backdrop-blur-xl lg:flex lg:flex-col"
      >
        <SidebarContent layoutPrefix="desktop" />
      </aside>

      <AnimatePresence>
        {menuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { duration: 0.2, ease: 'easeOut' } }}
              exit={{ opacity: 0, transition: { duration: 0.15, ease: 'easeOut' } }}
              className="absolute inset-0 bg-ink/30 backdrop-blur-sm"
              onClick={() => setMenuOpen(false)}
            />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Menu navigasi"
              onKeyDown={trapDrawerFocus}
              initial={reduce ? { opacity: 0 } : { x: '-100%' }}
              animate={
                reduce
                  ? { opacity: 1, transition: { duration: 0.2, ease: 'easeOut' } }
                  : { x: 0, transition: { type: 'spring', duration: 0.45, bounce: 0 } }
              }
              exit={
                reduce
                  ? { opacity: 0, transition: { duration: 0.15, ease: 'easeOut' } }
                  : { x: '-100%', transition: { duration: 0.2, ease: 'easeOut' } }
              }
              className="glass-card relative z-10 flex h-full w-72 max-w-[85vw] flex-col overflow-y-auto overscroll-contain rounded-l-none rounded-r-2xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
            >
              <button
                ref={drawerCloseRef}
                type="button"
                onClick={() => setMenuOpen(false)}
                className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-pill [-webkit-tap-highlight-color:transparent] transition-[transform,background-color] duration-150 ease-out hover:bg-white/50 enabled:active:scale-[0.96]"
                aria-label="Tutup menu"
              >
                <X size={22} aria-hidden="true" />
              </button>
              <SidebarContent layoutPrefix="mobile" onNavigate={() => setMenuOpen(false)} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div inert={menuOpen || undefined} className="relative z-10 lg:pl-60">
        <header className="px-4 pb-4 pt-4 sm:px-5 sm:pt-5">
          <div className="mx-auto flex max-w-[1425px] items-center gap-2.5 sm:gap-4">
            <button
              ref={menuTriggerRef}
              type="button"
              onClick={() => setMenuOpen(true)}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink [-webkit-tap-highlight-color:transparent] transition-[transform,background-color] duration-150 ease-out hover:bg-white/40 enabled:active:scale-[0.96] lg:hidden"
              aria-label="Buka menu"
              aria-expanded={menuOpen}
            >
              <List size={23} aria-hidden="true" />
            </button>

            <div className="min-w-0 flex-1">
              {isDashboard ? (
                <>
                  <h1 className="text-[26px] font-extrabold leading-tight text-ink sm:text-[36px]">
                    Dashboard
                  </h1>
                  <p className="mt-0.5 text-sm text-ink/80 sm:mt-1 sm:text-[15px]">
                    Pantau progres lamaran, jadwal interview, dan peluang kariermu.
                  </p>
                </>
              ) : (
                <Link
                  to="/dashboard"
                  aria-label="Beranda Applio"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-white/70 bg-white/40 lg:hidden"
                >
                  <img src="/logo.png" alt="" className="h-8 w-8 object-contain" aria-hidden="true" />
                </Link>
              )}
            </div>

            <form
              onSubmit={handleSearchSubmit}
              className="hidden min-w-0 flex-1 items-center gap-2 rounded-pill border border-white/70 bg-white/35 px-4 py-2 shadow-[inset_0_1px_2px_rgba(55,88,180,0.08)] backdrop-blur-md transition-colors duration-150 focus-within:bg-white/55 focus-within:ring-2 focus-within:ring-primary md:flex md:max-w-[365px]"
              role="search"
            >
              <MagnifyingGlass size={18} className="shrink-0 text-[#4d5f97]" aria-hidden="true" />
              <input
                ref={searchRef}
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search applications..."
                aria-label="Cari lamaran"
                className="w-full min-w-0 bg-transparent text-base text-ink outline-none placeholder:text-[#4a5a8e] md:text-sm"
              />
              <kbd className="shrink-0 rounded-md border border-white/70 bg-white/45 px-2 py-0.5 text-[11px] font-semibold text-[#5f6fa2]">
                ⌘ K
              </kbd>
            </form>

            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen(false)
                  setNotifOpen((open) => !open)
                }}
                className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink [-webkit-tap-highlight-color:transparent] transition-[transform,background-color] duration-150 ease-out hover:bg-white/40 enabled:active:scale-[0.96]"
                aria-label="Notifikasi"
                aria-expanded={notifOpen}
                aria-haspopup="dialog"
              >
                <Bell size={22} aria-hidden="true" />
                <span className="absolute right-2.5 top-2 h-2.5 w-2.5 rounded-full bg-primary ring-2 ring-white/80" />
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <>
                    <div
                      aria-hidden="true"
                      className="fixed inset-0 z-30"
                      onClick={() => setNotifOpen(false)}
                    />
                    <motion.div
                      role="dialog"
                      aria-label="Notifikasi"
                      style={{ transformOrigin: 'top right' }}
                      initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: -6 }}
                      animate={{
                        opacity: 1,
                        scale: 1,
                        y: 0,
                        transition: { duration: 0.25, ease: SMOOTH_OUT },
                      }}
                      exit={
                        reduce
                          ? { opacity: 0, transition: { duration: 0.15, ease: SMOOTH_OUT } }
                          : {
                              opacity: 0,
                              scale: 0.99,
                              y: -4,
                              transition: { duration: 0.15, ease: SMOOTH_OUT },
                            }
                      }
                      className="glass-card absolute right-0 top-[calc(100%+10px)] z-40 w-64 max-w-[calc(100vw-2rem)] overscroll-contain p-3"
                    >
                      <p className="text-sm font-bold text-ink">Notifikasi</p>
                      <p className="mt-1 text-xs text-muted">
                        Pantau jadwal interview mendatang kamu di halaman Interviews.
                      </p>
                      <Link
                        to="/interviews"
                        onClick={() => setNotifOpen(false)}
                        className="mt-2.5 inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-white/55 px-3 py-2 text-xs font-bold text-primary transition-colors duration-100 hover:bg-white/75"
                      >
                        Lihat Jadwal Interview
                      </Link>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen(false)
                  setUserMenuOpen((open) => !open)
                }}
                className="flex min-h-11 items-center gap-2 rounded-pill p-0.5 [-webkit-tap-highlight-color:transparent] transition-[transform,background-color] duration-150 ease-out hover:bg-white/35 enabled:active:scale-[0.96] sm:py-1 sm:pl-1 sm:pr-1.5"
                aria-label={`Menu akun ${user?.name || 'pengguna'}`}
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#6185ff] to-[#3354dc] font-display text-sm font-bold text-white shadow-[0_10px_22px_-12px_rgba(49,83,220,0.9)] sm:h-12 sm:w-12 sm:text-base">
                  {initial}
                </span>
                <span className="hidden max-w-32 truncate text-[15px] font-bold text-ink sm:block">
                  {user?.name}
                </span>
                <CaretDown
                  size={15}
                  className={`hidden text-ink transition-transform duration-150 ease-out sm:block ${userMenuOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>

              <AnimatePresence>
                {userMenuOpen && (
                  <>
                    <div
                      aria-hidden="true"
                      className="fixed inset-0 z-30"
                      onClick={() => setUserMenuOpen(false)}
                    />
                    <motion.div
                      role="menu"
                      style={{ transformOrigin: 'top right' }}
                      initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: -6 }}
                      animate={{
                        opacity: 1,
                        scale: 1,
                        y: 0,
                        transition: { duration: 0.25, ease: SMOOTH_OUT },
                      }}
                      exit={
                        reduce
                          ? { opacity: 0, transition: { duration: 0.15, ease: SMOOTH_OUT } }
                          : {
                              opacity: 0,
                              scale: 0.99,
                              y: -4,
                              transition: { duration: 0.15, ease: SMOOTH_OUT },
                            }
                      }
                      className="glass-card absolute right-0 top-[calc(100%+10px)] z-40 w-60 max-w-[calc(100vw-2rem)] overflow-y-auto overscroll-contain p-2"
                    >
                      <div className="border-b border-white/50 px-3 pb-3 pt-2">
                        <p className="truncate text-sm font-bold text-ink">{user?.name}</p>
                        <p className="truncate text-xs text-muted">{user?.email}</p>
                      </div>
                      <div className="mt-1 flex flex-col gap-0.5">
                        <Link
                          to="/profile"
                          role="menuitem"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-ink transition-colors duration-100 hover:bg-white/50"
                        >
                          <UserCircle size={19} aria-hidden="true" />
                          Profile
                        </Link>
                        <Link
                          to="/settings/calendar"
                          role="menuitem"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-ink transition-colors duration-100 hover:bg-white/50"
                        >
                          <GoogleLogo size={19} aria-hidden="true" />
                          Google Calendar
                        </Link>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={handleLogout}
                          className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-danger transition-colors duration-100 hover:bg-white/50"
                        >
                          <SignOut size={19} aria-hidden="true" />
                          Logout
                        </button>
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="mx-auto mt-3 flex min-w-0 max-w-[1425px] items-center gap-2 rounded-pill border border-white/70 bg-white/40 px-4 py-2 shadow-[inset_0_1px_2px_rgba(55,88,180,0.08)] backdrop-blur-md transition-colors duration-150 focus-within:bg-white/60 focus-within:ring-2 focus-within:ring-primary md:hidden"
            role="search"
          >
            <MagnifyingGlass size={18} className="shrink-0 text-[#4d5f97]" aria-hidden="true" />
            <input
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search applications..."
              aria-label="Cari lamaran"
              className="w-full min-w-0 bg-transparent text-base text-ink outline-none placeholder:text-[#4a5a8e]"
            />
          </form>
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-[1425px] px-4 pb-[calc(3rem+env(safe-area-inset-bottom))] outline-none sm:px-5"
        >
          <PageTransition key={pathname}>
            <Outlet />
          </PageTransition>
        </main>
      </div>
    </div>
  )
}
