import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus } from '@phosphor-icons/react'
import { applicationService } from '../../services/application.service.js'
import { interviewService } from '../../services/interview.service.js'
import { formatDateTime } from '../../utils/format.js'
import PageHeader from '../../components/ui/PageHeader.jsx'
import Card from '../../components/ui/Card.jsx'
import Select from '../../components/ui/Select.jsx'
import Button from '../../components/ui/Button.jsx'
import Alert from '../../components/ui/Alert.jsx'
import Spinner from '../../components/ui/Spinner.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import InterviewForm from '../../components/interviews/InterviewForm.jsx'
import CalendarSyncBadge from '../../components/interviews/CalendarSyncBadge.jsx'
import { SoftReveal, StaggerGroup, StaggerItem } from '../../components/motion/MotionPrimitives.jsx'

export default function Interviews() {
  const [applications, setApplications] = useState([])
  const [items, setItems] = useState([])
  const [meta, setMeta] = useState(null)
  const [page, setPage] = useState(1)
  const [filterApplication, setFilterApplication] = useState('')
  const [loading, setLoading] = useState(true)
  const [applicationsLoaded, setApplicationsLoaded] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [form, setForm] = useState(null)

  useEffect(() => {
    let active = true
    applicationService
      .list({ limit: 100, sortBy: 'company_name', sortOrder: 'ASC' })
      .then((data) => {
        if (active) setApplications(data.data)
      })
      .catch((err) => {
        if (active) setError(err.message || 'Gagal memuat daftar lamaran')
      })
      .finally(() => {
        if (active) setApplicationsLoaded(true)
      })
    return () => {
      active = false
    }
  }, [])

  async function loadInterviews() {
    setLoading(true)
    setError('')
    try {
      const data = await interviewService.list({
        page,
        limit: 10,
        application_id: filterApplication || undefined,
        sortBy: 'interview_date',
        sortOrder: 'ASC',
      })
      setItems(data.data)
      setMeta(data.meta)
    } catch (err) {
      setError(err.message || 'Gagal memuat interview')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadInterviews()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, filterApplication])

  const applicationMap = new Map(applications.map((item) => [item.id, item]))

  async function handleSaved() {
    setForm(null)
    setMessage('Interview berhasil disimpan.')
    await loadInterviews()
  }

  async function handleDelete(interview) {
    if (!window.confirm('Hapus jadwal interview ini? Tindakan ini tidak dapat dibatalkan.')) {
      return
    }
    setError('')
    setMessage('')
    try {
      await interviewService.remove(interview.id)
      if (form?.mode === 'edit' && form.interview.id === interview.id) setForm(null)
      setMessage('Interview berhasil dihapus.')
      if (items.length === 1 && page > 1) {
        setPage(page - 1)
      } else {
        await loadInterviews()
      }
    } catch (err) {
      setError(err.message || 'Gagal menghapus interview')
    }
  }

  return (
    <div>
      <PageHeader
        title="Interviews"
        description="Jadwal interview dari seluruh lamaran kamu."
        action={
          applicationsLoaded && applications.length > 0 ? (
            <Button
              onClick={() =>
                setForm(form?.mode === 'create' ? null : { mode: 'create' })
              }
            >
              <Plus size={18} aria-hidden="true" />
              Tambah Interview
            </Button>
          ) : undefined
        }
      />

      {applicationsLoaded && applications.length === 0 && (
        <div className="mb-4">
          <Alert variant="info">
            Belum ada lamaran. Tambahkan lamaran terlebih dahulu di halaman{' '}
            <Link to="/applications/new" className="font-medium text-primary underline">
              Applications
            </Link>{' '}
            sebelum membuat jadwal interview.
          </Alert>
        </div>
      )}

      {form && (
        <SoftReveal>
          <Card className="mb-6">
            <h2 className="mb-4 text-xl">
              {form.mode === 'edit' ? 'Edit Interview' : 'Tambah Interview'}
            </h2>
            <InterviewForm
              applications={applications}
              initial={form.mode === 'edit' ? form.interview : undefined}
              onSaved={handleSaved}
              onCancel={() => setForm(null)}
            />
          </Card>
        </SoftReveal>
      )}

      {message && (
        <div className="mb-4">
          <Alert variant="success">{message}</Alert>
        </div>
      )}
      {error && (
        <div className="mb-4">
          <Alert variant="error">{error}</Alert>
        </div>
      )}

      <div className="glass-card mb-4 p-4">
        <div className="max-w-md">
          <Select
            label="Filter lamaran"
            value={filterApplication}
            onChange={(event) => {
              setFilterApplication(event.target.value)
              setPage(1)
            }}
          >
            <option value="">Semua lamaran</option>
            {applications.map((application) => (
              <option key={application.id} value={application.id}>
                {application.company_name} — {application.job_position}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {loading && <Spinner label="Memuat interview…" />}

      {!loading && !error && items.length === 0 && (
        <EmptyState
          title="Belum ada interview"
          description={
            filterApplication
              ? 'Tidak ada interview untuk lamaran yang dipilih.'
              : 'Tambahkan jadwal interview dari lamaran yang sedang berjalan.'
          }
        />
      )}

      {!loading && items.length > 0 && (
        <div className="space-y-4">
          <StaggerGroup delay={0.04} className="space-y-3">
            {items.map((interview) => {
              const application = applicationMap.get(interview.application_id)
              return (
                <StaggerItem key={interview.id}>
                  <Card>
                    <div className="flex flex-col items-start gap-4 sm:flex-row sm:justify-between">
                      <div className="w-full min-w-0 space-y-1">
                        {application ? (
                          <Link
                            to={`/applications/${application.id}`}
                            className="font-display text-lg font-semibold text-primary underline"
                          >
                            {application.company_name} — {application.job_position}
                          </Link>
                        ) : (
                          <Link
                            to={`/applications/${interview.application_id}`}
                            className="font-display text-lg font-semibold text-primary underline"
                          >
                            Lamaran #{interview.application_id}
                          </Link>
                        )}
                        <p className="font-medium">
                          {formatDateTime(interview.interview_date, interview.timezone)}
                        </p>
                        <p className="text-sm text-muted">
                          {interview.timezone} · {interview.duration_minutes} menit ·{' '}
                          {interview.interview_type}
                        </p>
                        {interview.location && (
                          <p className="text-sm">Lokasi: {interview.location}</p>
                        )}
                        {interview.meeting_url && (
                          <p className="text-sm">
                            Meeting:{' '}
                            <a
                              href={interview.meeting_url}
                              target="_blank"
                              rel="noreferrer noopener"
                              className="break-all text-primary underline sm:break-normal"
                            >
                              {interview.meeting_url}
                            </a>
                          </p>
                        )}
                        {interview.notes && (
                          <p className="whitespace-pre-line text-sm text-muted">
                            {interview.notes}
                          </p>
                        )}
                        <div className="pt-1">
                          <CalendarSyncBadge status={interview.calendar_sync_status} />
                        </div>
                      </div>
                      <div className="flex w-full flex-wrap gap-2 sm:w-auto">
                        <Link
                          to={`/interviews/${interview.id}`}
                          className="inline-flex min-h-11 flex-1 items-center justify-center rounded-pill border border-white/75 bg-white/45 px-5 py-2 text-sm font-semibold text-ink shadow-card transition-[transform,background-color] duration-150 ease-out hover:bg-white/65 active:scale-[0.96] sm:flex-none"
                        >
                          Detail
                        </Link>
                        <Button
                          variant="secondary"
                          className="flex-1 sm:flex-none"
                          onClick={() => setForm({ mode: 'edit', interview })}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="danger"
                          className="flex-1 sm:flex-none"
                          onClick={() => handleDelete(interview)}
                        >
                          Hapus
                        </Button>
                      </div>
                    </div>
                  </Card>
                </StaggerItem>
              )
            })}
          </StaggerGroup>

          {meta && meta.totalPages > 1 && (
            <div className="glass-card flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
              <p className="text-muted">
                Halaman {meta.currentPage} dari {meta.totalPages} · {meta.totalItems} interview
              </p>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                >
                  Sebelumnya
                </Button>
                <Button
                  variant="secondary"
                  disabled={page >= meta.totalPages}
                  onClick={() => setPage(page + 1)}
                >
                  Berikutnya
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
