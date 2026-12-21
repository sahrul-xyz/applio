import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { NoteBlank } from '@phosphor-icons/react'
import { applicationService } from '../../services/application.service.js'
import { formatDateTime } from '../../utils/format.js'
import PageHeader from '../../components/ui/PageHeader.jsx'
import Card from '../../components/ui/Card.jsx'
import Alert from '../../components/ui/Alert.jsx'
import Spinner from '../../components/ui/Spinner.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { StaggerGroup, StaggerItem } from '../../components/motion/MotionPrimitives.jsx'

export default function Notes() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const applicationsData = await applicationService.list({
          limit: 100,
          sortBy: 'created_at',
          sortOrder: 'DESC',
        })
        const groups = await Promise.all(
          applicationsData.data.map(async (application) => {
            const notesData = await applicationService.notes(application.id, {
              limit: 100,
              page: 1,
            })
            return notesData.data.map((note) => ({ ...note, application }))
          }),
        )
        if (!active) return
        const flattened = groups
          .flat()
          .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
        setItems(flattened)
      } catch (err) {
        if (active) setError(err.message || 'Gagal memuat catatan')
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
        title="Notes"
        description="Semua catatan penting dari lamaran pekerjaan kamu."
      />

      {loading && <Spinner label="Memuat catatan…" />}
      {error && <Alert variant="error">{error}</Alert>}

      {!loading && !error && items.length === 0 && (
        <EmptyState
          title="Belum ada catatan"
          description="Tambahkan catatan dari halaman detail lamaran untuk melihatnya di sini."
        />
      )}

      {!loading && items.length > 0 && (
        <StaggerGroup delay={0.04} className="space-y-3">
          {items.map((note) => (
            <StaggerItem key={note.id}>
              <Card>
                <div className="flex items-start gap-3 sm:gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/80 bg-gradient-to-br from-white/90 to-[#c8d7ff] text-primary shadow-card sm:h-11 sm:w-11">
                    <NoteBlank size={20} aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="break-words whitespace-pre-line text-[15px] text-ink">{note.content}</p>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                      <Link
                        to={`/applications/${note.application.id}`}
                        className="font-semibold text-primary hover:underline"
                      >
                        {note.application.company_name} — {note.application.job_position}
                      </Link>
                      <span>{formatDateTime(note.updated_at)}</span>
                    </div>
                  </div>
                </div>
              </Card>
            </StaggerItem>
          ))}
        </StaggerGroup>
      )}
    </div>
  )
}
