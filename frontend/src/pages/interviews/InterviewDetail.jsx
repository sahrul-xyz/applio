import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowsClockwise, PencilSimple, Trash } from '@phosphor-icons/react'
import { interviewService } from '../../services/interview.service.js'
import { applicationService } from '../../services/application.service.js'
import { calendarService } from '../../services/calendar.service.js'
import { formatDateTime } from '../../utils/format.js'
import PageHeader from '../../components/ui/PageHeader.jsx'
import Card from '../../components/ui/Card.jsx'
import Button from '../../components/ui/Button.jsx'
import Alert from '../../components/ui/Alert.jsx'
import Spinner from '../../components/ui/Spinner.jsx'
import InterviewForm from '../../components/interviews/InterviewForm.jsx'
import CalendarSyncBadge from '../../components/interviews/CalendarSyncBadge.jsx'

function DetailRow({ label, children }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-1 text-sm">{children}</dd>
    </div>
  )
}

export default function InterviewDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [interview, setInterview] = useState(null)
  const [application, setApplication] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [editing, setEditing] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [calendarConnected, setCalendarConnected] = useState(false)

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      setError('')
      try {
        const data = await interviewService.get(id)
        if (!active) return
        setInterview(data.data)
        try {
          const appData = await applicationService.get(data.data.application_id)
          if (active) setApplication(appData.data)
        } catch {
          // Application info is supplementary; the interview still renders without it.
        }
        try {
          const calendarData = await calendarService.status()
          if (active) {
            setCalendarConnected(calendarData.data?.connection_status === 'connected')
          }
        } catch {
          // Calendar connection status is supplementary; sync failures still surface on retry.
        }
      } catch (err) {
        if (active) setError(err.message || 'Gagal memuat interview')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [id])

  async function handleDelete() {
    if (!window.confirm('Hapus jadwal interview ini? Tindakan ini tidak dapat dibatalkan.')) {
      return
    }
    setError('')
    try {
      await interviewService.remove(id)
      navigate('/interviews', { replace: true })
    } catch (err) {
      setError(err.message || 'Gagal menghapus interview')
    }
  }

  async function handleSync() {
    setError('')
    setMessage('')
    setSyncing(true)
    try {
      const data = await interviewService.syncCalendar(id)
      setInterview(data.data)
      setMessage('Sinkronisasi Google Calendar berhasil.')
    } catch (err) {
      setError(err.message || 'Gagal menyinkronkan Google Calendar')
      try {
        const refreshed = await interviewService.get(id)
        setInterview(refreshed.data)
      } catch {
        // Keep the current interview data when refreshing status also fails.
      }
    } finally {
      setSyncing(false)
    }
  }

  if (loading) return <Spinner label="Memuat interview…" />

  if (error && !interview) {
    return (
      <div className="space-y-4">
        <Alert variant="error">{error}</Alert>
        <Link to="/interviews" className="text-sm font-medium text-primary underline">
          Kembali ke Interviews
        </Link>
      </div>
    )
  }

  if (!interview) return null

  return (
    <div>
      <div className="mb-2">
        <Link to="/interviews" className="text-sm font-medium text-primary underline">
          ← Kembali ke Interviews
        </Link>
      </div>
      <PageHeader
        title="Detail Interview"
        description={
          application
            ? `${application.company_name} — ${application.job_position}`
            : `Lamaran #${interview.application_id}`
        }
        action={
          <>
            <Button variant="secondary" onClick={() => setEditing((value) => !value)}>
              <PencilSimple size={18} aria-hidden="true" />
              {editing ? 'Tutup Form' : 'Edit'}
            </Button>
            <Button variant="danger" onClick={handleDelete}>
              <Trash size={18} aria-hidden="true" />
              Hapus
            </Button>
          </>
        }
      />

      <div className="max-w-3xl space-y-6">
        {message && <Alert variant="success">{message}</Alert>}
        {error && <Alert variant="error">{error}</Alert>}

        {editing && (
          <Card>
            <h2 className="mb-4 text-xl">Edit Interview</h2>
            <InterviewForm
              applicationId={interview.application_id}
              initial={interview}
              onSaved={(saved) => {
                setInterview(saved)
                setEditing(false)
                setMessage('Interview berhasil diperbarui.')
              }}
              onCancel={() => setEditing(false)}
            />
          </Card>
        )}

        <Card>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl">Jadwal</h2>
            <div className="flex flex-wrap items-center gap-2">
              <CalendarSyncBadge status={interview.calendar_sync_status} />
              {interview.calendar_sync_status === 'failed' && (
                <Button variant="secondary" loading={syncing} onClick={handleSync}>
                  <ArrowsClockwise size={18} aria-hidden="true" />
                  Sinkronkan Ulang
                </Button>
              )}
              {calendarConnected && interview.calendar_sync_status === 'not_connected' && (
                <Button variant="secondary" loading={syncing} onClick={handleSync}>
                  <ArrowsClockwise size={18} aria-hidden="true" />
                  Sinkronkan ke Calendar
                </Button>
              )}
            </div>
          </div>
          <dl className="grid gap-4 sm:grid-cols-2">
            <DetailRow label="Lamaran">
              <Link
                to={`/applications/${interview.application_id}`}
                className="font-medium text-primary underline"
              >
                {application
                  ? `${application.company_name} — ${application.job_position}`
                  : `Lamaran #${interview.application_id}`}
              </Link>
            </DetailRow>
            <DetailRow label="Tanggal & jam">
              {formatDateTime(interview.interview_date, interview.timezone)}
            </DetailRow>
            <DetailRow label="Zona waktu">{interview.timezone}</DetailRow>
            <DetailRow label="Durasi">{interview.duration_minutes} menit</DetailRow>
            <DetailRow label="Tipe">{interview.interview_type}</DetailRow>
            <DetailRow label="Lokasi">{interview.location || '—'}</DetailRow>
            <DetailRow label="Meeting URL">
              {interview.meeting_url ? (
                <a
                  href={interview.meeting_url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="break-all text-primary underline"
                >
                  {interview.meeting_url}
                </a>
              ) : (
                '—'
              )}
            </DetailRow>
            <DetailRow label="Terakhir sinkron calendar">
              {formatDateTime(interview.last_calendar_sync_at)}
            </DetailRow>
            <div className="sm:col-span-2">
              <DetailRow label="Catatan">
                <span className="whitespace-pre-line">{interview.notes || '—'}</span>
              </DetailRow>
            </div>
          </dl>
          {interview.calendar_sync_error && (
            <div className="mt-4">
              <Alert variant="error">{interview.calendar_sync_error}</Alert>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
