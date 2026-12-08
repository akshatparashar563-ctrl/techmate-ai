import { useState, type FormEvent } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BookOpenCheck,
  CalendarDays,
  Check,
  GraduationCap,
  QrCode,
  Sparkles,
  UsersRound,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, FormInput } from '../components/ui'
import { login, register } from '../services/authApi'
import type { AuthUser } from '../services/authApi'

function PublicNavbar() {
  return (
    <header className="public-navbar">
      <Link to="/" className="public-brand" aria-label="Tech Mate home">
        <span className="brand-mark"><GraduationCap size={22} /></span>
        <span className="brand-name">Tech <span>Mate</span></span>
      </Link>
      <nav className="public-nav" aria-label="Public navigation">
        <a href="#platform">Platform</a>
        <a href="#how-it-works">How it works</a>
        <a href="#impact">Impact</a>
      </nav>
      <div className="public-nav-actions">
        <Link className="public-login-link" to="/login">Log in</Link>
        <Link className="button button-primary" to="/register">Get started <ArrowRight size={15} /></Link>
      </div>
    </header>
  )
}

function LandingDashboardPreview() {
  return (
    <div className="landing-preview">
      <div className="preview-window-bar"><span /><span /><span /><small>TECH MATE · TEACHER LECTURE MONITORING</small></div>
      <div className="preview-window-content">
        <div className="preview-welcome"><div><small>MONDAY, 08:42 AM</small><strong>Your lectures, on time.</strong></div><span className="preview-live"><i /> LIVE</span></div>
        <div className="preview-kpis">
          <div><small>ON-TIME RATE</small><strong>94.8%</strong><span className="mini-positive">↑ 4.2%</span></div>
          <div><small>ACTIVE LECTURES</small><strong>03</strong><span>Across 2 departments</span></div>
          <div><small>LATE ALERTS</small><strong>01</strong><span>Awaiting QR scan</span></div>
        </div>
        <div className="preview-chart">
          <div className="preview-chart-heading"><span><strong>Punctuality pulse</strong><small>Weekly teacher check-in trend</small></span><span className="preview-chart-chip">This week⌄</span></div>
          <div className="preview-sparkline"><svg viewBox="0 0 520 110" preserveAspectRatio="none" role="img" aria-label="Illustrative weekly punctuality chart"><defs><linearGradient id="landing-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#8273e6" stopOpacity=".2" /><stop offset="1" stopColor="#8273e6" stopOpacity="0" /></linearGradient></defs><path d="M0 81 C30 77 30 55 70 60 S120 88 160 65 S205 48 235 58 S280 83 318 51 S365 60 400 39 S450 56 520 20 L520 110 L0 110Z" fill="url(#landing-fill)" /><path d="M0 81 C30 77 30 55 70 60 S120 88 160 65 S205 48 235 58 S280 83 318 51 S365 60 400 39 S450 56 520 20" fill="none" stroke="#7668dc" strokeWidth="3" vectorEffect="non-scaling-stroke" /></svg></div>
          <div className="preview-chart-days"><span>MON</span><span>TUE</span><span>WED</span><span>THU</span><span>FRI</span><span>SAT</span><span>SUN</span></div>
        </div>
        <div className="preview-bottom-row">
          <div className="preview-live-class"><span className="preview-course-icon"><BookOpenCheck size={16} /></span><span><small>NOW IN SESSION</small><strong>Data Structures</strong><small>CS-501 · Room 204</small></span><span className="preview-attendance">On time <small>verified</small></span></div>
          <div className="preview-qr-tile"><QrCode size={18} /><span><strong>Classroom QR check-in</strong><small>Backend verified</small></span><ArrowUpRight size={15} /></div>
        </div>
      </div>
      <div className="preview-float-chip"><span><Check size={13} /></span> Teacher arrival verified <small>just now</small></div>
    </div>
  )
}

