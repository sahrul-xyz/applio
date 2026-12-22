import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { GoogleLogo } from '@phosphor-icons/react'
import { useAuth } from '../../contexts/AuthContext.jsx'
import Button from '../../components/ui/Button.jsx'
import Input from '../../components/ui/Input.jsx'
import Alert from '../../components/ui/Alert.jsx'
import AppBackdrop from '../../components/layout/AppBackdrop.jsx'
import { StaggerGroup, StaggerItem } from '../../components/motion/MotionPrimitives.jsx'

export default function Register() {
  const { register, loginWithGoogle } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setFieldErrors({})
    setLoading(true)
    try {
      await register(form)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(err.message || 'Registrasi gagal')
      const mapped = {}
      for (const item of err.errors ?? []) mapped[item.field] = item.message
      setFieldErrors(mapped)
    } finally {
      setLoading(false)
    }
  }

  async function handleGoogle() {
    setError('')
    setLoading(true)
    try {
      await loginWithGoogle()
    } catch (err) {
      setError(err.message || 'Gagal masuk dengan Google')
      setLoading(false)
    }
  }

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden px-4 py-10">
      <AppBackdrop />
      <StaggerGroup className="relative z-10 w-full max-w-md">
        <StaggerItem className="mb-8 text-center">
          <span className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/70 bg-white/45 shadow-elevated backdrop-blur">
            <img src="/logo.png" alt="Applio" className="h-12 w-12 object-contain" />
          </span>
          <h1 className="text-3xl font-extrabold text-ink sm:text-4xl">Buat Akun Applio</h1>
          <p className="mt-2 text-muted">Mulai catat dan pantau lamaran pekerjaanmu.</p>
        </StaggerItem>
        <StaggerItem className="glass-card p-6 sm:p-8">
          <form className="space-y-4" onSubmit={handleSubmit} noValidate>
            {error && <Alert variant="error">{error}</Alert>}
            <Input
              label="Nama"
              type="text"
              autoComplete="name"
              required
              value={form.name}
              error={fieldErrors.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
            />
            <Input
              label="Email"
              type="email"
              autoComplete="email"
              required
              value={form.email}
              error={fieldErrors.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
            />
            <Input
              label="Password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              hint="Minimal 8 karakter."
              value={form.password}
              error={fieldErrors.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
            />
            <Button type="submit" loading={loading} className="w-full">
              Register
            </Button>
          </form>
          <div className="my-4 flex items-center gap-3 text-xs font-medium uppercase tracking-wide text-muted">
            <span className="h-px flex-1 bg-ink/10" />
            atau
            <span className="h-px flex-1 bg-ink/10" />
          </div>
          <Button
            type="button"
            variant="secondary"
            loading={loading}
            onClick={handleGoogle}
            className="w-full"
          >
            <GoogleLogo size={18} aria-hidden="true" />
            Lanjutkan dengan Google
          </Button>
          <p className="mt-5 text-center text-sm text-muted">
            Sudah punya akun?{' '}
            <Link to="/login" className="font-semibold text-primary hover:underline">
              Login
            </Link>
          </p>
        </StaggerItem>
      </StaggerGroup>
    </div>
  )
}
