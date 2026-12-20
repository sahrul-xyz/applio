import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext.jsx'
import { authService } from '../../services/auth.service.js'
import PageHeader from '../../components/ui/PageHeader.jsx'
import Card from '../../components/ui/Card.jsx'
import Input from '../../components/ui/Input.jsx'
import Button from '../../components/ui/Button.jsx'
import Alert from '../../components/ui/Alert.jsx'
import { formatDateTime } from '../../utils/format.js'

function mapFieldErrors(err) {
  const mapped = {}
  for (const item of err.errors ?? []) mapped[item.field] = item.message
  return mapped
}

export default function Profile() {
  const { user, setUser, logout } = useAuth()
  const navigate = useNavigate()
  const [profileForm, setProfileForm] = useState({
    name: user?.name ?? '',
    email: user?.email ?? '',
  })
  const [profileErrors, setProfileErrors] = useState({})
  const [profileError, setProfileError] = useState('')
  const [profileMessage, setProfileMessage] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)

  const [passwordForm, setPasswordForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  })
  const [passwordErrors, setPasswordErrors] = useState({})
  const [passwordError, setPasswordError] = useState('')
  const [savingPassword, setSavingPassword] = useState(false)

  async function handleProfileSubmit(event) {
    event.preventDefault()
    setProfileError('')
    setProfileMessage('')
    setProfileErrors({})
    setSavingProfile(true)
    try {
      const data = await authService.updateProfile({
        name: profileForm.name,
        email: profileForm.email,
      })
      setUser(data.data)
      setProfileMessage('Profil berhasil diperbarui.')
    } catch (err) {
      setProfileError(err.message || 'Gagal memperbarui profil')
      setProfileErrors(mapFieldErrors(err))
    } finally {
      setSavingProfile(false)
    }
  }

  async function handlePasswordSubmit(event) {
    event.preventDefault()
    setPasswordError('')
    setPasswordErrors({})
    if (passwordForm.new_password !== passwordForm.confirm_password) {
      setPasswordErrors({ confirm_password: 'Konfirmasi password tidak cocok' })
      return
    }
    setSavingPassword(true)
    try {
      await authService.changePassword({
        current_password: passwordForm.current_password,
        new_password: passwordForm.new_password,
      })
      navigate('/login', {
        replace: true,
        state: { notice: 'Password berhasil diubah. Silakan login kembali.' },
      })
      await logout()
    } catch (err) {
      setPasswordError(err.message || 'Gagal mengganti password')
      setPasswordErrors(mapFieldErrors(err))
    } finally {
      setSavingPassword(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Profile"
        description="Kelola informasi akun dan keamanan akun Applio kamu."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 text-xl">Informasi Profil</h2>
          <form onSubmit={handleProfileSubmit} className="space-y-4" noValidate>
            {profileMessage && <Alert variant="success">{profileMessage}</Alert>}
            {profileError && <Alert variant="error">{profileError}</Alert>}
            <Input
              label="Nama *"
              autoComplete="name"
              required
              value={profileForm.name}
              error={profileErrors.name}
              onChange={(event) =>
                setProfileForm({ ...profileForm, name: event.target.value })
              }
            />
            <Input
              label="Email *"
              type="email"
              autoComplete="email"
              required
              value={profileForm.email}
              error={profileErrors.email}
              onChange={(event) =>
                setProfileForm({ ...profileForm, email: event.target.value })
              }
            />
            <Button type="submit" loading={savingProfile}>
              Simpan Profil
            </Button>
          </form>
          {user?.created_at && (
            <p className="mt-4 text-xs text-muted">
              Akun dibuat pada {formatDateTime(user.created_at)}
            </p>
          )}
        </Card>

        <Card>
          <h2 className="mb-1 text-xl">Ganti Password</h2>
          <p className="mb-4 text-sm text-muted">
            Setelah password diganti, semua sesi dicabut dan kamu perlu login ulang.
          </p>
          <form onSubmit={handlePasswordSubmit} className="space-y-4" noValidate>
            {passwordError && <Alert variant="error">{passwordError}</Alert>}
            <Input
              label="Password saat ini *"
              type="password"
              autoComplete="current-password"
              required
              value={passwordForm.current_password}
              error={passwordErrors.current_password}
              onChange={(event) =>
                setPasswordForm({ ...passwordForm, current_password: event.target.value })
              }
            />
            <Input
              label="Password baru *"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              hint="Minimal 8 karakter dan berbeda dari password saat ini."
              value={passwordForm.new_password}
              error={passwordErrors.new_password}
              onChange={(event) =>
                setPasswordForm({ ...passwordForm, new_password: event.target.value })
              }
            />
            <Input
              label="Konfirmasi password baru *"
              type="password"
              autoComplete="new-password"
              required
              value={passwordForm.confirm_password}
              error={passwordErrors.confirm_password}
              onChange={(event) =>
                setPasswordForm({ ...passwordForm, confirm_password: event.target.value })
              }
            />
            <Button type="submit" loading={savingPassword}>
              Ganti Password
            </Button>
          </form>
        </Card>
      </div>
    </div>
  )
}
