import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import {
  CalendarBlank,
  EnvelopeSimple,
  GraduationCap,
  PencilSimple,
  SquaresFour,
  ShieldCheck,
  Stack,
  User,
} from '@phosphor-icons/react'
import { useAuth } from '../../contexts/AuthContext.jsx'
import { authService } from '../../services/auth.service.js'
import PageHeader from '../../components/ui/PageHeader.jsx'
import Card from '../../components/ui/Card.jsx'
import Input from '../../components/ui/Input.jsx'
import Textarea from '../../components/ui/Textarea.jsx'
import Button from '../../components/ui/Button.jsx'
import Alert from '../../components/ui/Alert.jsx'
import { StaggerGroup, StaggerItem } from '../../components/motion/MotionPrimitives.jsx'
import { formatDate } from '../../utils/format.js'

const cardTitleClass = 'text-xl font-extrabold text-ink'
const chipClass =
  'inline-flex max-w-full items-center break-words rounded-pill border border-white/70 bg-white/45 px-4 py-1.5 text-sm font-semibold text-ink shadow-card backdrop-blur-sm'
const editButtonClass =
  'inline-flex min-h-11 items-center gap-1.5 rounded-pill border border-white/60 bg-white/40 px-3.5 py-1.5 text-xs font-bold text-primary transition-[transform,background-color] duration-150 ease-out hover:bg-white/65 enabled:active:scale-[0.96]'

function parseTagList(value) {
  const seen = new Set()
  const items = []
  for (const part of value.split(',')) {
    const trimmed = part.trim()
    if (!trimmed) continue
    const key = trimmed.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    items.push(trimmed)
  }
  return items
}

