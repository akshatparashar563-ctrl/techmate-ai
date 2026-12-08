import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Camera,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  LoaderCircle,
  MoreHorizontal,
  Plus,
  QrCode,
  ScanLine,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UsersRound,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Link } from 'react-router-dom'
import { StatsCard } from '../components/StatsCard'
import { useLateAlert } from '../components/lateAlertContext'
import type { BackendLecture, PunctualityAnalytics } from '../services/lateAlertApi'
import { startBackendLecture } from '../services/lateAlertApi'
import type { AuthUser } from '../services/authApi'

const CameraScanner = lazy(() => import('../components/CameraScanner').then((module) => ({ default: module.CameraScanner })))

type DashboardPageProps = {
  user: AuthUser
  lectures: BackendLecture[]
  analytics: PunctualityAnalytics | null
  loading: boolean
  search: string
  onCreate: () => void
  onQr: () => void
  onRefresh: () => void
  onToast: (message: string) => void
}

function formatIsoTime(value: string) {
  return new Date(value).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

function formatIsoDate(value: string) {
  return new Date(value).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
  })
}

function StatusBadge({ status }: { status: string }) {
  return <span className={`status-badge status-${status.toLowerCase()}`}><i />{status}</span>
}

function timeOfDayGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

const dashboardDate = new Date()
const todayLabel = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
}).format(dashboardDate)
const dateEyebrow = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric',
}).format(dashboardDate).toUpperCase()

