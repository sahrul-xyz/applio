import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext.jsx'
import Button from '../../components/ui/Button.jsx'
import Input from '../../components/ui/Input.jsx'
import Alert from '../../components/ui/Alert.jsx'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const registered = location.state?.registered
  const notice = location.state?.notice
  const from = location.state?.from || '/dashboard'

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(form)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err.message || 'Login gagal')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary font-display text-2xl font-semibold text-white">
            A
          </span>
          <h1 className="text-4xl">Masuk ke Applio</h1>
          <p className="mt-2 text-sm text-muted">Kelola lamaran pekerjaanmu di satu tempat.</p>
        </div>
        <div className="rounded-xl border border-surface bg-canvas p-6 shadow-elevated">
          <form className="space-y-4" onSubmit={handleSubmit} noValidate>
            {registered && <Alert variant="success">Registrasi berhasil. Silakan login.</Alert>}
            {notice && <Alert variant="success">{notice}</Alert>}
            {error && <Alert variant="error">{error}</Alert>}
            <Input
              label="Email"
              type="email"
              autoComplete="email"
              required
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
            />
            <Input
              label="Password"
              type="password"
              autoComplete="current-password"
              required
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
            />
            <Button type="submit" loading={loading} className="w-full">
              Login
            </Button>
          </form>
          <p className="mt-4 text-center text-sm text-muted">
            Belum punya akun?{' '}
            <Link to="/register" className="font-medium text-primary underline">
              Register
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
