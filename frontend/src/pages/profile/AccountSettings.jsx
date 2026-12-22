import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ShieldCheck, User } from '@phosphor-icons/react'
import { useAuth } from '../../contexts/AuthContext.jsx'
import { authService } from '../../services/auth.service.js'
import PageHeader from '../../components/ui/PageHeader.jsx'
import Card from '../../components/ui/Card.jsx'
import Input from '../../components/ui/Input.jsx'
import Button from '../../components/ui/Button.jsx'
import Alert from '../../components/ui/Alert.jsx'
import { StaggerGroup, StaggerItem } from '../../components/motion/MotionPrimitives.jsx'
import { formatDate } from '../../utils/format.js'

const cardTitleClass = 'text-xl font-extrabold text-ink'

function mapFieldErrors(err) {
  const mapped = {}
  for (const item of err.errors ?? []) mapped[item.field] = item.message
  return mapped
}

export default function AccountSettings() {
  const { user, setUser, logout } = useAuth()
  const navigate = useNavigate()
  const hasPassword = user?.has_password !== false
  const [profileForm, setProfileForm] = useState({ name: user?.name ?? '', email: user?.email ?? '' })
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
      const data = await authService.updateProfile(profileForm)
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
      await authService.changePassword(
        hasPassword
          ? {
              current_password: passwordForm.current_password,
              new_password: passwordForm.new_password,
            }
          : { new_password: passwordForm.new_password },
      )
      navigate('/login', {
        replace: true,
        state: {
          notice: hasPassword
            ? 'Password berhasil diubah. Silakan login kembali.'
            : 'Password berhasil diatur. Silakan login kembali.',
        },
      })
      await logout()
    } catch (err) {
      setPasswordError(err.message || 'Gagal mengganti password')
      setPasswordErrors(mapFieldErrors(err))
    } finally {
      setSavingPassword(false)
    }
  }

  const joinedLabel = user?.created_at ? formatDate(user.created_at) : null

  return (
    <StaggerGroup className="space-y-4 sm:space-y-6">
      <PageHeader title="Pengaturan Akun" className="mb-0" />
      <StaggerItem>
        <div className="grid gap-4 sm:gap-5 lg:grid-cols-2">
          <Card className="flex h-full flex-col p-4 sm:p-6">
            <div className="mb-4 flex items-center gap-3">
              <User size={24} className="shrink-0 text-ink" aria-hidden="true" />
              <h2 className={cardTitleClass}>Informasi Profil</h2>
            </div>
            <form onSubmit={handleProfileSubmit} className="flex flex-1 flex-col gap-4" noValidate>
              {profileMessage && <Alert variant="success">{profileMessage}</Alert>}
              {profileError && <Alert variant="error">{profileError}</Alert>}
              <Input
                label="Nama *"
                autoComplete="name"
                required
                value={profileForm.name}
                error={profileErrors.name}
                onChange={(event) => setProfileForm({ ...profileForm, name: event.target.value })}
              />
              <Input
                label="Email *"
                type="email"
                autoComplete="email"
                required
                value={profileForm.email}
                error={profileErrors.email}
                onChange={(event) => setProfileForm({ ...profileForm, email: event.target.value })}
              />
              <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-2">
                <Button type="submit" loading={savingProfile}>Simpan Profil</Button>
                {joinedLabel && <p className="text-xs text-muted">Akun dibuat pada {joinedLabel}</p>}
              </div>
            </form>
          </Card>

          <Card className="flex h-full flex-col p-4 sm:p-6">
            <div className="mb-2 flex items-center gap-3">
              <ShieldCheck size={24} className="shrink-0 text-ink" aria-hidden="true" />
              <h2 className={cardTitleClass}>Keamanan Akun</h2>
            </div>
            <p className="mb-4 text-sm text-muted">
              {hasPassword
                ? 'Setelah password diganti, semua sesi dicabut dan kamu perlu login ulang.'
                : 'Akun ini masuk lewat Google. Atur password agar bisa login lewat email juga.'}
            </p>
            <form onSubmit={handlePasswordSubmit} className="flex flex-1 flex-col gap-4" noValidate>
              {passwordError && <Alert variant="error">{passwordError}</Alert>}
              {hasPassword && (
                <Input
                  label="Password saat ini *"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={passwordForm.current_password}
                  error={passwordErrors.current_password}
                  onChange={(event) => setPasswordForm({ ...passwordForm, current_password: event.target.value })}
                />
              )}
              <Input
                label="Password baru *"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                hint="Minimal 8 karakter dan berbeda dari password saat ini."
                value={passwordForm.new_password}
                error={passwordErrors.new_password}
                onChange={(event) => setPasswordForm({ ...passwordForm, new_password: event.target.value })}
              />
              <Input
                label="Konfirmasi password baru *"
                type="password"
                autoComplete="new-password"
                required
                value={passwordForm.confirm_password}
                error={passwordErrors.confirm_password}
                onChange={(event) => setPasswordForm({ ...passwordForm, confirm_password: event.target.value })}
              />
              <div className="mt-auto pt-2">
                <Button type="submit" loading={savingPassword}>
                  {hasPassword ? 'Ganti Password' : 'Atur Password'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </StaggerItem>
    </StaggerGroup>
  )
}