function formatCountdown(milliseconds: number) {
  const totalSeconds = Math.ceil(Math.abs(milliseconds) / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  const remaining = [hours, minutes, seconds].map((value) => String(value).padStart(2, '0')).join(':')
  return milliseconds > 0 ? `Starts in ${remaining}` : `Scheduled ${remaining} ago`
}

function DashboardOperationsPanel({
  lectures,
  loading,
  onRefresh,
  onToast,
}: {
  lectures: BackendLecture[]
  loading: boolean
  onRefresh: () => void
  onToast: (message: string) => void
}) {
  const [now, setNow] = useState(() => new Date())
  const [scannerOpen, setScannerOpen] = useState(false)
  const [startingId, setStartingId] = useState('')
  const [verification, setVerification] = useState<{ state: 'pending' | 'success' | 'failure'; message: string } | null>(null)
  const { alerts, serviceError, checkInWithQr } = useLateAlert()
  const activeAlert = alerts[0]

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  const liveLecture = lectures.find((lecture) => lecture.status === 'Live')
  const scheduledLectures = lectures
    .filter((lecture) => ['Scheduled', 'Delayed'].includes(lecture.status))
    .sort((first, second) => Date.parse(first.scheduledStartTime) - Date.parse(second.scheduledStartTime))
  const nextLecture = liveLecture
    ?? scheduledLectures.find((lecture) => Date.parse(lecture.scheduledStartTime) >= now.getTime())
    ?? scheduledLectures[0]

  const handleQrToken = useCallback(async (token: string) => {
    setVerification({ state: 'pending', message: 'Verifying teacher identity, classroom, and scheduled lecture…' })
    try {
      const result = await checkInWithQr(token, activeAlert?.lectureId)
      setVerification({ state: 'success', message: result.message })
      setScannerOpen(false)
      onRefresh()
    } catch (error) {
      setVerification({
        state: 'failure',
        message: error instanceof Error ? error.message : 'Check-in verification failed. Active late alerts remain active.',
      })
    }
  }, [activeAlert?.lectureId, checkInWithQr, onRefresh])

  async function handleQuickStart(lectureId: string) {
    setStartingId(lectureId)
    try {
      await startBackendLecture(lectureId)
      onToast('Lecture started and marked Live.')
      onRefresh()
    } catch (error) {
      onToast(error instanceof Error ? error.message : 'Could not start lecture.')
    } finally {
      setStartingId('')
    }
  }

  return (
    <section className="dashboard-operations-grid" aria-label="Live lecture tools">
      <article className="panel dashboard-system-panel dashboard-clock-panel">
        <div className="dashboard-system-heading">
          <span className="dashboard-system-icon"><Clock3 size={17} /></span>
          <div><h2>Lecture time system</h2><p>Live local clock and assigned lecture timing</p></div>
          <span className="dashboard-live-indicator"><i /> LIVE</span>
        </div>
        <div className="dashboard-clock-readout" aria-live="off">
          <strong>{now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</strong>
          <span>{now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })} · {Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local time'}</span>
        </div>
        <div className="dashboard-next-lecture">
          {loading ? <span className="dashboard-system-muted">Loading assigned lecture times…</span> : nextLecture ? (
            <>
              <span className="dashboard-system-muted">{liveLecture ? 'CURRENTLY LIVE' : 'NEXT ASSIGNED LECTURE'}</span>
              <strong>{nextLecture.subject}{nextLecture.courseCode ? ` (${nextLecture.courseCode})` : ''}</strong>
              <span>{formatIsoTime(nextLecture.scheduledStartTime)} · {nextLecture.classroomName}</span>
              <b className={nextLecture.status === 'Delayed' ? 'dashboard-time-delayed' : ''}>
                {nextLecture.status === 'Live'
                  ? 'LIVE NOW'
                  : nextLecture.status === 'Delayed'
                    ? nextLecture.lateAlertStatus === 'active' ? 'LATE ALERT ACTIVE' : 'DELAYED · ARRIVAL NOT VERIFIED'
                    : formatCountdown(Date.parse(nextLecture.scheduledStartTime) - now.getTime())}
              </b>
            </>
          ) : <span className="dashboard-system-muted">No scheduled lectures yet. Use “Plan a lecture” or Timetable to add one.</span>}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <Link className="subtle-link" to="/timetable">Open timetable <ArrowRight size={14} /></Link>
          {nextLecture && nextLecture.status === 'Scheduled' && (
            <button
              className="text-link"
              disabled={startingId === nextLecture.id}
              onClick={() => void handleQuickStart(nextLecture.id)}
            >
              {startingId === nextLecture.id ? 'Starting…' : 'Start lecture'}
            </button>
          )}
        </div>
      </article>

      <article className="panel dashboard-system-panel dashboard-scanner-panel">
        <div className="dashboard-system-heading">
          <span className="dashboard-system-icon"><Camera size={17} /></span>
          <div><h2>Classroom QR check-in</h2><p>Verify teacher arrival directly from the dashboard</p></div>
          {activeAlert && <span className="dashboard-alert-chip"><ShieldAlert size={12} /> ALERT</span>}
        </div>
        {serviceError && <p className="dashboard-system-error" role="status">{serviceError}</p>}
        {activeAlert && (
          <div className="dashboard-active-alert">
            <strong>{activeAlert.subject}</strong>
            <span>{activeAlert.classroomName} · {activeAlert.delayMinutes} minutes delayed</span>
          </div>
        )}
        {scannerOpen ? (
          <Suspense fallback={<div className="dashboard-system-muted">Loading camera scanner…</div>}>
            <CameraScanner mode="scan" onToken={(token) => void handleQrToken(token)} />
          </Suspense>
        ) : activeAlert ? (
          <button className="button button-primary dashboard-scanner-start" onClick={() => { setVerification(null); setScannerOpen(true) }}>
            <ScanLine size={15} /> Start arrival scanner
          </button>
        ) : (
          <div className="dashboard-scanner-empty">
            <ShieldCheck size={23} />
            <strong>{nextLecture ? 'Ready for classroom check-in' : 'No late-arrival alert'}</strong>
            <span>Scan a classroom QR code anytime before or during a scheduled lecture to record your verified arrival time.</span>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
              <button className="button button-primary" onClick={() => { setVerification(null); setScannerOpen(true) }}>
                <ScanLine size={14} /> Open QR scanner
              </button>
              <Link className="text-link" to="/teacher/attendance-qr"><QrCode size={14} /> Classroom QR codes</Link>
            </div>
          </div>
        )}
        {verification && (
          <div className={`dashboard-scan-result dashboard-scan-${verification.state}`} role={verification.state === 'failure' ? 'alert' : 'status'}>
            {verification.state === 'pending' ? <LoaderCircle size={15} className="loading-spin" /> : verification.state === 'success' ? <CheckCircle2 size={15} /> : <ShieldAlert size={15} />}
            <span>{verification.message}</span>
          </div>
        )}
      </article>
    </section>
  )
}

export function DashboardPage({
  user,
  lectures,
  analytics,
  loading,
  search,
  onCreate,
  onQr,
  onRefresh,
  onToast,
}: DashboardPageProps) {
  const firstName = user.name.trim().split(/\s+/)[0] || 'Faculty'
  const summary = analytics?.summary ?? {
    totalLectures: lectures.length,
    completedLectures: lectures.filter((l) => l.status === 'Completed').length,
    liveLectures: lectures.filter((l) => l.status === 'Live').length,
    scheduledLectures: lectures.filter((l) => l.status === 'Scheduled').length,
    delayedLectures: lectures.filter((l) => l.status === 'Delayed').length,
    missedLectures: lectures.filter((l) => l.status === 'Expired').length,
    checkedInCount: lectures.filter((l) => l.arrivalVerified).length,
    onTimeCount: 0,
    lateCount: 0,
    evaluatedCount: 0,
    onTimeRate: 0,
    checkInRate: 0,
    avgDelayMinutes: 0,
  }
  const followUpCount = summary.lateCount + summary.missedLectures
  const punctualityMix = [
    { name: 'On Time', value: summary.onTimeCount, color: '#58b99c' },
    { name: 'Late', value: summary.lateCount, color: '#f1b85b' },
    { name: 'Missed', value: summary.missedLectures, color: '#ef8b8b' },
  ]
  const weeklyTrend = analytics?.weeklyTrend ?? [
    { day: 'Mon', rate: 0, previous: 0, total: 0 },
    { day: 'Tue', rate: 0, previous: 0, total: 0 },
    { day: 'Wed', rate: 0, previous: 0, total: 0 },
    { day: 'Thu', rate: 0, previous: 0, total: 0 },
    { day: 'Fri', rate: 0, previous: 0, total: 0 },
    { day: 'Sat', rate: 0, previous: 0, total: 0 },
    { day: 'Sun', rate: 0, previous: 0, total: 0 },
  ]
  const visibleLectures = lectures
    .filter((lecture) => `${lecture.subject} ${lecture.courseCode} ${lecture.classroomName}`.toLowerCase().includes(search.toLowerCase()))
    .slice(0, 5)
  const topInsight = analytics?.insights?.[0]
  const followUps = analytics?.followUps ?? []

  return (
    <div className="dashboard-page">
      <div className="page-heading dashboard-heading">
        <div>
          <div className="welcome-line"><span className="welcome-spark">✦</span> {dateEyebrow}</div>
          <h1>{timeOfDayGreeting()}, {firstName} <span className="wave">✦</span></h1>
          <p>Live lecture schedule, classroom QR check-in status, and punctuality summary.</p>
        </div>
        <div className="heading-actions">
          <span className="date-chip"><CalendarDays size={15} />{todayLabel}</span>
          <button className="button button-primary" onClick={onCreate}><Plus size={17} /> Plan a lecture</button>
        </div>
      </div>

      <DashboardOperationsPanel lectures={lectures} loading={loading} onRefresh={onRefresh} onToast={onToast} />

      <section className="stats-grid" aria-label="Teaching overview">
        <StatsCard
          label="Lectures scheduled"
          value={String(summary.totalLectures).padStart(2, '0')}
          note={`${summary.completedLectures} completed · ${summary.liveLectures} live · ${summary.scheduledLectures} upcoming`}
          icon={CalendarDays}
          tone="violet"
        />
        <StatsCard
          label="Check-in rate"
          value={`${summary.checkInRate}%`}
          note={`${summary.checkedInCount} of ${summary.totalLectures} lectures verified`}
          icon={UsersRound}
          tone="mint"
        />
        <StatsCard
          label="On-time arrivals"
          value={`${summary.onTimeRate}%`}
          note={`${summary.onTimeCount} on time · avg delay ${summary.avgDelayMinutes}m`}
          icon={Clock3}
          tone="amber"
        />
        <StatsCard
          label="Late or missed"
          value={String(followUpCount)}
          note={`${summary.lateCount} late · ${summary.missedLectures} missed`}
          icon={ArrowDownRight}
          tone="rose"
        />
      </section>

      <section className="dashboard-grid">
        <article className="panel trend-panel">
          <div className="panel-heading">
            <div>
              <div className="panel-title-row"><h2>Punctuality trend</h2><span className="tiny-pill">THIS WEEK</span></div>
              <p>On-time check-in percentage across your scheduled lectures</p>
            </div>
            <Link className="select-button" to="/analytics">Analytics <ChevronRight size={14} /></Link>
          </div>
          <div className="chart-legend">
            <span><i className="legend-dot violet-dot" /> This week</span>
            <span><i className="legend-dot pale-dot" /> Last week</span>
            <span className="chart-summary"><ArrowUpRight size={15} /> {summary.onTimeRate}% overall on-time</span>
          </div>
          <div className="trend-chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyTrend} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="attendanceFill" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#7868e8" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#7868e8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeDasharray="4 5" />
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} dy={10} />
                <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} axisLine={false} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 10 }} tickFormatter={(value: number) => `${value}%`} />
                <Tooltip
                  contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, fontSize: 12 }}
                  formatter={(value) => [`${value}%`, 'On-time rate']}
                />
                <Area type="monotone" dataKey="previous" stroke="#c9c4dd" strokeWidth={2} strokeDasharray="5 5" fill="transparent" />
                <Area type="monotone" dataKey="rate" stroke="#7566dd" strokeWidth={2.5} fill="url(#attendanceFill)" activeDot={{ r: 5, fill: '#7566dd', stroke: 'var(--surface)', strokeWidth: 3 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="panel mix-panel">
          <div className="panel-heading">
            <div><h2>Punctuality mix</h2><p>Across evaluated lecture check-ins</p></div>
            <button className="icon-button panel-more" aria-label="Refresh dashboard data" onClick={() => { onRefresh(); onToast('Refreshed lecture monitoring data.') }}><MoreHorizontal size={19} /></button>
          </div>
          <div className="mix-chart-wrap">
            <div className="mix-chart">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={punctualityMix} dataKey="value" nameKey="name" innerRadius={51} outerRadius={69} paddingAngle={4} stroke="none">
                    {punctualityMix.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                  </Pie>
                  <Tooltip formatter={(value) => [`${value} lectures`, '']} />
                </PieChart>
              </ResponsiveContainer>
              <div className="donut-label"><strong>{summary.evaluatedCount}</strong><span>evaluated</span></div>
            </div>
            <div className="mix-legend">
              {punctualityMix.map((item) => (
                <div className="mix-legend-row" key={item.name}>
                  <span><i style={{ backgroundColor: item.color }} />{item.name}</span>
                  <strong>{item.value}<small> lectures</small></strong>
                </div>
              ))}
            </div>
          </div>
          <Link className="subtle-link" to="/attendance">View check-in records <ArrowRight size={15} /></Link>
        </article>
      </section>

      <section className="dashboard-grid lower-grid">
        <article className="panel schedule-panel">
          <div className="panel-heading">
            <div><h2>Your teaching schedule</h2><p>Monitored lectures stored in MongoDB</p></div>
            <Link className="text-link" to="/lectures">Full schedule <ArrowRight size={15} /></Link>
          </div>
          <div className="schedule-table-wrap">
            <table className="data-table schedule-table">
              <thead><tr><th>CLASS</th><th>DATE & TIME</th><th>ROOM</th><th>STATUS</th><th /></tr></thead>
              <tbody>
                {visibleLectures.map((lecture) => (
                  <tr key={lecture.id}>
                    <td><div className="subject-cell"><span className="subject-icon"><BookOpen size={16} /></span><span><strong>{lecture.subject}</strong><small>{lecture.courseCode || 'Scheduled'}</small></span></div></td>
                    <td>
                      <strong className="table-date">{formatIsoDate(lecture.scheduledStartTime)}</strong>
                      <small className="table-subtext">
                        {formatIsoTime(lecture.scheduledStartTime)}
                        {lecture.scheduledEndTime ? ` – ${formatIsoTime(lecture.scheduledEndTime)}` : ''}
                      </small>
                    </td>
                    <td><span className="room-label">{lecture.classroomName}</span></td>
                    <td><StatusBadge status={lecture.status} /></td>
                    <td>
                      {lecture.arrivalVerified ? (
                        <span className="completed-check" title="Check-in verified"><Check size={16} /></span>
                      ) : lecture.status !== 'Completed' && lecture.status !== 'Expired' ? (
                        <Link className="row-action" to="/attendance/qr" aria-label={`Scan QR for ${lecture.subject}`} title="Scan classroom QR to check in"><ScanLine size={17} /></Link>
                      ) : <span className="completed-check"><Check size={16} /></span>}
                    </td>
                  </tr>
                ))}
                {visibleLectures.length === 0 && (
                  <tr>
                    <td className="empty-row" colSpan={5}>
                      {search ? `No lectures match “${search}”.` : 'No lectures scheduled yet. Click “Plan a lecture” to create one.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>

        <aside className="right-rail">
          <article className="insight-card">
            <div className="insight-kicker"><span><Sparkles size={14} /> MONITORING SIGNAL</span><span className="preview-chip">LIVE DATA</span></div>
            <h2>{topInsight?.title ?? 'Your lecture monitor is active.'}</h2>
            <p>{topInsight?.description ?? 'Scheduled lectures are monitored continuously for timely check-ins and classroom verification.'}</p>
            <Link className="insight-action" to="/ai-insights">Explore insights <ArrowRight size={15} /></Link>
            <div className="insight-orbit orbit-one" /><div className="insight-orbit orbit-two" />
          </article>

          <article className="panel followup-panel">
            <div className="panel-heading compact-heading">
              <div><h2>Late & missed log</h2><p>Sessions needing review</p></div>
              <span className="followup-count">{followUps.length}</span>
            </div>
            {followUps.slice(0, 2).map((item) => (
              <div className="followup-item" key={item.id}>
                <span className={`followup-avatar ${item.punctualityStatus === 'Missed' ? 'avatar-rose' : 'avatar-amber'}`}>
                  {item.subject.slice(0, 2).toUpperCase()}
                </span>
                <div>
                  <strong>{item.subject}</strong>
                  <small>{item.punctualityStatus} · {item.delayMinutes}m delay · {item.classroomName}</small>
                </div>
                <span className="followup-status">{item.punctualityStatus}</span>
              </div>
            ))}
            {followUps.length === 0 && (
              <div className="followup-item">
                <span className="followup-avatar avatar-amber">OK</span>
                <div><strong>All lectures on track</strong><small>No delayed or missed sessions recorded.</small></div>
              </div>
            )}
            <Link className="subtle-link followup-link" to="/attendance">See all check-ins <ArrowRight size={14} /></Link>
          </article>
        </aside>
      </section>

      <section className="quick-actions">
        <div className="quick-action-copy"><span className="quick-action-mark"><ScanLine size={18} /></span><span><strong>Ready to check in to a classroom?</strong><small>Open the live QR scanner or generate classroom QR codes.</small></span></div>
        <button className="button button-dark" onClick={onQr}>Manage classroom QR <ArrowRight size={16} /></button>
      </section>

      <div className="dashboard-footnote"><span><i /> Tech Mate Monitoring</span><span>Live data synced with MongoDB Atlas & Express API.</span><Link to="/reports">Reports <ChevronRight size={13} /></Link></div>
    </div>
  )
}