export default function Profile() {
  const { user, setUser } = useAuth()
  const navigate = useNavigate()
  const reduce = useReducedMotion()

  const [editingAbout, setEditingAbout] = useState(false)
  const [aboutForm, setAboutForm] = useState({ about: '', interestsText: '' })
  const [aboutError, setAboutError] = useState('')
  const [savingAbout, setSavingAbout] = useState(false)

  const [editingEducation, setEditingEducation] = useState(false)
  const [educationForm, setEducationForm] = useState({ school: '', degree: '', period: '' })
  const [educationErrors, setEducationErrors] = useState({})
  const [educationError, setEducationError] = useState('')
  const [savingEducation, setSavingEducation] = useState(false)

  const [editingSkills, setEditingSkills] = useState(false)
  const [skillsText, setSkillsText] = useState('')
  const [skillsError, setSkillsError] = useState('')
  const [savingSkills, setSavingSkills] = useState(false)

  function openAboutEdit() {
    setAboutError('')
    setAboutForm({
      about: user?.about ?? '',
      interestsText: (user?.interests ?? []).join(', '),
    })
    setEditingAbout(true)
  }

  async function handleAboutSubmit(event) {
    event.preventDefault()
    setAboutError('')
    setSavingAbout(true)
    try {
      const data = await authService.updateProfile({
        name: user?.name ?? '',
        email: user?.email ?? '',
        about: aboutForm.about.trim() || null,
        interests: parseTagList(aboutForm.interestsText),
      })
      setUser(data.data)
      setEditingAbout(false)
    } catch (err) {
      setAboutError(err.errors?.[0]?.message || err.message || 'Gagal menyimpan About Me')
    } finally {
      setSavingAbout(false)
    }
  }

  function openEducationEdit() {
    setEducationError('')
    setEducationErrors({})
    setEducationForm({
      school: user?.education?.school ?? '',
      degree: user?.education?.degree ?? '',
      period: user?.education?.period ?? '',
    })
    setEditingEducation(true)
  }

  async function handleEducationSubmit(event) {
    event.preventDefault()
    setEducationError('')
    setEducationErrors({})
    setSavingEducation(true)
    try {
      const school = educationForm.school.trim()
      const degree = educationForm.degree.trim()
      const period = educationForm.period.trim()
      const education = school || degree || period ? { school, degree, period } : null

      const data = await authService.updateProfile({
        name: user?.name ?? '',
        email: user?.email ?? '',
        education,
      })
      setUser(data.data)
      setEditingEducation(false)
    } catch (err) {
      setEducationError(err.message || 'Gagal menyimpan pendidikan')
      setEducationErrors(mapFieldErrors(err))
    } finally {
      setSavingEducation(false)
    }
  }

  function openSkillsEdit() {
    setSkillsError('')
    setSkillsText((user?.skills ?? []).join(', '))
    setEditingSkills(true)
  }

  async function handleSkillsSubmit(event) {
    event.preventDefault()
    setSkillsError('')
    setSavingSkills(true)
    try {
      const data = await authService.updateProfile({
        name: user?.name ?? '',
        email: user?.email ?? '',
        skills: parseTagList(skillsText),
      })
      setUser(data.data)
      setEditingSkills(false)
    } catch (err) {
      setSkillsError(err.errors?.[0]?.message || err.message || 'Gagal menyimpan skills')
    } finally {
      setSavingSkills(false)
    }
  }

  const initial = (user?.name || user?.email || '?').charAt(0).toUpperCase()
  const joinedLabel = user?.created_at ? formatDate(user.created_at) : null
  const education = user?.education
  const interests = user?.interests ?? []
  const skills = user?.skills ?? []
  const headline = education?.school
    ? education.degree
      ? `${education.degree} • ${education.school}`
      : education.school
    : joinedLabel
      ? `Bergabung sejak ${joinedLabel}`
      : 'Member Applio'

  const swapInitial = reduce ? { opacity: 0 } : { opacity: 0, scale: 0.98 }
  const swapAnimate = reduce
    ? { opacity: 1, transition: { duration: 0.15, ease: 'easeOut' } }
    : { opacity: 1, scale: 1, transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] } }

  return (
    <StaggerGroup className="space-y-4 sm:space-y-6">
      <PageHeader title="Profile" className="mb-0" />

      <StaggerItem>
        <section className="glass-card relative overflow-hidden p-4 sm:px-7 sm:py-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-white/45 blur-2xl"
          />
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 1200 220"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="profile-wave-light" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.52" />
                <stop offset="100%" stopColor="#b6c8ff" stopOpacity="0.12" />
              </linearGradient>
              <linearGradient id="profile-wave-mid" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#8ea8ff" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#5a7df6" stopOpacity="0.14" />
              </linearGradient>
            </defs>
            <path
              d="M0 175 C190 105 360 128 545 158 C760 193 965 172 1200 76 L1200 220 L0 220 Z"
              fill="url(#profile-wave-light)"
            />
            <path
              d="M310 220 C500 156 670 148 850 177 C1010 203 1120 190 1200 154 L1200 220 Z"
              fill="url(#profile-wave-mid)"
            />
            <path
              d="M0 175 C190 105 360 128 545 158 C760 193 965 172 1200 76"
              fill="none"
              stroke="rgba(255,255,255,0.45)"
              strokeWidth="1.5"
            />
          </svg>
          <div className="relative flex flex-row flex-wrap items-center gap-3 sm:flex-nowrap sm:gap-5">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#7896ff] via-[#5577f5] to-[#3453dc] font-display text-2xl font-extrabold text-white shadow-[0_20px_40px_-20px_rgba(49,83,220,0.8)] ring-4 ring-white/60 sm:h-28 sm:w-28 sm:text-4xl">
              {initial}
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="break-words text-2xl font-extrabold text-ink sm:text-[34px]">
                {user?.name}
              </h2>
              <p className="mt-1.5 text-sm font-medium text-muted sm:text-base">{headline}</p>
            </div>
            <Button
              variant="secondary"
              onClick={() => navigate('/settings/account')}
              className="w-full bg-white/55 sm:w-auto sm:self-center"
            >
              <PencilSimple size={18} weight="bold" aria-hidden="true" />
              Edit Profile
            </Button>
          </div>
        </section>
      </StaggerItem>

      <StaggerItem>
        <span className="inline-flex min-h-11 items-center gap-2 rounded-pill bg-gradient-to-r from-[#5577f5] to-[#3453dc] px-5 py-2 text-sm font-semibold text-white shadow-glow">
          <SquaresFour size={18} weight="bold" aria-hidden="true" />
          Overview
        </span>
      </StaggerItem>

      <StaggerItem>
        <div className="grid gap-4 sm:gap-5 lg:grid-cols-2">
          <Card className="relative flex h-full flex-col justify-between overflow-hidden p-4 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <User size={24} className="shrink-0 text-ink" aria-hidden="true" />
                <h2 className={cardTitleClass}>About Me</h2>
              </div>
              {!editingAbout && (
                <button
                  type="button"
                  onClick={openAboutEdit}
                  className={editButtonClass}
                  aria-label="Edit About Me"
                >
                  <PencilSimple size={15} weight="bold" aria-hidden="true" />
                  Edit
                </button>
              )}
            </div>

            {editingAbout ? (
              <motion.form
                key="about-edit"
                initial={swapInitial}
                animate={swapAnimate}
                onSubmit={handleAboutSubmit}
                className="mt-4 space-y-4"
                noValidate
              >
                {aboutError && <Alert variant="error">{aboutError}</Alert>}
                <Textarea
                  label="Tentang saya"
                  rows={3}
                  maxLength={1000}
                  placeholder="Ceritakan latar belakang dan fokus kariermu…"
                  value={aboutForm.about}
                  onChange={(event) =>
                    setAboutForm({ ...aboutForm, about: event.target.value })
                  }
                />
                <Input
                  label="Interests"
                  placeholder="UI/UX Design, Web Development, Product Design"
                  hint="Pisahkan dengan koma, maksimal 20 item."
                  value={aboutForm.interestsText}
                  onChange={(event) =>
                    setAboutForm({ ...aboutForm, interestsText: event.target.value })
                  }
                />
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" loading={savingAbout}>
                    Simpan
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={savingAbout}
                    onClick={() => setEditingAbout(false)}
                  >
                    Batal
                  </Button>
                </div>
              </motion.form>
            ) : (
              <motion.div key="about-view" initial={swapInitial} animate={swapAnimate}>
                <p className="mt-4 text-[15px] leading-relaxed text-ink/90">
                  {user?.about ? (
                    user.about
                  ) : (
                    <span className="text-muted">
                      Belum ada deskripsi diri. Klik Edit untuk menambahkan.
                    </span>
                  )}
                </p>
                <div className="mt-5 border-t border-white/60 pt-4">
                  <h3 className="text-sm font-extrabold text-ink">Interests</h3>
                  {interests.length > 0 ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {interests.map((interest) => (
                        <span key={interest} className={chipClass}>
                          {interest}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2 text-sm text-muted">Belum ada minat ditambahkan.</p>
                  )}
                </div>
              </motion.div>
            )}
          </Card>

          <Card className="relative flex h-full flex-col justify-between overflow-hidden p-4 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <GraduationCap size={24} className="shrink-0 text-ink" aria-hidden="true" />
                <h2 className={cardTitleClass}>Education</h2>
              </div>
              {!editingEducation && (
                <button
                  type="button"
                  onClick={openEducationEdit}
                  className={editButtonClass}
                  aria-label="Edit Education"
                >
                  <PencilSimple size={15} weight="bold" aria-hidden="true" />
                  Edit
                </button>
              )}
            </div>

            {editingEducation ? (
              <motion.form
                key="education-edit"
                initial={swapInitial}
                animate={swapAnimate}
                onSubmit={handleEducationSubmit}
                className="mt-4 space-y-3"
                noValidate
              >
                {educationError && <Alert variant="error">{educationError}</Alert>}
                <Input
                  label="Institusi / Universitas"
                  placeholder="Cakrawala University"
                  maxLength={150}
                  value={educationForm.school}
                  error={educationErrors['education.school']}
                  onChange={(event) =>
                    setEducationForm({ ...educationForm, school: event.target.value })
                  }
                />
                <Input
                  label="Jurusan / Gelar"
                  placeholder="S1 Ilmu Komputer"
                  maxLength={150}
                  value={educationForm.degree}
                  error={educationErrors['education.degree']}
                  onChange={(event) =>
                    setEducationForm({ ...educationForm, degree: event.target.value })
                  }
                />
                <Input
                  label="Periode"
                  placeholder="2025 – Sekarang"
                  maxLength={100}
                  value={educationForm.period}
                  error={educationErrors['education.period']}
                  onChange={(event) =>
                    setEducationForm({ ...educationForm, period: event.target.value })
                  }
                />
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button type="submit" loading={savingEducation}>
                    Simpan
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={savingEducation}
                    onClick={() => setEditingEducation(false)}
                  >
                    Batal
                  </Button>
                </div>
              </motion.form>
            ) : education?.school || education?.degree || education?.period ? (
              <motion.div
                key="education-view"
                initial={swapInitial}
                animate={swapAnimate}
                className="my-auto flex items-center gap-4 pt-5"
              >
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-white/75 bg-white/55 text-primary shadow-card">
                  <GraduationCap size={28} weight="fill" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  {education.school && (
                    <p className="break-words text-base font-extrabold text-ink">{education.school}</p>
                  )}
                  {education.degree && (
                    <p className="break-words text-sm font-medium text-ink/80">{education.degree}</p>
                  )}
                  {education.period && (
                    <p className="mt-0.5 text-sm text-muted">{education.period}</p>
                  )}
                </div>
              </motion.div>
            ) : (
              <motion.p
                key="education-empty"
                initial={swapInitial}
                animate={swapAnimate}
                className="my-auto pt-5 text-sm text-muted"
              >
                Belum ada data pendidikan. Klik Edit untuk menambahkan.
              </motion.p>
            )}
          </Card>

          <Card className="relative flex h-full flex-col overflow-hidden p-4 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Stack size={24} className="shrink-0 text-ink" aria-hidden="true" />
                <h2 className={cardTitleClass}>Skills</h2>
              </div>
              {!editingSkills && (
                <button
                  type="button"
                  onClick={openSkillsEdit}
                  className={editButtonClass}
                  aria-label="Edit Skills"
                >
                  <PencilSimple size={15} weight="bold" aria-hidden="true" />
                  Edit
                </button>
              )}
            </div>

            {editingSkills ? (
              <motion.form
                key="skills-edit"
                initial={swapInitial}
                animate={swapAnimate}
                onSubmit={handleSkillsSubmit}
                className="mt-4 space-y-4"
                noValidate
              >
                {skillsError && <Alert variant="error">{skillsError}</Alert>}
                <Input
                  label="Daftar skills"
                  placeholder="UI/UX Design, Web Design, Mobile Design"
                  hint="Pisahkan setiap skill dengan koma, maksimal 20 item."
                  value={skillsText}
                  onChange={(event) => setSkillsText(event.target.value)}
                />
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" loading={savingSkills}>
                    Simpan
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={savingSkills}
                    onClick={() => setEditingSkills(false)}
                  >
                    Batal
                  </Button>
                </div>
              </motion.form>
            ) : skills.length > 0 ? (
              <motion.div
                key="skills-view"
                initial={swapInitial}
                animate={swapAnimate}
                className="mt-5 flex flex-wrap gap-2.5"
              >
                {skills.map((skill) => (
                  <span key={skill} className={chipClass}>
                    {skill}
                  </span>
                ))}
              </motion.div>
            ) : (
              <motion.p
                key="skills-empty"
                initial={swapInitial}
                animate={swapAnimate}
                className="mt-5 text-sm text-muted"
              >
                Belum ada skill. Klik Edit untuk menambahkan.
              </motion.p>
            )}
          </Card>

          <Card className="flex h-full flex-col p-4 sm:p-6">
            <div className="flex items-center gap-3">
              <User size={24} className="shrink-0 text-ink" aria-hidden="true" />
              <h2 className={cardTitleClass}>Quick Info</h2>
            </div>
            <ul className="mt-5 space-y-3.5 text-sm">
              <li className="flex items-center gap-3">
                <EnvelopeSimple size={20} className="shrink-0 text-muted" aria-hidden="true" />
                <span className="break-all font-medium text-ink">{user?.email}</span>
              </li>
              <li className="flex items-center gap-3">
                <CalendarBlank size={20} className="shrink-0 text-muted" aria-hidden="true" />
                <span className="font-medium text-ink">
                  {joinedLabel ? `Bergabung sejak ${joinedLabel}` : 'Member Applio'}
                </span>
              </li>
              <li className="flex items-center gap-3">
                <ShieldCheck size={20} className="shrink-0 text-muted" aria-hidden="true" />
                <span className="font-medium text-ink">Status akun aktif</span>
              </li>
            </ul>
          </Card>
        </div>
      </StaggerItem>

      <StaggerItem>
        <Link
          to="/settings/account"
          className="glass-card flex min-h-14 items-center justify-between gap-3 p-4 text-base font-bold text-primary transition-[transform,background-color] duration-150 hover:bg-white/65 active:scale-[0.99] sm:p-5"
        >
          <span>Pengaturan Akun</span>
          <span aria-hidden="true">→</span>
        </Link>
      </StaggerItem>
    </StaggerGroup>
  )
}