export function LandingPage() {
  return (
    <div className="public-page">
      <PublicNavbar />
      <main>
        <section className="landing-hero">
          <div className="landing-copy">
            <div className="landing-kicker"><span /> TEACHER LECTURE MONITORING, IN SYNC</div>
            <h1>Make every lecture <em>count.</em></h1>
            <p className="landing-lede">Monitor scheduled lectures, verify classroom QR check-ins, detect late starts automatically, and track faculty punctuality in real time.</p>
            <div className="landing-ctas">
              <Link className="button button-primary landing-primary" to="/register">Create your workspace <ArrowRight size={16} /></Link>
              <a className="landing-text-link" href="#platform"><span className="play-icon">▶</span> Explore the platform</a>
            </div>
            <div className="landing-proof"><div className="proof-avatars"><span>AM</span><span>JR</span><span>SK</span><span>+2k</span></div><span><strong>Built for punctual teaching days</strong><small>For faculty, department heads, and campus teams</small></span></div>
          </div>
          <LandingDashboardPreview />
          <div className="landing-orb landing-orb-a" /><div className="landing-orb landing-orb-b" />
        </section>

        <section className="trust-strip" id="impact">
          <span>DESIGNED FOR TEACHER LECTURE MONITORING</span>
          <div><span><GraduationCap size={17} /> Faculty timetable tracking</span><span><UsersRound size={17} /> Classroom QR verification</span><span><BarChart3 size={17} /> Punctuality analytics</span></div>
        </section>

        <section className="landing-features" id="platform">
          <div className="section-heading">
            <span className="eyebrow">ONE CONNECTED WORKSPACE</span>
            <h2>Less delay. More <em>teaching.</em></h2>
            <p>Keep scheduled lectures, classroom arrivals, late alerts, and punctuality reports unified in one clear workspace.</p>
          </div>
          <div className="feature-grid">
            <article className="feature-card"><span className="feature-icon feature-violet"><CalendarDays size={20} /></span><span className="eyebrow">SCHEDULE</span><h3>Timetables that stay on track</h3><p>Manage weekly recurring timetables and daily scheduled lectures with automatic grace-period monitoring.</p><Link to="/register">Explore planning <ArrowRight size={14} /></Link></article>
            <article className="feature-card"><span className="feature-icon feature-mint"><QrCode size={20} /></span><span className="eyebrow">VERIFY</span><h3>Classroom QR check-in</h3><p>Verify teacher identity, assigned classroom, and scheduled slot before clearing late-arrival beep alerts.</p><Link to="/register">Explore check-ins <ArrowRight size={14} /></Link></article>
            <article className="feature-card"><span className="feature-icon feature-amber"><Sparkles size={20} /></span><span className="eyebrow">MONITOR</span><h3>Turn arrival logs into insights</h3><p>Review on-time rates, delay durations, lecture history, and exportable punctuality reports.</p><Link to="/register">Explore analytics <ArrowRight size={14} /></Link></article>
          </div>
        </section>

        <section className="landing-cta" id="how-it-works">
          <div><span className="eyebrow">A CLEARER LECTURE RHYTHM</span><h2>Start with real-time classroom visibility.</h2><p>One workspace for faculty schedules, QR check-in verification, late-arrival alerts, and performance reports.</p></div>
          <Link className="button button-primary" to="/register">Get started <ArrowRight size={15} /></Link>
          <div className="cta-decoration"><Sparkles size={70} /></div>
        </section>
      </main>
      <footer className="public-footer"><Link to="/" className="public-brand"><span className="brand-mark"><GraduationCap size={19} /></span><span className="brand-name">Tech <span>Mate</span></span></Link><span>Teacher Lecture Monitoring System · Tech Mate.</span><Link to="/login">Sign in <ArrowRight size={13} /></Link></footer>
    </div>
  )
}

function AuthLayout({ children, mode }: { children: React.ReactNode; mode: 'login' | 'register' }) {
  return (
    <div className="auth-page">
      <div className="auth-visual">
        <Link to="/" className="public-brand"><span className="brand-mark"><GraduationCap size={21} /></span><span className="brand-name">Tech <span>Mate</span></span></Link>
        <div className="auth-visual-content">
          <span className="landing-kicker"><span /> TEACHER LECTURE MONITORING</span>
          <h1>{mode === 'login' ? <>Welcome back to<br /><em>Tech Mate.</em></> : <>Start monitoring<br /><em>every lecture.</em></>}</h1>
          <p>One secure workspace for teacher timetables, classroom QR check-ins, late alerts, and punctuality analytics.</p>
          <div className="auth-visual-list"><span><Check size={15} /> Scheduled lecture & timetable tracking</span><span><Check size={15} /> Backend-verified classroom QR check-ins</span><span><Check size={15} /> Real-time late alerts & punctuality reports</span></div>
        </div>
        <div className="auth-visual-footer">
          <div>TECH MATE <span>·</span> ORIENTAL COLLEGE OF TECHNOLOGY</div>
          <small>Campus project by Akshat Parashar · Bhopal, India</small>
        </div>
        <div className="auth-visual-orb" />
      </div>
      <main className="auth-main">
        <div className="auth-mobile-brand"><Link to="/" className="public-brand"><span className="brand-mark"><GraduationCap size={20} /></span><span className="brand-name">Tech <span>Mate</span></span></Link></div>
        {children}
      </main>
    </div>
  )
}

