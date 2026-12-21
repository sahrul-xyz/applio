import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { PencilSimple, Plus, Trash } from '@phosphor-icons/react'
import { applicationService } from '../../services/application.service.js'
import { interviewService } from '../../services/interview.service.js'
import { STATUSES } from '../../constants.js'
import { formatDate, formatDateTime, formatSalary } from '../../utils/format.js'
import PageHeader from '../../components/ui/PageHeader.jsx'
import Card from '../../components/ui/Card.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Select from '../../components/ui/Select.jsx'
import Textarea from '../../components/ui/Textarea.jsx'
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

export default function ApplicationDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [application, setApplication] = useState(null)
  const [history, setHistory] = useState([])
  const [interviews, setInterviews] = useState([])
  const [notes, setNotes] = useState([])
  const [notesMeta, setNotesMeta] = useState(null)
  const [notesPage, setNotesPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionMessage, setActionMessage] = useState('')
  const [actionError, setActionError] = useState('')
  const [status, setStatus] = useState('')
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [noteContent, setNoteContent] = useState('')
  const [noteError, setNoteError] = useState('')
  const [savingNote, setSavingNote] = useState(false)
  const [editingNote, setEditingNote] = useState(null)
  const [interviewForm, setInterviewForm] = useState(null)

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      setError('')
      try {
        const [appData, historyData, interviewData, notesData] = await Promise.all([
          applicationService.get(id),
          applicationService.history(id),
          interviewService.list({
            application_id: id,
            limit: 100,
            sortBy: 'interview_date',
            sortOrder: 'ASC',
          }),
          applicationService.notes(id, { page: 1, limit: 5 }),
        ])
        if (!active) return
        setApplication(appData.data)
        setStatus(appData.data.status)
        setHistory(historyData.data)
        setInterviews(interviewData.data)
        setNotes(notesData.data)
        setNotesMeta(notesData.meta)
        setNotesPage(1)
      } catch (err) {
        if (active) setError(err.message || 'Gagal memuat lamaran')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [id])

  async function loadNotes(page) {
    const data = await applicationService.notes(id, { page, limit: 5 })
    setNotes(data.data)
    setNotesMeta(data.meta)
    setNotesPage(page)
  }

  async function loadInterviews() {
    const data = await interviewService.list({
      application_id: id,
      limit: 100,
      sortBy: 'interview_date',
      sortOrder: 'ASC',
    })
    setInterviews(data.data)
  }

  async function handleStatusSubmit(event) {
    event.preventDefault()
    setActionError('')
    setActionMessage('')
    if (!application || status === application.status) return
    setUpdatingStatus(true)
    try {
      await applicationService.updateStatus(id, status)
      const [appData, historyData] = await Promise.all([
        applicationService.get(id),
        applicationService.history(id),
      ])
      setApplication(appData.data)
      setStatus(appData.data.status)
      setHistory(historyData.data)
      setActionMessage('Status lamaran berhasil diperbarui.')
    } catch (err) {
      setActionError(err.message || 'Gagal memperbarui status')
    } finally {
      setUpdatingStatus(false)
    }
  }

  async function handleDeleteApplication() {
    const confirmed = window.confirm(
      `Hapus lamaran di ${application.company_name}? Catatan, interview, dan riwayat status ikut terhapus.`,
    )
    if (!confirmed) return
    try {
      await applicationService.remove(id)
      navigate('/applications', { replace: true })
    } catch (err) {
      setActionError(err.message || 'Gagal menghapus lamaran')
    }
  }

  async function handleCreateNote(event) {
    event.preventDefault()
    setNoteError('')
    if (!noteContent.trim()) {
      setNoteError('Catatan tidak boleh kosong.')
      return
    }
    setSavingNote(true)
    try {
      await applicationService.createNote(id, { content: noteContent.trim() })
      setNoteContent('')
      await loadNotes(1)
    } catch (err) {
      setNoteError(err.message || 'Gagal menyimpan catatan')
    } finally {
      setSavingNote(false)
    }
  }

  async function handleUpdateNote() {
    if (!editingNote) return
    setNoteError('')
    if (!editingNote.content.trim()) {
      setNoteError('Catatan tidak boleh kosong.')
      return
    }
    try {
      await applicationService.updateNote(editingNote.id, {
        content: editingNote.content.trim(),
      })
      setEditingNote(null)
      await loadNotes(notesPage)
    } catch (err) {
      setNoteError(err.message || 'Gagal memperbarui catatan')
    }
  }

  async function handleDeleteNote(note) {
    if (!window.confirm('Hapus catatan ini?')) return
    setNoteError('')
    try {
      await applicationService.removeNote(note.id)
      const targetPage = notes.length === 1 && notesPage > 1 ? notesPage - 1 : notesPage
      await loadNotes(targetPage)
    } catch (err) {
      setNoteError(err.message || 'Gagal menghapus catatan')
    }
  }

  async function handleDeleteInterview(interview) {
    if (
      !window.confirm(
        'Hapus jadwal interview ini? Tindakan ini tidak dapat dibatalkan.',
      )
    ) {
      return
    }
    setActionError('')
    try {
      await interviewService.remove(interview.id)
      if (interviewForm?.mode === 'edit' && interviewForm.interview.id === interview.id) {
        setInterviewForm(null)
      }
      await loadInterviews()
      setActionMessage('Interview berhasil dihapus.')
    } catch (err) {
      setActionError(err.message || 'Gagal menghapus interview')
    }
  }

  async function handleInterviewSaved() {
    setInterviewForm(null)
    try {
      await loadInterviews()
      setActionMessage('Interview berhasil disimpan.')
    } catch (err) {
      setActionError(err.message || 'Gagal memuat ulang interview')
    }
  }

  if (loading) return <Spinner label="Memuat lamaran…" />

  if (error || !application) {
    return (
      <div className="space-y-4">
        <Alert variant="error">{error || 'Lamaran tidak ditemukan.'}</Alert>
        <Link to="/applications" className="text-sm font-medium text-primary underline">
          Kembali
        </Link>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-2">
        <Link to="/applications" className="text-sm font-medium text-primary underline">
          ← Kembali
        </Link>
      </div>
      <PageHeader
        title={application.job_position}
        description={application.company_name}
        action={
          <>
            <Link
              to={`/applications/${id}/edit`}
              className="inline-flex min-h-11 items-center gap-2 rounded-pill border border-white/75 bg-white/45 px-5 py-2 text-sm font-semibold text-ink shadow-card hover:bg-white/65"
            >
              <PencilSimple size={18} aria-hidden="true" />
              Edit
            </Link>
            <Button variant="danger" onClick={handleDeleteApplication}>
              <Trash size={18} aria-hidden="true" />
              Hapus
            </Button>
          </>
        }
      />

      {actionMessage && (
        <div className="mb-4">
          <Alert variant="success">{actionMessage}</Alert>
        </div>
      )}
      {actionError && (
        <div className="mb-4">
          <Alert variant="error">{actionError}</Alert>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl">Detail Lamaran</h2>
              <Badge>{application.status}</Badge>
            </div>

            <form
              onSubmit={handleStatusSubmit}
              className="mb-4 flex flex-col gap-2 rounded-lg border border-surface p-3 sm:mb-6 sm:flex-row sm:items-end sm:gap-3 sm:p-4"
            >
              <div className="w-full min-w-0 sm:flex-1 sm:basis-48">
                <Select
                  label="Ubah status"
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                >
                  {STATUSES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </Select>
              </div>
              <Button
                type="submit"
                loading={updatingStatus}
                disabled={status === application.status}
                className="w-full sm:w-auto"
              >
                Update Status
              </Button>
            </form>

            <dl className="grid gap-4 sm:grid-cols-2">
              <DetailRow label="Jenis pekerjaan">{application.job_type}</DetailRow>
              <DetailRow label="Lokasi">{application.location || '—'}</DetailRow>
              <DetailRow label="Gaji">
                {formatSalary(application.salary_min, application.salary_max)}
              </DetailRow>
              <DetailRow label="Tanggal lamaran">
                {formatDate(application.application_date)}
              </DetailRow>
              <DetailRow label="URL lowongan">
                {application.job_url ? (
                  <a
                    href={application.job_url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="break-all text-primary underline"
                  >
                    {application.job_url}
                  </a>
                ) : (
                  '—'
                )}
              </DetailRow>
              <DetailRow label="Terakhir diperbarui">
                {formatDateTime(application.updated_at)}
              </DetailRow>
              <div className="sm:col-span-2">
                <DetailRow label="Deskripsi">
                  <span className="whitespace-pre-line">{application.description || '—'}</span>
                </DetailRow>
              </div>
            </dl>
          </Card>

          <Card>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl">Interviews</h2>
              <Button
                variant="secondary"
                onClick={() =>
                  setInterviewForm(interviewForm?.mode === 'create' ? null : { mode: 'create' })
                }
              >
                <Plus size={18} aria-hidden="true" />
                Tambah Interview
              </Button>
            </div>

            {interviewForm && (
              <div className="mb-5 rounded-lg border border-surface bg-canvas p-4">
                <h3 className="mb-3 text-lg">
                  {interviewForm.mode === 'edit' ? 'Edit Interview' : 'Interview Baru'}
                </h3>
                <InterviewForm
                  applicationId={id}
                  initial={interviewForm.mode === 'edit' ? interviewForm.interview : undefined}
                  onSaved={handleInterviewSaved}
                  onCancel={() => setInterviewForm(null)}
                />
              </div>
            )}

            {interviews.length === 0 ? (
              <p className="text-sm text-muted">Belum ada jadwal interview untuk lamaran ini.</p>
            ) : (
              <ul className="space-y-3">
                {interviews.map((interview) => (
                  <li key={interview.id} className="rounded-lg border border-surface p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1">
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
                              className="break-all text-primary underline"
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
                      <div className="flex flex-wrap gap-2">
                        <Link
                          to={`/interviews/${interview.id}`}
                          className="inline-flex min-h-11 items-center rounded-pill border border-white/75 bg-white/45 px-5 py-2 text-sm font-semibold text-ink shadow-card hover:bg-white/65"
                        >
                          Detail
                        </Link>
                        <Button
                          variant="secondary"
                          onClick={() => setInterviewForm({ mode: 'edit', interview })}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="danger"
                          onClick={() => handleDeleteInterview(interview)}
                          aria-label="Hapus interview"
                        >
                          Hapus
                        </Button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <h2 className="mb-4 text-xl">Catatan</h2>
            <form onSubmit={handleCreateNote} className="mb-5 space-y-3" noValidate>
              {noteError && <Alert variant="error">{noteError}</Alert>}
              <Textarea
                label="Tambah catatan"
                rows={3}
                placeholder="mis. HR: Budi, interview via Google Meet."
                value={noteContent}
                onChange={(event) => setNoteContent(event.target.value)}
              />
              <Button type="submit" loading={savingNote}>
                Simpan Catatan
              </Button>
            </form>

            {notes.length === 0 ? (
              <p className="text-sm text-muted">Belum ada catatan untuk lamaran ini.</p>
            ) : (
              <ul className="space-y-3">
                {notes.map((note) => (
                  <li key={note.id} className="rounded-lg border border-surface p-4">
                    {editingNote?.id === note.id ? (
                      <div className="space-y-3">
                        <Textarea
                          label="Ubah catatan"
                          rows={3}
                          value={editingNote.content}
                          onChange={(event) =>
                            setEditingNote({ ...editingNote, content: event.target.value })
                          }
                        />
                        <div className="flex gap-2">
                          <Button onClick={handleUpdateNote}>Simpan</Button>
                          <Button variant="secondary" onClick={() => setEditingNote(null)}>
                            Batal
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p className="whitespace-pre-line text-sm">{note.content}</p>
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs text-muted">
                            {formatDateTime(note.updated_at)}
                          </span>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              className="min-h-11 rounded-pill border border-white/60 bg-white/35 px-3 text-sm font-semibold text-primary underline"
                              onClick={() =>
                                setEditingNote({ id: note.id, content: note.content })
                              }
                            >
                              Ubah
                            </button>
                            <button
                              type="button"
                              className="min-h-11 rounded-pill px-3 text-sm font-medium text-danger underline"
                              onClick={() => handleDeleteNote(note)}
                            >
                              Hapus
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            )}

            {notesMeta && notesMeta.totalPages > 1 && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
                <p className="text-muted">
                  Halaman {notesMeta.currentPage} dari {notesMeta.totalPages}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    disabled={notesPage <= 1}
                    onClick={() => loadNotes(notesPage - 1)}
                  >
                    Sebelumnya
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={notesPage >= notesMeta.totalPages}
                    onClick={() => loadNotes(notesPage + 1)}
                  >
                    Berikutnya
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>

        <Card className="self-start">
          <h2 className="mb-4 text-xl">Riwayat Status</h2>
          {history.length === 0 ? (
            <p className="text-sm text-muted">Belum ada riwayat status.</p>
          ) : (
            <ol className="space-y-4">
              {history.map((item) => (
                <li key={item.id} className="border-l-2 border-surface pl-4">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                    {item.old_status ? (
                      <>
                        <span>{item.old_status}</span>
                        <span aria-hidden="true">→</span>
                        <span>{item.new_status}</span>
                      </>
                    ) : (
                      <span>Status awal: {item.new_status}</span>
                    )}
                  </p>
                  <p className="mt-1 text-xs text-muted">{formatDateTime(item.changed_at)}</p>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>
    </div>
  )
}
