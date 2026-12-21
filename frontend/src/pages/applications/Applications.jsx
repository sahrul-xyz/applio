import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { MagnifyingGlass, Plus, Trash } from '@phosphor-icons/react'
import { applicationService } from '../../services/application.service.js'
import { JOB_TYPES, SORT_FIELDS, STATUSES } from '../../constants.js'
import PageHeader from '../../components/ui/PageHeader.jsx'
import Input from '../../components/ui/Input.jsx'
import Select from '../../components/ui/Select.jsx'
import Button from '../../components/ui/Button.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Alert from '../../components/ui/Alert.jsx'
import Spinner from '../../components/ui/Spinner.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { SoftReveal } from '../../components/motion/MotionPrimitives.jsx'
import { formatDate } from '../../utils/format.js'

export default function Applications() {
  const [searchParams] = useSearchParams()
  const initialSearch = searchParams.get('search') ?? ''
  const [filters, setFilters] = useState({
    searchInput: initialSearch,
    search: initialSearch,
    status: '',
    job_type: '',
    sortBy: 'created_at',
    sortOrder: 'DESC',
    page: 1,
  })
  const [items, setItems] = useState([])
  const [meta, setMeta] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const query = {
    search: filters.search,
    status: filters.status,
    job_type: filters.job_type,
    sortBy: filters.sortBy,
    sortOrder: filters.sortOrder,
    page: filters.page,
    limit: 10,
  }

  async function load() {
    setLoading(true)
    setError('')
    try {
      const data = await applicationService.list(query)
      setItems(data.data)
      setMeta(data.meta)
    } catch (err) {
      setError(err.message || 'Gagal memuat lamaran')
    } finally {
      setLoading(false)
    }
  }

  const urlSearch = searchParams.get('search') ?? ''

  useEffect(() => {
    setFilters((prev) => ({ ...prev, searchInput: urlSearch, search: urlSearch, page: 1 }))
  }, [urlSearch])

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.search, filters.status, filters.job_type, filters.sortBy, filters.sortOrder, filters.page])

  function updateFilter(patch) {
    setFilters((prev) => ({ ...prev, ...patch }))
  }

  function handleSearch(event) {
    event.preventDefault()
    updateFilter({ search: filters.searchInput, page: 1 })
  }

  async function handleDelete(application) {
    const confirmed = window.confirm(
      `Hapus lamaran di ${application.company_name}? Catatan, interview, dan riwayat status ikut terhapus.`,
    )
    if (!confirmed) return
    try {
      await applicationService.remove(application.id)
      load()
    } catch (err) {
      setError(err.message || 'Gagal menghapus lamaran')
    }
  }

  return (
    <div>
      <PageHeader
        title="Applications"
        description="Semua lamaran pekerjaan yang kamu catat."
        action={
          <Link
            to="/applications/new"
            className="inline-flex min-h-11 items-center gap-2 rounded-pill bg-primary px-5 py-2 text-sm font-medium text-white transition-[transform,opacity] duration-150 ease-out hover:opacity-90 not-disabled:active:scale-[0.96]"
          >
            <Plus size={18} aria-hidden="true" />
            Tambah Lamaran
          </Link>
        }
      />

      <form
        onSubmit={handleSearch}
        className="glass-card mb-4 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <div className="sm:col-span-2 lg:col-span-2">
          <Input
            label="Cari perusahaan atau posisi"
            type="search"
            placeholder="mis. Frontend"
            value={filters.searchInput}
            onChange={(event) => updateFilter({ searchInput: event.target.value })}
          />
        </div>
        <Select
          label="Status"
          value={filters.status}
          onChange={(event) => updateFilter({ status: event.target.value, page: 1 })}
        >
          <option value="">Semua status</option>
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </Select>
        <Select
          label="Jenis pekerjaan"
          value={filters.job_type}
          onChange={(event) => updateFilter({ job_type: event.target.value, page: 1 })}
        >
          <option value="">Semua jenis</option>
          {JOB_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </Select>
        <div className="flex items-end gap-2">
          <Select
            label="Urutkan"
            wrapperClassName="min-w-0 flex-1"
            className="min-w-0"
            value={filters.sortBy}
            onChange={(event) => updateFilter({ sortBy: event.target.value, page: 1 })}
          >
            {SORT_FIELDS.map((field) => (
              <option key={field.value} value={field.value}>
                {field.label}
              </option>
            ))}
          </Select>
          <Button type="submit" aria-label="Cari" className="shrink-0 px-4">
            <MagnifyingGlass size={18} aria-hidden="true" />
          </Button>
        </div>
      </form>

      {loading && <Spinner />}
      {error && <Alert variant="error">{error}</Alert>}

      {!loading && !error && items.length === 0 && (
        <EmptyState
          title="Tidak ada lamaran"
          description="Belum ada lamaran yang cocok atau kamu belum menambahkan lamaran."
        />
      )}

      {!loading && items.length > 0 && (
        <SoftReveal className="glass-card overflow-hidden">
          <ul className="divide-y divide-white/60 md:hidden">
            {items.map((application) => (
              <li key={application.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      to={`/applications/${application.id}`}
                      className="block font-display text-base font-bold text-primary no-underline"
                    >
                      {application.company_name}
                    </Link>
                    <p className="mt-0.5 text-sm font-medium text-ink">
                      {application.job_position}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      {application.job_type} · {formatDate(application.application_date)}
                    </p>
                  </div>
                  <Badge className="shrink-0">{application.status}</Badge>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    to={`/applications/${application.id}/edit`}
                    className="inline-flex min-h-11 flex-1 items-center justify-center rounded-pill border border-white/75 bg-white/45 px-4 text-sm font-semibold text-ink shadow-card transition-[transform,background-color] duration-150 ease-out hover:bg-white/65 active:scale-[0.96]"
                  >
                    Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleDelete(application)}
                    className="inline-flex min-h-11 w-11 shrink-0 items-center justify-center rounded-pill border border-white/75 bg-white/45 text-danger shadow-card transition-[transform,background-color] duration-150 ease-out hover:bg-white/65 enabled:active:scale-[0.96]"
                    aria-label={`Hapus lamaran ${application.company_name}`}
                  >
                    <Trash size={18} aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-surface text-muted">
                  <th className="p-4 font-medium">Perusahaan</th>
                  <th className="p-4 font-medium">Posisi</th>
                  <th className="p-4 font-medium">Jenis</th>
                  <th className="p-4 font-medium">Status</th>
                  <th className="p-4 font-medium">Tanggal</th>
                  <th className="p-4 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {items.map((application) => (
                  <tr
                    key={application.id}
                    className="border-b border-surface/70 transition-colors duration-100 ease-out last:border-0 hover:bg-white/25"
                  >
                    <td className="p-4">
                      <Link
                        to={`/applications/${application.id}`}
                        className="font-medium text-primary no-underline hover:underline"
                      >
                        {application.company_name}
                      </Link>
                    </td>
                    <td className="p-4">{application.job_position}</td>
                    <td className="p-4">{application.job_type}</td>
                    <td className="p-4">
                      <Badge>{application.status}</Badge>
                    </td>
                    <td className="p-4">{formatDate(application.application_date)}</td>
                    <td className="p-4">
                      <div className="flex justify-end gap-2">
                        <Link
                          to={`/applications/${application.id}/edit`}
                          className="inline-flex min-h-11 items-center rounded-pill border border-white/75 bg-white/45 px-4 text-sm font-semibold text-ink shadow-card transition-[transform,background-color] duration-150 ease-out hover:bg-white/65 active:scale-[0.96]"
                        >
                          Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(application)}
                          className="inline-flex min-h-11 w-11 items-center justify-center rounded-pill border border-white/75 bg-white/45 text-danger shadow-card transition-[transform,background-color] duration-150 ease-out hover:bg-white/65 enabled:active:scale-[0.96]"
                          aria-label={`Hapus lamaran ${application.company_name}`}
                        >
                          <Trash size={18} aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {meta && (
            <div className="flex flex-col items-stretch justify-between gap-3 border-t border-surface p-4 text-sm sm:flex-row sm:items-center">
              <p className="text-muted">
                Halaman {meta.currentPage} dari {meta.totalPages || 1} · {meta.totalItems} lamaran
              </p>
              <div className="grid grid-cols-2 gap-2 sm:flex">
                <Button
                  variant="secondary"
                  disabled={filters.page <= 1}
                  onClick={() => updateFilter({ page: filters.page - 1 })}
                >
                  Sebelumnya
                </Button>
                <Button
                  variant="secondary"
                  disabled={filters.page >= meta.totalPages}
                  onClick={() => updateFilter({ page: filters.page + 1 })}
                >
                  Berikutnya
                </Button>
              </div>
            </div>
          )}
        </SoftReveal>
      )}
    </div>
  )
}
