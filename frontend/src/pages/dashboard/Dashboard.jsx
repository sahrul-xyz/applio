import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Buildings,
  CalendarBlank,
  DotsThree,
  Plus,
  Stack,
} from '@phosphor-icons/react'
import { dashboardService } from '../../services/dashboard.service.js'
import { applicationService } from '../../services/application.service.js'
import StatCard from '../../components/dashboard/StatCard.jsx'
import { STATUS_CARDS } from '../../components/dashboard/statusCards.js'
import StatusChart from '../../components/dashboard/StatusChart.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Alert from '../../components/ui/Alert.jsx'
import Button from '../../components/ui/Button.jsx'
import Spinner from '../../components/ui/Spinner.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { StaggerGroup, StaggerItem } from '../../components/motion/MotionPrimitives.jsx'
import { formatDate, formatTimeRange } from '../../utils/format.js'

const iconTileClass =
  'flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/75 bg-gradient-to-br from-white/85 to-[#d3deff] text-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_10px_20px_-14px_rgba(49,83,220,0.7)]'

function UpcomingBanner({ interview }) {
  const title = interview ? `${interview.company_name} — ${interview.job_position}` : 'Interview'

  return (
    <section className="glass-card relative overflow-hidden p-3 sm:px-8 sm:py-5">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-white/40 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-10 h-40 w-2/3 rounded-full bg-[#8ea8ff]/25 blur-2xl"
      />
      <div className="relative grid gap-3 md:grid-cols-[1.05fr_1fr_1fr_auto] md:items-center md:gap-5">
        <div className="flex items-center gap-3 md:gap-4">
          <span className={`${iconTileClass} h-11 w-11 rounded-xl sm:h-14 sm:w-14`}>
            <CalendarBlank size={24} className="sm:h-7 sm:w-7" aria-hidden="true" />
          </span>
          <div>
            <p className="text-base font-bold leading-tight text-ink sm:text-lg">Interview</p>
            <p className="text-xl font-extrabold leading-tight text-ink sm:text-2xl">Mendatang</p>
          </div>
        </div>

        <div className="flex items-center gap-3 md:gap-4 md:border-l md:border-white/60 md:pl-6">
          <span className={`${iconTileClass} h-11 w-11 sm:h-12 sm:w-12`}>
            <Buildings size={22} aria-hidden="true" />
          </span>
          {interview ? (
            <div className="min-w-0">
              <p className="truncate text-lg font-bold text-ink">{interview.company_name}</p>
              <p className="truncate text-sm font-semibold text-primary">
                {interview.job_position}
              </p>
            </div>
          ) : (
            <div>
              <p className="text-lg font-bold text-ink">Belum ada jadwal</p>
              <Link to="/interviews" className="text-sm font-semibold text-primary hover:underline">
                Atur interview
              </Link>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 md:gap-4 md:border-l md:border-white/60 md:pl-6">
          <span className={`${iconTileClass} h-11 w-11 sm:h-12 sm:w-12`}>
            <CalendarBlank size={21} aria-hidden="true" />
          </span>
          {interview ? (
            <div>
              <p className="text-lg font-extrabold text-ink">
                {formatDate(interview.interview_date)}
              </p>
              <p className="text-sm font-semibold text-primary">
                {formatTimeRange(
                  interview.interview_date,
                  interview.duration_minutes,
                  interview.timezone,
                )}
              </p>
            </div>
          ) : (
            <div>
              <p className="text-lg font-extrabold text-ink">—</p>
              <p className="text-sm font-semibold text-primary">Belum dijadwalkan</p>
            </div>
          )}
        </div>

        <Link
          to={interview ? `/interviews/${interview.id}` : '/interviews'}
          aria-label={interview ? `Lihat detail interview ${title}` : 'Lihat interviews'}
          className="t-learn inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-pill bg-gradient-to-br from-[#6385ff] to-[#3454dc] px-4 text-sm font-semibold text-white shadow-glow transition-[transform,filter] duration-150 ease-out hover:brightness-105 not-disabled:active:scale-[0.96] md:h-11 md:w-11 md:justify-self-end md:rounded-full md:px-0"
        >
          <span className="md:hidden">{interview ? 'Lihat Detail Interview' : 'Lihat Interviews'}</span>
          <span className="t-learn-arrow">
            <ArrowRight size={20} weight="bold" aria-hidden="true" />
          </span>
        </Link>
      </div>
    </section>
  )
}

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [recentLoading, setRecentLoading] = useState(false)
  const [recentError, setRecentError] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const [summary, distribution, upcoming, recent] = await Promise.all([
          dashboardService.summary(),
          dashboardService.statusDistribution(),
          dashboardService.upcomingInterviews(1),
          applicationService.list({
            limit: 9,
            sortBy: 'created_at',
            sortOrder: 'DESC',
          }),
        ])
        if (!active) return
        setData({
          summary: summary.data,
          distribution: distribution.data,
          upcoming: upcoming.data,
          recent: recent.data,
          recentMeta: recent.meta,
        })
      } catch (err) {
        if (active) setError(err.message || 'Gagal memuat dashboard')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [])

  async function changeRecentPage(page) {
    if (recentLoading) return
    setRecentLoading(true)
    setRecentError('')
    try {
      const recent = await applicationService.list({
        page,
        limit: 9,
        sortBy: 'created_at',
        sortOrder: 'DESC',
      })
      setData((prev) => ({ ...prev, recent: recent.data, recentMeta: recent.meta }))
    } catch (err) {
      setRecentError(err.message || 'Gagal memuat lamaran')
    } finally {
      setRecentLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="glass-card flex justify-center p-10">
        <Spinner label="Memuat dashboard…" />
      </div>
    )
  }

  if (error) {
    return <Alert variant="error">{error}</Alert>
  }

  if (!data) return null

  const currentPage = data.recentMeta?.currentPage ?? 1
  const totalPages = Math.max(data.recentMeta?.totalPages ?? 1, 1)
  const statusCounts = Object.fromEntries(
    data.distribution.distribution.map((item) => [item.status, item.count]),
  )

  return (
    <StaggerGroup className="space-y-4">
      <StaggerItem>
        <UpcomingBanner interview={data.upcoming[0]} />
      </StaggerItem>

      <StaggerItem>
        <section className="glass-card overflow-hidden px-4 py-3 sm:px-6 sm:py-2.5">
          <div className="mb-2 flex items-center justify-between gap-3">
            <h2 className="text-xl font-extrabold text-ink sm:text-2xl">Lamaran Terbaru</h2>
            <Link
              to="/applications"
              className="t-learn inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-primary hover:underline"
            >
              Lihat Semua
              <span className="t-learn-arrow">
                <ArrowRight size={16} weight="bold" aria-hidden="true" />
              </span>
            </Link>
          </div>

          {recentError && (
            <div className="mb-2">
              <Alert variant="error">{recentError}</Alert>
            </div>
          )}

          {data.recent.length === 0 ? (
            <EmptyState
              title="Belum ada lamaran"
              description="Mulai catat lamaran pertamamu untuk melihat ringkasan di sini."
              action={
                <Link
                  to="/applications/new"
                  className="inline-flex min-h-11 items-center gap-2 rounded-pill bg-gradient-to-r from-[#5a7df6] to-[#3253dc] px-5 py-2 text-sm font-semibold text-white shadow-glow transition-[transform,filter] duration-150 ease-out hover:brightness-105 not-disabled:active:scale-[0.96]"
                >
                  <Plus size={18} aria-hidden="true" />
                  Tambah Lamaran
                </Link>
              }
            />
          ) : (
            <>
              <ul className="divide-y divide-white/60 md:hidden">
                {data.recent.map((application) => (
                  <li key={application.id} className="py-2.5 first:pt-1 last:pb-1">
                    <Link
                      to={`/applications/${application.id}`}
                      className="flex min-h-11 items-center justify-between gap-3 rounded-xl px-1 py-1.5 transition-colors duration-100 hover:bg-white/25"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/75 text-xs font-extrabold text-primary shadow-card">
                          {application.company_name.charAt(0).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-ink">
                            {application.company_name}
                          </p>
                          <p className="truncate text-xs font-medium text-muted">
                            {application.job_position} · {formatDate(application.application_date)}
                          </p>
                        </div>
                      </div>
                      <Badge className="shrink-0">{application.status}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>

              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead>
                    <tr className="bg-[#cbd8fb]/65 text-xs font-bold text-ink">
                      <th className="w-[27%] rounded-l-lg px-4 py-1.5 font-bold">Perusahaan</th>
                      <th className="w-[30%] px-4 py-1.5 font-bold">Posisi</th>
                      <th className="w-[22%] px-4 py-1.5 font-bold">Status</th>
                      <th className="w-[18%] px-4 py-1.5 font-bold">Tanggal Lamar</th>
                      <th className="w-[3%] rounded-r-lg px-4 py-1.5">
                        <span className="sr-only">Aksi</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recent.map((application) => (
                      <tr
                        key={application.id}
                        className="border-b border-white/60 transition-colors duration-100 ease-out last:border-0 hover:bg-white/25"
                      >
                        <td className="px-4 py-1.5">
                          <Link
                            to={`/applications/${application.id}`}
                            className="flex items-center gap-3 font-bold text-ink transition-colors duration-100 hover:text-primary"
                          >
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white/70 text-[11px] font-extrabold text-primary shadow-card">
                              {application.company_name.charAt(0).toUpperCase()}
                            </span>
                            <span className="max-w-44 truncate">{application.company_name}</span>
                          </Link>
                        </td>
                        <td className="max-w-60 truncate px-4 py-1.5 font-medium text-ink/90">
                          {application.job_position}
                        </td>
                        <td className="px-4 py-1.5">
                          <Badge className="min-w-[100px]">{application.status}</Badge>
                        </td>
                        <td className="px-4 py-1.5 font-medium text-ink/90">
                          {formatDate(application.application_date)}
                        </td>
                        <td className="px-4 py-1.5 text-right">
                          <Link
                            to={`/applications/${application.id}`}
                            aria-label={`Lihat detail ${application.company_name}`}
                            className="relative inline-flex h-6 w-6 items-center justify-center rounded-full text-muted transition-colors duration-100 after:absolute after:-inset-2.5 after:content-[''] hover:bg-white/55 hover:text-ink"
                          >
                            <DotsThree size={22} weight="bold" aria-hidden="true" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {data.recent.length > 0 && (
            <div className="mt-2 flex flex-col items-stretch justify-between gap-3 border-t border-white/60 py-2.5 sm:flex-row sm:items-center">
              <p className="text-sm font-medium text-muted">
                Halaman {currentPage} dari {totalPages} · {data.recentMeta?.totalItems ?? 0}{' '}
                lamaran
              </p>
              <div className="grid grid-cols-2 gap-2 sm:flex">
                <Button
                  variant="secondary"
                  disabled={recentLoading || currentPage <= 1}
                  onClick={() => changeRecentPage(currentPage - 1)}
                >
                  <ArrowLeft size={16} weight="bold" aria-hidden="true" />
                  Back
                </Button>
                <Button
                  variant="secondary"
                  disabled={recentLoading || currentPage >= totalPages}
                  onClick={() => changeRecentPage(currentPage + 1)}
                >
                  Next
                  <ArrowRight size={16} weight="bold" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}
        </section>
      </StaggerItem>

      <StaggerItem>
        <section className="glass-card relative isolate overflow-hidden p-4 sm:p-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-24 z-0 h-72 w-72 rounded-full bg-white/45 blur-2xl"
          />
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 h-full w-full"
            viewBox="0 0 1200 220"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="distribution-wave-light" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.52" />
                <stop offset="100%" stopColor="#b6c8ff" stopOpacity="0.12" />
              </linearGradient>
              <linearGradient id="distribution-wave-mid" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#8ea8ff" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#5a7df6" stopOpacity="0.14" />
              </linearGradient>
            </defs>
            <path
              d="M0 175 C190 105 360 128 545 158 C760 193 965 172 1200 76 L1200 220 L0 220 Z"
              fill="url(#distribution-wave-light)"
            />
            <path
              d="M310 220 C500 156 670 148 850 177 C1010 203 1120 190 1200 154 L1200 220 Z"
              fill="url(#distribution-wave-mid)"
            />
            <path
              d="M0 175 C190 105 360 128 545 158 C760 193 965 172 1200 76"
              fill="none"
              stroke="rgba(255,255,255,0.45)"
              strokeWidth="1.5"
            />
          </svg>
          <div className="relative z-10">
            <h2 className="text-2xl font-extrabold text-ink sm:text-3xl">Distribusi Status Lamaran</h2>
          <div className="mt-4 grid items-center gap-6 2xl:grid-cols-[minmax(0,0.85fr)_1px_minmax(0,1.4fr)] 2xl:gap-8">
            <StatusChart
              total={data.distribution.total}
              distribution={data.distribution.distribution}
            />
            <div
              aria-hidden="true"
              className="hidden w-px self-stretch bg-gradient-to-b from-transparent via-[#7b97ef]/60 to-transparent 2xl:block"
            />
            <div className="grid grid-cols-2 gap-4">
              <StatCard
                label="Total Lamaran"
                value={data.distribution.total}
                icon={Stack}
                tone="blue"
              />
              {STATUS_CARDS.map(({ status, icon, tone }) => (
                  <StatCard
                    key={status}
                    label={status}
                    value={statusCounts[status] ?? 0}
                    icon={icon}
                    tone={tone}
                  />
                ))}
            </div>
          </div>
          </div>
        </section>
      </StaggerItem>
    </StaggerGroup>
  )
}