export function LoginPage({ onLogin }: { onLogin: (user: AuthUser) => void }) {
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    const form = new FormData(event.currentTarget)
    try {
      const result = await login({
        email: String(form.get('email') ?? ''),
        password: String(form.get('password') ?? ''),
      })
      const { role } = result.user
      onLogin(result.user)
      navigate(role === 'student' ? '/student/dashboard' : role === 'admin' ? '/admin/dashboard' : '/teacher/dashboard')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Sign-in failed. Try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout mode="login">
      <div className="auth-form-wrap">
        <span className="eyebrow">SECURE WORKSPACE ACCESS</span>
        <h2>Sign in to Tech Mate</h2>
        <p className="auth-subtitle">Teacher lecture monitoring workspace for Oriental College of Technology, Bhopal.</p>
        <div className="auth-demo-note"><GraduationCap size={15} /><span><strong>Secure sign-in</strong> — your credentials are verified by the Tech Mate backend and never stored in plain text.</span></div>
        <form className="auth-form" onSubmit={submit}>
          <FormInput label="Email address" name="email" type="email" autoComplete="email" placeholder="faculty@college.edu" required />
          <FormInput label="Password" name="password" type="password" autoComplete="current-password" placeholder="Enter your password" required />
          {error && <p className="auth-error" role="alert">{error}</p>}
          <Button type="submit" variant="primary" className="auth-submit" disabled={submitting}>{submitting ? 'Signing in…' : 'Sign in'} <ArrowRight size={16} /></Button>
        </form>
        <p className="auth-switch">New faculty member? <Link to="/register">Create a teacher account</Link></p>
        <p className="auth-credit">Developed by Akshat Parashar · Oriental College of Technology, Bhopal, India</p>
        <Link className="auth-back-link" to="/">← Back to home</Link>
      </div>
    </AuthLayout>
  )
}

export function RegistrationPage({ onRegister }: { onRegister: (user: AuthUser) => void }) {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (password.length < 8) {
      setError('Use at least 8 characters for the password.')
      return
    }
    if (password !== confirmPassword) {
      setError('Those passwords do not match.')
      return
    }
    const form = new FormData(event.currentTarget)
    setSubmitting(true)
    try {
      const result = await register({
        name: String(form.get('name') ?? ''),
        email: String(form.get('email') ?? ''),
        password,
        role: 'teacher',
        department: String(form.get('department') ?? '').trim() || undefined,
        employeeNumber: String(form.get('employeeNumber') ?? '').trim() || undefined,
      })
      onRegister(result.user)
      navigate('/teacher/dashboard')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Registration failed. Try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout mode="register">
      <div className="auth-form-wrap register-form-wrap">
        <span className="eyebrow">FACULTY ONBOARDING</span>
        <h2>Create your Tech Mate account</h2>
        <p className="auth-subtitle">Register as a teacher to manage timetables, QR check-ins, and lecture monitoring.</p>
        <div className="auth-demo-note"><Sparkles size={15} /><span><strong>Secure account</strong> — passwords are hashed on the server with bcrypt and verified via JWT sessions.</span></div>
        <form className="auth-form" onSubmit={submit}>
          <FormInput label="Full name" name="name" autoComplete="name" placeholder="Dr. / Prof. Full Name" required />
          <FormInput label="College email" name="email" type="email" autoComplete="email" placeholder="faculty@college.edu" required />
          <FormInput label="Department (optional)" name="department" placeholder="e.g. Computer Science" />
          <FormInput label="Employee ID (optional)" name="employeeNumber" placeholder="e.g. FAC-204" />
          <FormInput label="Create password" name="password" type="password" autoComplete="new-password" placeholder="At least 8 characters" value={password} onChange={(event) => setPassword(event.target.value)} required />
          <FormInput label="Confirm password" name="confirm-password" type="password" autoComplete="new-password" placeholder="Enter it again" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required />
          {error && <p className="auth-error" role="alert">{error}</p>}
          <label className="auth-terms"><input type="checkbox" required /> I agree to the <a href="#terms">Terms of Service</a> and <a href="#privacy">Privacy Policy</a>.</label>
          <Button type="submit" variant="primary" className="auth-submit" disabled={submitting}>{submitting ? 'Creating account…' : 'Create teacher account'} <ArrowRight size={16} /></Button>
        </form>
        <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
      </div>
    </AuthLayout>
  )
}
