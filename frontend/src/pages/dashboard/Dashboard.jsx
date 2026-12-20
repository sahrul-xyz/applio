import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus } from '@phosphor-icons/react'
import { dashboardService } from '../../services/dashboard.service.js'
import { applicationService } from '../../services/application.service.js'
import PageHeader from '../../components/ui/PageHeader.jsx'
import StatCard from '../../components/dashboard/StatCard.jsx'
import StatusChart from '../../components/dashboard/StatusChart.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Card from '../../components/ui/Card.jsx'
import Alert from '../../components/ui/Alert.jsx'
import Spinner from '../../components/ui/Spinner.jsx'
import Button from '../../components/ui/Button.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { formatDate, formatDateTime } from '../../utils/format.js'

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const [summary, distribution, upcoming, recent] = await Promise.all([
          dashboardService.summary(),
          dashboardService.statusDistribution(),
          dashboardService.upcomingInterviews(5),
          applicationService.list({
            limit: 5,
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

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Ringkasan progres pencarian kerja kamu."
        action={
          <Link
            to="/applications/new"
            className="inline-flex min-h-11 items-center gap-2 rounded-pill bg-primary px-5 py-2 text-sm font-medium text-white hover:opacity-90"
          >
            <Plus size={18} aria-hidden="true" />
            Tambah Lamaran
          </Link>
        }
      />

      {loading && <Spinner />}
      {error && <Alert variant="error">{error}</Alert>}

      {data && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <StatCard label="Total Applications" value={data.summary.total_applications} />
            <StatCard label="Active Applications" value={data.summary.active_applications} />
            <StatCard label="Total Interviews" value={data.summary.total_interviews} />
            <StatCard label="Total Offers" value={data.summary.total_offers} />
            <StatCard label="Total Rejections" value={data.summary.total_rejections} />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <h2 className="mb-4 text-xl">Status Distribution</h2>
              <StatusChart
                total={data.distribution.total}
                distribution={data.distribution.distribution}
              />
            </Card>

            <Card>
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="text-xl">Upcoming Interviews</h2>
                <Link to="/interviews" className="text-sm font-medium text-primary underline">
                  Lihat semua
                </Link>
              </div>
              {data.upcoming.length === 0 ? (
                <p className="text-sm text-muted">Belum ada interview mendatang.</p>
              ) : (
                <ul className="space-y-3">
                  {data.upcoming.map((interview) => (
                    <li
                      key={interview.id}
                      className="rounded-md border border-surface px-4 py-3"
                    >
                      <p className="font-medium">
                        {interview.company_name} — {interview.job_position}
                      </p>
                      <p className="text-sm text-muted">
                        {formatDateTime(interview.interview_date, interview.timezone)} ·{' '}
                        {interview.interview_type}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <Card>
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="text-xl">Recent Applications</h2>
              <Link to="/applications" className="text-sm font-medium text-primary underline">
                Lihat semua
              </Link>
            </div>
            {data.recent.length === 0 ? (
              <EmptyState
                title="Belum ada lamaran"
                description="Mulai catat lamaran pertamamu untuk melihat ringkasan di sini."
                action={
                  <Button onClick={() => (window.location.href = '/applications/new')}>
                    Tambah Lamaran
                  </Button>
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-surface text-muted">
                      <th className="py-2 pr-4 font-medium">Perusahaan</th>
                      <th className="py-2 pr-4 font-medium">Posisi</th>
                      <th className="py-2 pr-4 font-medium">Status</th>
                      <th className="py-2 pr-4 font-medium">Tanggal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recent.map((application) => (
                      <tr key={application.id} className="border-b border-surface/70 last:border-0">
                        <td className="py-3 pr-4">
                          <Link
                            to={`/applications/${application.id}`}
                            className="font-medium text-primary underline"
                          >
                            {application.company_name}
                          </Link>
                        </td>
                        <td className="py-3 pr-4">{application.job_position}</td>
                        <td className="py-3 pr-4">
                          <Badge>{application.status}</Badge>
                        </td>
                        <td className="py-3 pr-4">{formatDate(application.application_date)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  )
}
