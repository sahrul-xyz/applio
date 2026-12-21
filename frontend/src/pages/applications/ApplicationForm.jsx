import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { applicationService } from '../../services/application.service.js'
import { JOB_TYPES } from '../../constants.js'
import PageHeader from '../../components/ui/PageHeader.jsx'
import Card from '../../components/ui/Card.jsx'
import Input from '../../components/ui/Input.jsx'
import Select from '../../components/ui/Select.jsx'
import Textarea from '../../components/ui/Textarea.jsx'
import Button from '../../components/ui/Button.jsx'
import Alert from '../../components/ui/Alert.jsx'
import Spinner from '../../components/ui/Spinner.jsx'

const EMPTY_FORM = {
  company_name: '',
  job_position: '',
  job_type: 'Full-time',
  location: '',
  salary_min: '',
  salary_max: '',
  application_date: '',
  job_url: '',
  description: '',
}

function today() {
  return new Date().toISOString().slice(0, 10)
}

export default function ApplicationForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = Boolean(id)
  const [form, setForm] = useState({ ...EMPTY_FORM, application_date: today() })
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(isEdit)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!isEdit) return
    let active = true
    applicationService
      .get(id)
      .then((data) => {
        if (!active) return
        const app = data.data
        setForm({
          company_name: app.company_name ?? '',
          job_position: app.job_position ?? '',
          job_type: app.job_type ?? 'Full-time',
          location: app.location ?? '',
          salary_min: app.salary_min ?? '',
          salary_max: app.salary_max ?? '',
          application_date: app.application_date ?? '',
          job_url: app.job_url ?? '',
          description: app.description ?? '',
        })
      })
      .catch((err) => {
        if (active) setError(err.message || 'Gagal memuat lamaran')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [id, isEdit])

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setFieldErrors({})
    setSaving(true)
    const payload = {
      company_name: form.company_name,
      job_position: form.job_position,
      job_type: form.job_type,
      location: form.location || null,
      salary_min: form.salary_min === '' ? null : Number(form.salary_min),
      salary_max: form.salary_max === '' ? null : Number(form.salary_max),
      application_date: form.application_date,
      job_url: form.job_url || null,
      description: form.description || null,
    }
    try {
      const data = isEdit
        ? await applicationService.update(id, payload)
        : await applicationService.create(payload)
      navigate(`/applications/${data.data.id}`, { replace: true })
    } catch (err) {
      setError(err.message || 'Gagal menyimpan lamaran')
      const mapped = {}
      for (const item of err.errors ?? []) mapped[item.field] = item.message
      setFieldErrors(mapped)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Spinner />

  return (
    <div>
      <PageHeader
        title={isEdit ? 'Edit Application' : 'Tambah Lamaran'}
        description={
          isEdit
            ? 'Perbarui informasi lamaran. Status diubah dari halaman detail.'
            : 'Catat lowongan atau lamaran baru.'
        }
      />
      <Card className="max-w-3xl">
        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          {error && <Alert variant="error">{error}</Alert>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Nama perusahaan *"
              required
              value={form.company_name}
              error={fieldErrors.company_name}
              onChange={(event) => update('company_name', event.target.value)}
            />
            <Input
              label="Posisi *"
              required
              value={form.job_position}
              error={fieldErrors.job_position}
              onChange={(event) => update('job_position', event.target.value)}
            />
            <Select
              label="Jenis pekerjaan *"
              value={form.job_type}
              error={fieldErrors.job_type}
              onChange={(event) => update('job_type', event.target.value)}
            >
              {JOB_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </Select>
            <Input
              label="Lokasi"
              value={form.location}
              error={fieldErrors.location}
              onChange={(event) => update('location', event.target.value)}
            />
            <Input
              label="Tanggal lamaran *"
              type="date"
              required
              value={form.application_date}
              error={fieldErrors.application_date}
              onChange={(event) => update('application_date', event.target.value)}
            />
            <Input
              label="URL lowongan"
              type="url"
              placeholder="https://"
              value={form.job_url}
              error={fieldErrors.job_url}
              onChange={(event) => update('job_url', event.target.value)}
            />
            <Input
              label="Salary minimum"
              type="number"
              min="0"
              step="1"
              value={form.salary_min}
              error={fieldErrors.salary_min}
              onChange={(event) => update('salary_min', event.target.value)}
            />
            <Input
              label="Salary maximum"
              type="number"
              min="0"
              step="1"
              value={form.salary_max}
              error={fieldErrors.salary_max}
              onChange={(event) => update('salary_max', event.target.value)}
            />
          </div>
          <Textarea
            label="Deskripsi"
            value={form.description}
            error={fieldErrors.description}
            onChange={(event) => update('description', event.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" loading={saving}>
              {isEdit ? 'Simpan Perubahan' : 'Simpan Lamaran'}
            </Button>
            <Link
              to={isEdit ? `/applications/${id}` : '/applications'}
              className="inline-flex min-h-11 items-center rounded-pill border border-white/75 bg-white/45 px-5 py-2 text-sm font-semibold text-ink shadow-card hover:bg-white/65"
            >
              Batal
            </Link>
          </div>
        </form>
      </Card>
    </div>
  )
}
