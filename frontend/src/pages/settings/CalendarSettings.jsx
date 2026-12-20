import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { GoogleLogo } from '@phosphor-icons/react'
import { calendarService } from '../../services/calendar.service.js'
import { formatDateTime } from '../../utils/format.js'
import PageHeader from '../../components/ui/PageHeader.jsx'
import Card from '../../components/ui/Card.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Alert from '../../components/ui/Alert.jsx'
import Spinner from '../../components/ui/Spinner.jsx'

const CALLBACK_MESSAGES = {
  success: { variant: 'success', text: 'Google Calendar berhasil dihubungkan.' },
  denied: { variant: 'error', text: 'Koneksi Google Calendar dibatalkan.' },
  conflict: {
    variant: 'error',
    text: 'Akun Google tersebut sudah terhubung ke pengguna Applio lain.',
  },
  error: {
    variant: 'error',
    text: 'Gagal menghubungkan Google Calendar. Silakan coba lagi.',
  },
}

const CONNECTION_BADGE = {
  connected: { label: 'Terhubung', tone: 'primary' },
  revoked: { label: 'Dicabut', tone: 'accent' },
  error: { label: 'Error', tone: 'accent' },
  not_connected: { label: 'Belum terhubung', tone: 'neutral' },
}

export default function CalendarSettings() {
  const [searchParams] = useSearchParams()
  const callbackStatus = searchParams.get('status')
  const callbackMessage = CALLBACK_MESSAGES[callbackStatus]
  const [connection, setConnection] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [connecting, setConnecting] = useState(false)
  const [disconnecting, setDisconnecting] = useState(false)

  async function loadStatus() {
    setLoading(true)
    setError('')
    try {
      const data = await calendarService.status()
      setConnection(data.data)
    } catch (err) {
      if (err.status === 404) {
        setError('Integrasi Google Calendar belum tersedia di backend (Phase 8).')
      } else {
        setError(err.message || 'Gagal memuat status Google Calendar')
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadStatus()
  }, [])

  async function handleConnect() {
    setError('')
    setMessage('')
    setConnecting(true)
    try {
      const data = await calendarService.connect()
      const url = data.data?.authorization_url
      if (!url) throw new Error('Authorization URL tidak tersedia')
      window.location.assign(url)
    } catch (err) {
      if (err.status === 404) {
        setError('Integrasi Google Calendar belum tersedia di backend (Phase 8).')
      } else {
        setError(err.message || 'Gagal memulai koneksi Google Calendar')
      }
      setConnecting(false)
    }
  }

  async function handleDisconnect() {
    if (
      !window.confirm(
        'Putuskan koneksi Google Calendar? Event yang sudah dibuat di Google Calendar tidak ikut dihapus.',
      )
    ) {
      return
    }
    setError('')
    setMessage('')
    setDisconnecting(true)
    try {
      await calendarService.disconnect()
      setMessage('Koneksi Google Calendar berhasil diputuskan.')
      await loadStatus()
    } catch (err) {
      if (err.status === 404) {
        setError('Integrasi Google Calendar belum tersedia di backend (Phase 8).')
      } else {
        setError(err.message || 'Gagal memutuskan koneksi Google Calendar')
      }
    } finally {
      setDisconnecting(false)
    }
  }

  const connectionStatus = connection?.connection_status ?? 'not_connected'
  const badge = CONNECTION_BADGE[connectionStatus] ?? CONNECTION_BADGE.not_connected

  return (
    <div>
      <PageHeader
        title="Google Calendar"
        description="Sinkronkan jadwal interview dari Applio ke Google Calendar kamu."
      />

      <div className="max-w-3xl space-y-6">
        {callbackMessage && <Alert variant={callbackMessage.variant}>{callbackMessage.text}</Alert>}
        {message && <Alert variant="success">{message}</Alert>}
        {error && (
          <Alert variant="error">
            <div className="space-y-2">
              <p>{error}</p>
              <Button variant="secondary" onClick={loadStatus}>
                Muat ulang status
              </Button>
            </div>
          </Alert>
        )}

        <Card>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-xl">
              <GoogleLogo size={24} aria-hidden="true" />
              Status Koneksi
            </h2>
            {!loading && !error && <Badge tone={badge.tone}>{badge.label}</Badge>}
          </div>

          {loading ? (
            <Spinner label="Memuat status koneksi…" />
          ) : (
            !error && (
              <div className="space-y-4">
                {connectionStatus === 'connected' ? (
                  <dl className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                        Akun Google
                      </dt>
                      <dd className="mt-1 text-sm">{connection.google_email || '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                        Terhubung sejak
                      </dt>
                      <dd className="mt-1 text-sm">
                        {formatDateTime(connection.connected_at)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                        Terakhir diperbarui
                      </dt>
                      <dd className="mt-1 text-sm">
                        {formatDateTime(connection.updated_at)}
                      </dd>
                    </div>
                  </dl>
                ) : (
                  <p className="text-sm text-muted">
                    {connectionStatus === 'revoked' || connectionStatus === 'error'
                      ? 'Koneksi Google Calendar perlu dihubungkan ulang.'
                      : 'Belum ada akun Google Calendar yang terhubung.'}
                  </p>
                )}

                <div className="flex flex-wrap gap-2">
                  <Button loading={connecting} onClick={handleConnect}>
                    <GoogleLogo size={18} aria-hidden="true" />
                    {connectionStatus === 'connected' ? 'Ganti Akun Google' : 'Hubungkan Google Calendar'}
                  </Button>
                  {connectionStatus !== 'not_connected' && (
                    <Button
                      variant="danger"
                      loading={disconnecting}
                      onClick={handleDisconnect}
                    >
                      Putuskan Koneksi
                    </Button>
                  )}
                </div>
              </div>
            )
          )}
        </Card>

        <Card>
          <h2 className="mb-3 text-xl">Cara Kerja Sinkronisasi</h2>
          <ul className="list-disc space-y-2 pl-5 text-sm text-muted">
            <li>Sinkronisasi bersifat satu arah: Applio ke Google Calendar.</li>
            <li>
              Saat interview dibuat, diubah, atau dihapus di Applio, event di Google Calendar
              ikut dibuat, diperbarui, atau dihapus.
            </li>
            <li>Pengingat popup default disetel 1.440 menit (24 jam) sebelum interview.</li>
            <li>
              Memutuskan koneksi hanya menghapus kredensial lokal; event yang sudah ada di
              Google Calendar tidak dihapus otomatis.
            </li>
            <li>Perubahan jadwal langsung di Google Calendar tidak mengubah data di Applio.</li>
          </ul>
        </Card>
      </div>
    </div>
  )
}
