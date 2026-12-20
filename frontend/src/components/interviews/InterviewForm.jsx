import { useEffect, useState } from 'react'
import { interviewService } from '../../services/interview.service.js'
import { INTERVIEW_TYPES } from '../../constants.js'
import { browserTimezone, localInputToIso, toDateTimeLocal } from '../../utils/format.js'
import Input from '../ui/Input.jsx'
import Select from '../ui/Select.jsx'
import Textarea from '../ui/Textarea.jsx'
import Button from '../ui/Button.jsx'
import Alert from '../ui/Alert.jsx'

function initialState(interview) {
  if (!interview) {
    return {
      application_id: '',
      interview_date: '',
      duration_minutes: 60,
      interview_type: 'Online',
      location: '',
      meeting_url: '',
      notes: '',
    }
  }
  return {
    application_id: String(interview.application_id),
    interview_date: toDateTimeLocal(interview.interview_date),
    duration_minutes: interview.duration_minutes ?? 60,
    interview_type: interview.interview_type ?? 'Online',
    location: interview.location ?? '',
    meeting_url: interview.meeting_url ?? '',
    notes: interview.notes ?? '',
  }
}

export default function InterviewForm({
  applicationId,
  applications = [],
  initial,
  onSaved,
  onCancel,
}) {
  const isEdit = Boolean(initial)
  const [form, setForm] = useState(() => ({
    ...initialState(initial),
    application_id: applicationId ? String(applicationId) : String(initial?.application_id ?? ''),
  }))
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const timezone = browserTimezone()

  useEffect(() => {
    setForm({
      ...initialState(initial),
      application_id: applicationId ? String(applicationId) : String(initial?.application_id ?? ''),
    })
  }, [initial, applicationId])

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setFieldErrors({})
    setSaving(true)
    const payload = {
      application_id: Number(applicationId || form.application_id),
      interview_date: form.interview_date ? localInputToIso(form.interview_date) : '',
      duration_minutes: Number(form.duration_minutes),
      timezone,
      interview_type: form.interview_type,
      location: form.location || null,
      meeting_url: form.meeting_url || null,
      notes: form.notes || null,
    }
    try {
      const data = isEdit
        ? await interviewService.update(initial.id, payload)
        : await interviewService.create(payload)
      onSaved(data.data)
    } catch (err) {
      setError(err.message || 'Gagal menyimpan interview')
      const mapped = {}
      for (const item of err.errors ?? []) mapped[item.field] = item.message
      setFieldErrors(mapped)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {error && <Alert variant="error">{error}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2">
        {!applicationId && (
          <Select
            label="Lamaran *"
            value={form.application_id}
            error={fieldErrors.application_id}
            disabled={isEdit}
            onChange={(event) => update('application_id', event.target.value)}
          >
            <option value="">Pilih lamaran</option>
            {applications.map((application) => (
              <option key={application.id} value={application.id}>
                {application.company_name} — {application.job_position}
              </option>
            ))}
          </Select>
        )}
        <Input
          label="Tanggal & jam *"
          type="datetime-local"
          required
          value={form.interview_date}
          error={fieldErrors.interview_date}
          hint={`Mengikuti zona waktu perangkat: ${timezone}`}
          onChange={(event) => update('interview_date', event.target.value)}
        />
        <Input
          label="Durasi (menit) *"
          type="number"
          min="15"
          max="1440"
          step="1"
          required
          value={form.duration_minutes}
          error={fieldErrors.duration_minutes}
          onChange={(event) => update('duration_minutes', event.target.value)}
        />
        <Select
          label="Tipe interview *"
          value={form.interview_type}
          error={fieldErrors.interview_type}
          onChange={(event) => update('interview_type', event.target.value)}
        >
          {INTERVIEW_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </Select>
        <Input
          label="Lokasi"
          value={form.location}
          error={fieldErrors.location}
          placeholder="mis. Kantor Jakarta / Google Meet"
          onChange={(event) => update('location', event.target.value)}
        />
        <Input
          label="Meeting URL"
          type="url"
          placeholder="https://"
          value={form.meeting_url}
          error={fieldErrors.meeting_url}
          onChange={(event) => update('meeting_url', event.target.value)}
        />
      </div>
      <Textarea
        label="Catatan interview"
        value={form.notes}
        error={fieldErrors.notes}
        onChange={(event) => update('notes', event.target.value)}
      />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" loading={saving}>
          {isEdit ? 'Simpan Perubahan' : 'Simpan Interview'}
        </Button>
        {onCancel && (
          <Button variant="secondary" onClick={onCancel}>
            Batal
          </Button>
        )}
      </div>
    </form>
  )
}
