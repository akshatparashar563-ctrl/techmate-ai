import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bot,
  Building2,
  Camera,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  FileClock,
  GraduationCap,
  Lightbulb,
  MessageCircle,
  Mic,
  MoreHorizontal,
  Play,
  Plus,
  QrCode,
  RefreshCw,
  ScanLine,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserRound,
  UsersRound,
  Video,
  Wifi,
  CheckCircle2,
  LoaderCircle,
} from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { Link, useParams } from 'react-router-dom'
import { AttendanceTrendChart } from '../components/Charts'
import { useLateAlert } from '../components/lateAlertContext'
import { Button, DataTable, FormInput, LoadingState, StatusBadge, type TableColumn } from '../components/ui'
import { weeklyAttendance } from '../data/mockData'
import { StatsCard } from '../components/StatsCard'
import { changePassword, updateProfile, type AuthUser } from '../services/authApi'
import { verifyAttendanceToken } from '../services/attendanceApi'
import {
  createArrivalQr,
  createBackendClassroom,
  createBackendLecture,
  createStaticClassroomQr,
  createTimetableSlot,
  deleteTimetableSlot,
  endBackendLecture,
  getBackendClassrooms,
  getBackendLectures,
  getBackendTeachers,
  getTimetableSlots,
  startBackendLecture,
  type BackendClassroom,
  type BackendLecture,
  type BackendTeacher,
  type IssuedClassroomQr,
  type IssuedStaticClassroomQr,
  type PunctualityAnalytics,
  type TeacherCheckInRecord,
  type TimetableSlot,
} from '../services/lateAlertApi'

const CameraScanner = lazy(() => import('../components/CameraScanner').then((module) => ({ default: module.CameraScanner })))

function PageHeader({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return (
    <div className="page-heading">
      <div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>
      {action && <div className="page-header-action">{action}</div>}
    </div>
  )
}

function formatIsoTime(value: string) {
  return new Date(value).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

function formatLongIsoDate(value: string) {
  return new Date(value).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}

function formatHhMm(value: string) {
  const [hours, minutes] = value.split(':').map(Number)
  const date = new Date()
  date.setHours(hours, minutes, 0, 0)
  return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

function getWeekStart(offset: number) {
  const date = new Date()
  date.setHours(12, 0, 0, 0)
  const day = date.getDay()
  date.setDate(date.getDate() - ((day + 6) % 7) + offset * 7)
  return date
}

function asIsoDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function formatElapsed(startIso: string | null, nowMs: number) {
  if (!startIso) return '00:00:00'
  const seconds = Math.max(0, Math.floor((nowMs - new Date(startIso).getTime()) / 1000))
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':')
}

export function StudentDashboardPage({ user }: { user: AuthUser }) {
  const [verification, setVerification] = useState<{ state: 'pending' | 'success' | 'failure'; message: string } | null>(null)
  const firstName = user.name.trim().split(/\s+/)[0] || 'Student'

  const handleAttendanceToken = async (token: string) => {
    setVerification({ state: 'pending', message: 'Checking the QR token with the Tech Mate service…' })
    try {
      const result = await verifyAttendanceToken(token)
      setVerification({ state: result.success ? 'success' : 'failure', message: result.message })
    } catch (error) {
      setVerification({
        state: 'failure',
        message: error instanceof Error ? error.message : 'Verification failed. The scan was not recorded.',
      })
    }
  }

  return (
    <div className="management-page">
      <div className="student-welcome-card">
        <div>
          <span className="eyebrow">TECH MATE WORKSPACE</span>
          <h1>Hello, {firstName}.</h1>
          <p>Tech Mate is primarily a teacher lecture monitoring workspace. Use the scanner below if you have an active session QR.</p>
          <div className="student-welcome-actions">
            <Link className="button button-primary" to="/settings">Account settings <ArrowRight size={15} /></Link>
          </div>
        </div>
        <div className="student-welcome-art"><div className="student-art-circle art-circle-one" /><div className="student-art-circle art-circle-two" /><span className="student-art-icon"><GraduationCap size={29} /></span><span className="student-art-star">✦</span></div>
      </div>
      <section className="panel student-dashboard-scanner">
        <div className="panel-heading">
          <div><h2>Scan session QR</h2><p>Camera access starts only when you choose Start Camera.</p></div>
          <span className="secure-label"><ShieldCheck size={12} /> CAMERA ONLY</span>
        </div>
        <Suspense fallback={<LoadingState />}>
          <CameraScanner mode="scan" onToken={(token) => void handleAttendanceToken(token)} />
        </Suspense>
        {verification && (
          <div className={`verification-result verification-${verification.state}`} role={verification.state === 'failure' ? 'alert' : 'status'}>
            {verification.state === 'pending' ? <LoaderCircle size={16} className="loading-spin" /> : verification.state === 'success' ? <CheckCircle2 size={17} /> : <ShieldAlert size={17} />}
            <span>
              <strong>{verification.state === 'success' ? 'Verified' : verification.state === 'pending' ? 'Verifying scan' : 'Not recorded'}</strong>
              <small>{verification.message}</small>
            </span>
          </div>
        )}
      </section>
    </div>
  )
}

export function AdminDashboardPage({
  user,
  lectures,
  checkIns,
  analytics,
}: {
  user: AuthUser
  lectures: BackendLecture[]
  checkIns: TeacherCheckInRecord[]
  analytics: PunctualityAnalytics | null
}) {
  const firstName = user.name.trim().split(/\s+/)[0] || 'Admin'
  const summary = analytics?.summary ?? {
    totalLectures: lectures.length,
    completedLectures: 0,
    liveLectures: lectures.filter((l) => l.status === 'Live').length,
    scheduledLectures: 0,
    delayedLectures: lectures.filter((l) => l.status === 'Delayed').length,
    missedLectures: 0,
    checkedInCount: 0,
    onTimeCount: 0,
    lateCount: 0,
    evaluatedCount: 0,
    onTimeRate: 0,
    checkInRate: 0,
    avgDelayMinutes: 0,
  }
  const weeklyTrend = analytics?.weeklyTrend ?? weeklyAttendance
  const subjectData = analytics?.subjectBreakdown ?? []
  const followUps = checkIns.filter((item) => item.punctualityStatus === 'Late' || item.punctualityStatus === 'Missed')

  const columns: TableColumn<TeacherCheckInRecord>[] = [
    { key: 'teacher', header: 'TEACHER', render: (item) => <div className="student-cell"><span className="student-initial">{item.teacherName.slice(0, 2).toUpperCase()}</span><span><strong>{item.teacherName}</strong><small>{item.subject}</small></span></div> },
    { key: 'room', header: 'CLASSROOM', render: (item) => item.classroomName },
    { key: 'delay', header: 'DELAY', render: (item) => <strong>{item.delayMinutes} min</strong> },
    { key: 'status', header: 'STATUS', render: (item) => <span className={`attendance-badge ${item.punctualityStatus === 'On Time' ? 'attendance-present' : item.punctualityStatus === 'Missed' ? 'attendance-absent' : 'attendance-late'}`}><i />{item.punctualityStatus}</span> },
  ]

  return (
    <div className="management-page">
      <PageHeader
        eyebrow="CAMPUS MONITORING OVERVIEW"
        title={`Welcome, ${firstName}.`}
        description="Real-time teacher lecture punctuality and classroom check-in status across Oriental College of Technology."
        action={<Link className="button button-primary" to="/admin/classroom-qr"><QrCode size={15} /> Classroom QR & schedule</Link>}
      />
      <section className="stats-grid">
        <StatsCard label="Live & delayed" value={String(summary.liveLectures + summary.delayedLectures)} note={`${summary.liveLectures} live · ${summary.delayedLectures} delayed`} icon={Video} tone="violet" />
        <StatsCard label="Campus on-time rate" value={`${summary.onTimeRate}%`} note={`${summary.onTimeCount} of ${summary.evaluatedCount} evaluated`} icon={UsersRound} tone="mint" />
        <StatsCard label="Check-ins verified" value={String(summary.checkedInCount)} note={`${summary.checkInRate}% of ${summary.totalLectures} lectures`} icon={Check} tone="amber" />
        <StatsCard label="Needs review" value={String(followUps.length)} note="Late or missed lectures" icon={ArrowDownRight} tone="rose" />
      </section>
      <section className="dashboard-grid admin-chart-grid">
        <article className="panel trend-panel">
          <div className="panel-heading"><div><h2>Campus punctuality trend</h2><p>Weekly teacher on-time rate</p></div><span className="chart-summary"><ArrowUpRight size={14} /> {summary.onTimeRate}% on-time</span></div>
          <AttendanceTrendChart data={weeklyTrend} height={225} mode="bar" />
        </article>
        <article className="panel admin-department-panel">
          <div className="panel-heading"><div><h2>Subject punctuality</h2><p>On-time check-ins by subject</p></div><MoreHorizontal size={18} /></div>
          {subjectData.map((item, idx) => (
            <div className="subject-bar-row" key={item.subject}>
              <div className="subject-bar-label"><span>{item.subject}</span><strong>{item.rate}%</strong></div>
              <div className="subject-bar-track"><span className={`subject-bar-fill fill-${idx % 4}`} style={{ width: `${item.rate}%` }} /></div>
            </div>
          ))}
          {subjectData.length === 0 && <p className="dashboard-system-muted">Schedule lectures and verify check-ins to populate subject metrics.</p>}
          <p className="chart-note"><i /> Aggregated from MongoDB records</p>
        </article>
      </section>
      <section className="panel management-panel admin-students-panel">
        <div className="panel-heading management-panel-heading">
          <div><h2>Late & missed lecture watchlist</h2><p>Sessions requiring faculty punctuality follow-up</p></div>
          <Link className="text-link" to="/attendance">Open check-in log <ArrowRight size={14} /></Link>
        </div>
        <DataTable columns={columns} rows={followUps} emptyMessage="All monitored lectures are currently on time." />
      </section>
    </div>
  )
}

const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function TimetablePage({
  lectures,
  classrooms,
  onRefresh,
  onToast,
}: {
  lectures: BackendLecture[]
  classrooms: BackendClassroom[]
  onRefresh: () => void
  onToast: (message: string) => void
}) {
  const [weekOffset, setWeekOffset] = useState(0)
  const [slots, setSlots] = useState<TimetableSlot[]>([])
  const [loadingSlots, setLoadingSlots] = useState(true)
  const [showAddForm, setShowAddForm] = useState(false)
  const [subject, setSubject] = useState('')
  const [courseCode, setCourseCode] = useState('')
  const [dayOfWeek, setDayOfWeek] = useState(1)
  const [startTime, setStartTime] = useState('09:00')
  const [endTime, setEndTime] = useState('10:00')
  const [classroomId, setClassroomId] = useState('')
  const [roomName, setRoomName] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const loadSlots = useCallback(async () => {
    try {
      const result = await getTimetableSlots()
      setSlots(result.timetable)
      setError('')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to load timetable.')
    } finally {
      setLoadingSlots(false)
    }
  }, [])

  useEffect(() => {
    void loadSlots()
  }, [loadSlots])

  async function handleAddSlot(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await createTimetableSlot({
        subject: subject.trim(),
        courseCode: courseCode.trim() || undefined,
        dayOfWeek,
        startTime,
        endTime,
        ...(classroomId ? { classroomId } : { classroom: roomName.trim() }),
      })
      setSubject('')
      setCourseCode('')
      setRoomName('')
      setShowAddForm(false)
      onToast('Weekly timetable slot saved and synced for today.')
      await loadSlots()
      onRefresh()
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to save timetable slot.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleRemoveSlot(id: string) {
    try {
      await deleteTimetableSlot(id)
      onToast('Timetable slot removed.')
      await loadSlots()
    } catch (requestError) {
      onToast(requestError instanceof Error ? requestError.message : 'Could not delete timetable slot.')
    }
  }

  const weekStart = getWeekStart(weekOffset)
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart)
    date.setDate(date.getDate() + index)
    return date
  })
  const endDate = days[6]
  const formatRange = (date: Date) => date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

  return (
    <div className="management-page">
      <PageHeader
        eyebrow="YOUR WEEK, AT A GLANCE"
        title="Teacher timetable"
        description="Recurring weekly timetable slots automatically materialize into daily monitored lectures."
        action={
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="button button-primary" onClick={() => setShowAddForm((v) => !v)}>
              <Plus size={15} /> {showAddForm ? 'Close form' : 'Add timetable slot'}
            </button>
            <Link className="button button-secondary" to="/lectures"><CalendarDays size={15} /> Manage lectures</Link>
          </div>
        }
      />
      {error && <div className="camera-error" role="alert"><ShieldAlert size={16} /><span>{error}</span></div>}
      {showAddForm && (
        <section className="panel classroom-admin-form" style={{ marginBottom: 16 }}>
          <div className="panel-heading"><div><h2>Add weekly timetable slot</h2><p>Lectures matching today’s day of week are scheduled automatically for monitoring.</p></div></div>
          <form className="lecture-form" onSubmit={(event) => void handleAddSlot(event)}>
            <FormInput label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} required placeholder="e.g. Operating Systems" />
            <FormInput label="Course code" value={courseCode} onChange={(e) => setCourseCode(e.target.value)} placeholder="CS-502" />
            <label className="form-field">
              <span>Day of week</span>
              <select value={dayOfWeek} onChange={(e) => setDayOfWeek(Number(e.target.value))}>
                {dayLabels.map((label, idx) => <option key={label} value={idx}>{label}</option>)}
              </select>
            </label>
            {classrooms.length > 0 ? (
              <label className="form-field">
                <span>Classroom</span>
                <select value={classroomId} onChange={(e) => setClassroomId(e.target.value)}>
                  <option value="">Enter new room…</option>
                  {classrooms.map((room) => <option key={room.id} value={room.id}>{room.name} ({room.code})</option>)}
                </select>
              </label>
            ) : null}
            {(!classrooms.length || !classroomId) && (
              <FormInput label="Classroom name" value={roomName} onChange={(e) => setRoomName(e.target.value)} required={!classroomId} placeholder="Room 204" />
            )}
            <FormInput label="Start time" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} required />
            <FormInput label="End time" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} required />
            <div className="modal-actions" style={{ gridColumn: '1 / -1' }}>
              <Button type="button" onClick={() => setShowAddForm(false)}>Cancel</Button>
              <Button type="submit" variant="primary" disabled={submitting}>{submitting ? 'Saving…' : 'Save weekly slot'}</Button>
            </div>
          </form>
        </section>
      )}
      <section className="panel timetable-panel">
        <div className="timetable-toolbar">
          <div className="week-controls"><button className="icon-button" aria-label="Previous week" onClick={() => setWeekOffset((offset) => offset - 1)}><ChevronLeft size={18} /></button><strong>{formatRange(weekStart)} – {formatRange(endDate)}, {endDate.getFullYear()}</strong><button className="icon-button" aria-label="Next week" onClick={() => setWeekOffset((offset) => offset + 1)}><ChevronRight size={18} /></button><button className="today-button" onClick={() => setWeekOffset(0)}>Today</button></div>
          <div className="timetable-legend"><span><i className="legend-dot violet-dot" /> Scheduled / Timetable</span><span><i className="legend-dot pale-dot" /> No class</span></div>
        </div>
        <div className="timetable-grid">
          <div className="time-column"><div className="timetable-day-heading">TIME</div>{['09 AM', '10 AM', '11 AM', '12 PM', '01 PM', '02 PM', '03 PM'].map((time) => <div className="time-slot" key={time}>{time}</div>)}</div>
          {days.map((day) => {
            const isoDay = asIsoDate(day)
            const weekday = day.getDay()
            const dayLectures = lectures.filter((lecture) => asIsoDate(new Date(lecture.scheduledStartTime)) === isoDay)
            const materializedTimetableIds = new Set(dayLectures.map((l) => l.timetableId).filter(Boolean))
            const dayRecurring = slots.filter((slot) => slot.dayOfWeek === weekday && !materializedTimetableIds.has(slot.id))

            return <div className={`timetable-day ${asIsoDate(new Date()) === isoDay ? 'timetable-today' : ''}`} key={isoDay}>
              <div className="timetable-day-heading"><span>{day.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase()}</span><strong>{day.getDate()}</strong></div>
              <div className="timetable-day-body">
                {['09 AM', '10 AM', '11 AM', '12 PM', '01 PM', '02 PM', '03 PM'].map((time) => <div className="time-grid-line" key={time} />)}
                {dayLectures.map((lecture, index) => (
                  <Link className={`timetable-event event-${index % 3}`} to="/live-lecture" key={lecture.id} title={`${lecture.subject} · ${lecture.classroomName}`}>
                    <strong>{lecture.subject}</strong>
                    <span>{formatIsoTime(lecture.scheduledStartTime)}{lecture.scheduledEndTime ? `–${formatIsoTime(lecture.scheduledEndTime)}` : ''}</span>
                    <small>{lecture.classroomName} · {lecture.status}</small>
                  </Link>
                ))}
                {dayRecurring.map((slot, index) => (
                  <Link className={`timetable-event event-${(dayLectures.length + index) % 3}`} to="/live-lecture" key={slot.id} title={`${slot.subject} · ${slot.classroomName}`}>
                    <strong>{slot.subject}</strong>
                    <span>{formatHhMm(slot.startTime)}–{formatHhMm(slot.endTime)}</span>
                    <small>{slot.classroomName} · Weekly</small>
                  </Link>
                ))}
                {dayLectures.length === 0 && dayRecurring.length === 0 && <span className="no-classes-label">No classes</span>}
              </div>
            </div>
          })}
        </div>
        <div className="timetable-footnote"><span><i /> MongoDB timetable</span> {loadingSlots ? 'Loading weekly slots…' : `${slots.length} active recurring weekly slot${slots.length === 1 ? '' : 's'} configured.`}</div>
      </section>

      {slots.length > 0 && (
        <section className="panel management-panel" style={{ marginTop: 14 }}>
          <div className="panel-heading"><div><h2>Recurring weekly slots</h2><p>Manage your persistent timetable entries</p></div></div>
          <div className="table-scroll">
            <table className="data-table">
              <thead><tr><th>DAY</th><th>SUBJECT</th><th>TIME</th><th>CLASSROOM</th><th /></tr></thead>
              <tbody>
                {slots.map((slot) => (
                  <tr key={slot.id}>
                    <td><strong>{dayLabels[slot.dayOfWeek]}</strong></td>
                    <td><strong>{slot.subject}</strong>{slot.courseCode ? <small style={{ display: 'block' }}>{slot.courseCode}</small> : null}</td>
                    <td>{formatHhMm(slot.startTime)} – {formatHhMm(slot.endTime)}</td>
                    <td>{slot.classroomName}</td>
                    <td>
                      <button className="icon-button" aria-label={`Remove ${slot.subject}`} onClick={() => void handleRemoveSlot(slot.id)}><Trash2 size={15} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}

export function LiveLecturePage({
  lectures,
  checkIns,
  onRefresh,
  onToast,
}: {
  lectures: BackendLecture[]
  checkIns: TeacherCheckInRecord[]
  onRefresh: () => void
  onToast: (message: string) => void
}) {
  const activeLecture = lectures.find((lecture) => lecture.status === 'Live')
    ?? lectures.find((lecture) => lecture.status === 'Delayed')
    ?? lectures.find((lecture) => lecture.status === 'Scheduled')
    ?? lectures[0]
  const [busy, setBusy] = useState(false)
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [cameraPreviewOpen, setCameraPreviewOpen] = useState(false)

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  async function handleStart() {
    if (!activeLecture) return
    setBusy(true)
    try {
      await startBackendLecture(activeLecture.id)
      onToast('Lecture started and marked Live.')
      onRefresh()
    } catch (error) {
      onToast(error instanceof Error ? error.message : 'Could not start lecture.')
    } finally {
      setBusy(false)
    }
  }

  async function handleEnd() {
    if (!activeLecture) return
    setBusy(true)
    try {
      await endBackendLecture(activeLecture.id)
      onToast('Lecture marked Completed.')
      onRefresh()
    } catch (error) {
      onToast(error instanceof Error ? error.message : 'Could not end lecture.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="management-page">
      <PageHeader
        eyebrow="CLASSROOM CONTROL"
        title="Live lecture"
        description="Start, monitor, and complete your scheduled classroom lecture in real time."
        action={
          <span className={`session-status ${activeLecture?.status === 'Completed' ? 'session-ended' : 'session-live'}`}>
            <i />{activeLecture ? activeLecture.status.toUpperCase() : 'NO ACTIVE LECTURE'}
          </span>
        }
      />
      <div className="live-layout">
        <div className="live-main-column">
          {activeLecture ? (
            <article className="live-session-card">
              <div className="live-session-top">
                <div>
                  <span className="eyebrow">SESSION · {activeLecture.courseCode || activeLecture.classroomCode || 'LECTURE'}</span>
                  <h2>{activeLecture.subject}</h2>
                  <p>{activeLecture.classroomName} <span>·</span> {formatIsoTime(activeLecture.scheduledStartTime)}{activeLecture.scheduledEndTime ? ` – ${formatIsoTime(activeLecture.scheduledEndTime)}` : ''}</p>
                </div>
                <span className="live-time-pill"><span /> {activeLecture.status.toUpperCase()}</span>
              </div>
              <div className="live-session-visual">
                <div className="live-orbit live-orbit-a" /><div className="live-orbit live-orbit-b" /><div className="live-orbit live-orbit-c" />
                <div className="live-classroom-icon"><Video size={28} /></div>
                <div className="live-visual-copy">
                  <span>{activeLecture.arrivalVerified ? 'TEACHER ARRIVAL VERIFIED' : 'AWAITING VERIFICATION / START'}</span>
                  <strong>{activeLecture.status === 'Live' ? 'Lecture is live' : activeLecture.status === 'Completed' ? 'Lecture completed' : activeLecture.status === 'Delayed' ? 'Delayed · scan classroom QR' : 'Ready to start'}</strong>
                  <small>{activeLecture.actualArrivalTime ? `Checked in at ${formatIsoTime(activeLecture.actualArrivalTime)}` : 'Scan the classroom QR code to verify arrival'}</small>
                </div>
                <div className="connection-pills"><span><Wifi size={13} /> Backend synced</span><span><Mic size={13} /> Monitoring active</span></div>
              </div>
              <div className="live-stats">
                <div><span>TIME ELAPSED</span><strong>{activeLecture.status === 'Live' ? formatElapsed(activeLecture.actualStartTime, nowMs) : '00:00:00'}</strong></div>
                <div><span>CHECK-IN STATUS</span><strong>{activeLecture.arrivalVerified ? 'Verified' : 'Pending'}</strong></div>
                <div><span>DELAY</span><strong>{activeLecture.delayMinutes} min</strong></div>
              </div>
              <div className="live-controls">
                <div className="live-control-primary">
                  <Link className="button button-secondary" to="/teacher/attendance-qr"><QrCode size={16} /> Classroom QR</Link>
                  <Link className="button button-primary" to="/attendance/qr"><Camera size={16} /> Scan QR &amp; Check in</Link>
                </div>
                <div>
                  {activeLecture.status !== 'Live' && activeLecture.status !== 'Completed' && (
                    <Button variant="secondary" disabled={busy} onClick={() => void handleStart()}><Play size={15} /> Start lecture</Button>
                  )}
                  <Button variant={activeLecture.status === 'Completed' ? 'secondary' : 'dark'} disabled={busy || activeLecture.status !== 'Live'} onClick={() => void handleEnd()}>
                    <Check size={15} />{activeLecture.status === 'Completed' ? 'Ended' : 'End lecture'}
                  </Button>
                </div>
              </div>
              <div className="live-demo-warning"><ShieldCheck size={16} /> Session start, arrival verification, and completion timestamps are persisted by the Tech Mate backend.</div>
            </article>
          ) : (
            <article className="live-session-card">
              <div className="late-alert-empty-state">
                <CalendarDays size={26} />
                <strong>No scheduled lectures available</strong>
                <small>Schedule a lecture from the Dashboard or Timetable to manage a live session here.</small>
              </div>
            </article>
          )}
          <article className="panel teacher-camera-panel">
            <div className="panel-heading"><div><h2>Optional camera preview</h2><p>Test your local camera feed. Video never leaves this device.</p></div><span className="preview-chip">TEACHER TOOL</span></div>
            {!cameraPreviewOpen ? <Button variant="secondary" onClick={() => setCameraPreviewOpen(true)}><Camera size={15} /> Open camera preview</Button> : <Suspense fallback={<LoadingState />}><CameraScanner mode="preview" /></Suspense>}
          </article>
        </div>
        <aside className="live-side-column">
          <article className="panel live-attendance-panel">
            <div className="panel-heading"><div><h2>Recent check-ins</h2><p>Verified teacher arrivals</p></div><Link className="text-link" to="/attendance">View all <ArrowRight size={13} /></Link></div>
            {checkIns.slice(0, 4).map((record) => (
              <div className="live-attendee" key={record.id}>
                <span className={`student-initial student-${record.punctualityStatus === 'On Time' ? 'present' : record.punctualityStatus === 'Missed' ? 'absent' : 'late'}`}>{record.subject.slice(0, 2).toUpperCase()}</span>
                <span><strong>{record.subject}</strong><small>{record.classroomName} · {record.punctualityStatus}</small></span>
                <span className="live-attendee-time">{record.actualCheckInTime ? formatIsoTime(record.actualCheckInTime) : 'Pending'}</span>
              </div>
            ))}
            {checkIns.length === 0 && <p className="dashboard-system-muted">No lecture check-ins recorded yet.</p>}
          </article>
          <article className="live-tips-card"><span className="feature-icon feature-violet"><Lightbulb size={17} /></span><h3>Punctuality tip</h3><p>Scan the classroom QR within 10 minutes of your scheduled start time to stay marked On Time and prevent a late beep alert.</p><span className="preview-chip">MONITORING RULE</span></article>
        </aside>
      </div>
    </div>
  )
}

function defaultScheduleInput() {
  const date = new Date(Date.now() + 30 * 60_000)
  date.setSeconds(0, 0)
  const two = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}T${two(date.getHours())}:${two(date.getMinutes())}`
}

export function ClassroomQrPage() {
  const { lectureId: routeLectureId } = useParams()
  const [lectures, setLectures] = useState<BackendLecture[]>([])
  const [classrooms, setClassrooms] = useState<BackendClassroom[]>([])
  const [teachers, setTeachers] = useState<BackendTeacher[]>([])
  const [selectedLectureId, setSelectedLectureId] = useState(routeLectureId ?? '')
  const [issuedQr, setIssuedQr] = useState<IssuedClassroomQr | null>(null)
  const [staticClassroomQr, setStaticClassroomQr] = useState<IssuedStaticClassroomQr | null>(null)
  const [remainingSeconds, setRemainingSeconds] = useState(0)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [issuing, setIssuing] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [classroomName, setClassroomName] = useState('')
  const [classroomCode, setClassroomCode] = useState('')
  const [subject, setSubject] = useState('')
  const [teacherId, setTeacherId] = useState('')
  const [classroomId, setClassroomId] = useState('')
  const [scheduledStartTime, setScheduledStartTime] = useState(defaultScheduleInput)
  const issuingRef = useRef(false)

  useEffect(() => {
    let cancelled = false
    void Promise.all([
      getBackendLectures(),
      getBackendClassrooms(),
      getBackendTeachers(),
    ]).then(([lectureResult, classroomResult, teacherResult]) => {
      if (cancelled) return
      setLectures(lectureResult.lectures)
      setClassrooms(classroomResult.classrooms)
      setTeachers(teacherResult.teachers)
      setClassroomId((current) => current || classroomResult.classrooms[0]?.id || '')
      setTeacherId((current) => current || teacherResult.teachers[0]?.id || '')
    }).catch((requestError: unknown) => {
      if (!cancelled) setError(requestError instanceof Error ? requestError.message : 'Could not load classroom data.')
    }).finally(() => {
      if (!cancelled) setLoading(false)
    })
    return () => { cancelled = true }
  }, [])

  const activeLectureId = selectedLectureId || routeLectureId || lectures[0]?.id || ''

  const issueQr = useCallback(async () => {
    if (!activeLectureId || issuingRef.current) return
    issuingRef.current = true
    setIssuing(true)
    setError('')
    try {
      const result = await createArrivalQr(activeLectureId)
      setIssuedQr(result)
      setStaticClassroomQr(null)
    } catch (requestError) {
      setIssuedQr(null)
      setError(requestError instanceof Error ? requestError.message : 'Could not generate the lecture arrival QR code.')
    } finally {
      issuingRef.current = false
      setIssuing(false)
    }
  }, [activeLectureId])

  async function issueRoomQr(targetRoomId: string) {
    if (!targetRoomId) return
    setIssuing(true)
    setError('')
    try {
      const result = await createStaticClassroomQr(targetRoomId)
      setStaticClassroomQr(result)
      setIssuedQr(null)
      setNotice(`Classroom QR generated for ${result.classroom.name}.`)
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not generate the classroom QR code.')
    } finally {
      setIssuing(false)
    }
  }

  useEffect(() => {
    if (!issuedQr) return
    const expiresAt = new Date(issuedQr.expiresAt).getTime()
    const timer = window.setInterval(() => {
      const seconds = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000))
      setRemainingSeconds(seconds)
      if (seconds <= 10 && !issuingRef.current) void issueQr()
    }, 1000)
    return () => window.clearInterval(timer)
  }, [issueQr, issuedQr])

  async function handleCreateClassroom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setNotice('')
    setSubmitting(true)
    try {
      const result = await createBackendClassroom({ name: classroomName, code: classroomCode })
      setClassroomName('')
      setClassroomCode('')
      setClassrooms((current) => [...current, result.classroom])
      setClassroomId(result.classroom.id)
      setNotice('Classroom added.')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not create the classroom.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleCreateLecture(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setNotice('')
    setSubmitting(true)
    try {
      const result = await createBackendLecture({
        subject,
        teacherId,
        classroomId,
        scheduledStartTime: new Date(scheduledStartTime).toISOString(),
      })
      setLectures((current) => [result.lecture, ...current])
      setSelectedLectureId(result.lecture.id)
      setIssuedQr(null)
      setSubject('')
      setNotice('Lecture scheduled.')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not schedule the lecture.')
    } finally {
      setSubmitting(false)
    }
  }

  const selectedLecture = lectures.find((lecture) => lecture.id === activeLectureId)

  return (
    <div className="management-page">
      <PageHeader eyebrow="CLASSROOM ARRIVAL" title="Classroom QR display" description="Display either a one-use lecture arrival QR or a classroom-specific QR code for teacher check-ins." />
      <div className="ai-disclaimer"><ShieldCheck size={16} /><span>QR tokens are verified by the backend against teacher identity, assigned classroom, and scheduled lecture time.</span></div>
      {error && <div className="camera-error" role="alert"><ShieldAlert size={16} /><span>{error}</span></div>}
      {notice && <div className="preview-banner compact-banner" role="status"><span className="preview-banner-icon"><CheckCircle2 size={15} /></span><span>{notice}</span></div>}
      <section className="panel classroom-qr-panel">
        <div className="panel-heading"><div><h2>Arrival check-in QR</h2><p>Choose a scheduled lecture or generate a room-bound classroom QR code.</p></div><span className="secure-label"><ShieldCheck size={13} /> BACKEND VERIFIED</span></div>
        {loading ? <LoadingState label="Loading scheduled lectures…" /> : (
          <div className="classroom-qr-content">
            <div className="classroom-qr-controls">
              <label className="form-field"><span>Scheduled lecture</span><select value={activeLectureId} onChange={(event) => { setSelectedLectureId(event.target.value); setIssuedQr(null) }}><option value="">Select a lecture</option>{lectures.map((lecture) => <option value={lecture.id} key={lecture.id}>{lecture.subject} · {lecture.classroomName} · {new Date(lecture.scheduledStartTime).toLocaleString()}</option>)}</select></label>
              {selectedLecture && <div className="classroom-qr-summary"><strong>{selectedLecture.subject}</strong><span>{selectedLecture.classroomName} · {new Date(selectedLecture.scheduledStartTime).toLocaleString()}</span><StatusBadge status={selectedLecture.status} /></div>}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <Button variant="primary" disabled={!activeLectureId || issuing} onClick={() => void issueQr()}><RefreshCw size={15} />{issuing ? 'Generating…' : issuedQr ? 'Refresh lecture QR' : 'Generate lecture arrival QR'}</Button>
                <Button variant="secondary" disabled={!classroomId || issuing} onClick={() => void issueRoomQr(classroomId)}><QrCode size={15} /> Generate classroom QR</Button>
              </div>
              <p className="camera-privacy-note"><ShieldAlert size={14} /> Lecture arrival tokens expire every 90s and are one-use; classroom QR codes last 12h until rotated.</p>
            </div>
            <div className="classroom-qr-display">
              {issuedQr ? (
                <><div className="classroom-qr-image"><QRCodeSVG value={issuedQr.qrPayload} size={220} level="M" includeMargin /></div><strong>{issuedQr.lecture.subject}</strong><span>Expires in {remainingSeconds}s · refreshes automatically</span></>
              ) : staticClassroomQr ? (
                <><div className="classroom-qr-image"><QRCodeSVG value={staticClassroomQr.qrPayload} size={220} level="M" includeMargin /></div><strong>{staticClassroomQr.classroom.name} ({staticClassroomQr.classroom.code})</strong><span>Valid until {new Date(staticClassroomQr.expiresAt).toLocaleTimeString()}</span></>
              ) : (
                <div className="classroom-qr-empty"><QrCode size={34} /><strong>QR code not generated</strong><small>Choose a lecture or classroom to generate a check-in code.</small></div>
              )}
            </div>
          </div>
        )}
      </section>
      <div className="classroom-admin-forms">
        <section className="panel classroom-admin-form">
          <div className="panel-heading"><div><h2>Schedule a lecture</h2><p>Assign a teacher, room, and server-recognized start time.</p></div></div>
          <form className="auth-form" onSubmit={(event) => void handleCreateLecture(event)}>
            <FormInput label="Lecture subject" value={subject} onChange={(event) => setSubject(event.target.value)} required minLength={2} maxLength={180} />
            <label className="form-field"><span>Assigned teacher</span><select value={teacherId} onChange={(event) => setTeacherId(event.target.value)} required><option value="">Select a teacher</option>{teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name} · {teacher.email}</option>)}</select></label>
            <label className="form-field"><span>Classroom</span><select value={classroomId} onChange={(event) => setClassroomId(event.target.value)} required><option value="">Select a classroom</option>{classrooms.map((classroom) => <option key={classroom.id} value={classroom.id}>{classroom.name} · {classroom.code}</option>)}</select></label>
            <FormInput label="Scheduled start" type="datetime-local" value={scheduledStartTime} onChange={(event) => setScheduledStartTime(event.target.value)} required />
            <Button type="submit" variant="primary" disabled={submitting || !teachers.length || !classrooms.length}><CalendarDays size={15} /> Schedule lecture</Button>
          </form>
        </section>
        <section className="panel classroom-admin-form">
          <div className="panel-heading"><div><h2>Add a classroom</h2><p>Classroom codes bind check-in QR tokens to a physical room.</p></div><Building2 size={18} /></div>
          <form className="auth-form" onSubmit={(event) => void handleCreateClassroom(event)}>
            <FormInput label="Classroom name" value={classroomName} onChange={(event) => setClassroomName(event.target.value)} required minLength={2} maxLength={120} />
            <FormInput label="Room code" value={classroomCode} onChange={(event) => setClassroomCode(event.target.value)} required minLength={2} maxLength={32} />
            <Button type="submit" variant="secondary" disabled={submitting}><Building2 size={15} /> Add classroom</Button>
          </form>
        </section>
      </div>
    </div>
  )
}

export function TeacherAttendanceQrPage({ classrooms }: { classrooms: BackendClassroom[] }) {
  const [selectedClassroomId, setSelectedClassroomId] = useState(classrooms[0]?.id ?? '')
  const [issuedQr, setIssuedQr] = useState<IssuedStaticClassroomQr | null>(null)
  const [issuing, setIssuing] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!selectedClassroomId && classrooms.length > 0) {
      setSelectedClassroomId(classrooms[0].id)
    }
  }, [classrooms, selectedClassroomId])

  const selectedClassroom = classrooms.find((room) => room.id === selectedClassroomId)

  async function issueClassroomQr() {
    if (!selectedClassroomId) return
    setIssuing(true)
    setError('')
    try {
      const result = await createStaticClassroomQr(selectedClassroomId)
      setIssuedQr(result)
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not generate the classroom QR code.')
    } finally {
      setIssuing(false)
    }
  }

  return (
    <div className="management-page">
      <PageHeader
        eyebrow="CLASSROOM QR CODES"
        title="Classroom QR display"
        description="Generate a classroom-specific QR code for physical room check-in and lecture monitoring."
        action={<Link className="text-link" to="/attendance/qr"><ScanLine size={14} /> Open QR check-in scanner</Link>}
      />
      <div className="ai-disclaimer"><ShieldCheck size={16} /><span>Each classroom QR is bound to a specific room and validated by the Tech Mate backend against your assigned teacher identity and scheduled lecture time.</span></div>
      {error && <div className="camera-error" role="alert"><ShieldAlert size={16} /><span>{error}</span></div>}
      <section className="panel classroom-qr-panel">
        <div className="panel-heading"><div><h2>Room-specific check-in code</h2><p>Select a classroom to generate or rotate its check-in QR code.</p></div><span className="secure-label"><ShieldCheck size={13} /> BACKEND VERIFIED</span></div>
        {classrooms.length === 0 ? (
          <div className="late-alert-empty-state"><Building2 size={25} /><strong>No classrooms yet</strong><small>Schedule a lecture with a room name first, and its classroom will appear here for QR generation.</small></div>
        ) : (
          <div className="classroom-qr-content">
            <div className="classroom-qr-controls">
              <label className="form-field">
                <span>Classroom</span>
                <select value={selectedClassroomId} onChange={(event) => { setSelectedClassroomId(event.target.value); setIssuedQr(null) }}>
                  {classrooms.map((room) => <option value={room.id} key={room.id}>{room.name} ({room.code})</option>)}
                </select>
              </label>
              {selectedClassroom && (
                <div className="classroom-qr-summary">
                  <strong>{selectedClassroom.name}</strong>
                  <span>Room code: {selectedClassroom.code}</span>
                </div>
              )}
              <Button variant="primary" disabled={!selectedClassroomId || issuing} onClick={() => void issueClassroomQr()}>
                <QrCode size={15} />{issuing ? 'Generating…' : issuedQr ? 'Rotate classroom QR' : 'Generate classroom QR'}
              </Button>
              <p className="camera-privacy-note"><ShieldAlert size={14} /> Rotating a classroom QR immediately invalidates previous codes for that room.</p>
            </div>
            <div className="classroom-qr-display">
              {issuedQr ? (
                <>
                  <div className="classroom-qr-image"><QRCodeSVG value={issuedQr.qrPayload} size={220} level="M" includeMargin /></div>
                  <strong>{issuedQr.classroom.name} ({issuedQr.classroom.code})</strong>
                  <span>Valid until {new Date(issuedQr.expiresAt).toLocaleString()}</span>
                </>
              ) : (
                <div className="classroom-qr-empty"><QrCode size={34} /><strong>QR code not generated</strong><small>Select a classroom and click Generate classroom QR.</small></div>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  )
}

export function QrAttendancePage({ lectures, onRefresh }: { lectures: BackendLecture[]; onRefresh: () => void }) {
  const [verification, setVerification] = useState<{ state: 'idle' | 'pending' | 'success' | 'failure'; message: string }>({ state: 'idle', message: '' })
  const [selectedLectureId, setSelectedLectureId] = useState('')
  const { role, alerts, serviceError, checkInWithQr } = useLateAlert()
  const isTeacher = role === 'teacher'
  const eligibleLectures = lectures.filter((lecture) => !lecture.arrivalVerified && ['Delayed', 'Scheduled', 'Live'].includes(lecture.status))
  const targetLectureId = selectedLectureId || alerts[0]?.lectureId || ''

  async function handleToken(token: string) {
    if (isTeacher) {
      setVerification({ state: 'pending', message: 'Verifying teacher identity, assigned classroom, scheduled lecture, and QR token…' })
      try {
        const result = await checkInWithQr(token, targetLectureId || undefined)
        setVerification({ state: 'success', message: result.message })
        onRefresh()
      } catch (error) {
        setVerification({
          state: 'failure',
          message: error instanceof Error ? error.message : 'Verification failed. Any active late-alert beep continues until verified.',
        })
      }
      return
    }

    setVerification({ state: 'pending', message: 'Checking the QR token with the backend…' })
    try {
      const result = await verifyAttendanceToken(token)
      setVerification({ state: result.success ? 'success' : 'failure', message: result.message })
    } catch (error) {
      setVerification({
        state: 'failure',
        message: error instanceof Error ? error.message : 'Verification failed. The scan was not recorded.',
      })
    }
  }

  return (
    <div className="management-page qr-attendance-page">
      <PageHeader
        eyebrow={isTeacher ? 'TEACHER LECTURE CHECK-IN' : 'SESSION CHECK-IN'}
        title={isTeacher ? 'Scan classroom QR to check in' : 'Check in to session'}
        description={isTeacher ? 'Verify your classroom arrival on time or clear an active late-lecture beep alert.' : 'Scan the active session QR code.'}
        action={isTeacher
          ? <Link className="text-link" to="/teacher/attendance-qr"><QrCode size={14} /> Classroom QR codes</Link>
          : <Link className="text-link" to="/timetable"><ArrowLeft size={14} /> Back to timetable</Link>}
      />
      {isTeacher && serviceError && <div className="camera-error" role="status"><ShieldAlert size={16} /><span>{serviceError}</span></div>}
      <div className="qr-attendance-layout">
        <section className="panel scan-panel">
          <div className="scan-panel-heading">
            <span className="scan-panel-icon"><ScanLine size={20} /></span>
            <span>
              <strong>{alerts.length ? 'Late-arrival QR scanner (alert active)' : 'Classroom QR scanner'}</strong>
              <small>{alerts.length ? 'Only a valid QR for your assigned classroom and lecture can stop the alert beep.' : 'Position your classroom QR code inside the camera frame.'}</small>
            </span>
            <span className="secure-label"><ShieldCheck size={13} /> BACKEND VERIFIED</span>
          </div>
          {isTeacher && eligibleLectures.length > 0 && (
            <label className="form-field alert-lecture-select">
              <span>Lecture to verify (optional — auto-matches room if blank)</span>
              <select value={targetLectureId} onChange={(event) => { setSelectedLectureId(event.target.value); setVerification({ state: 'idle', message: '' }) }}>
                <option value="">Auto-match scheduled lecture in scanned classroom</option>
                {eligibleLectures.map((lecture) => (
                  <option value={lecture.id} key={lecture.id}>
                    {lecture.subject} · {lecture.classroomName} · {formatIsoTime(lecture.scheduledStartTime)} ({lecture.status})
                  </option>
                ))}
              </select>
            </label>
          )}
          <Suspense fallback={<LoadingState />}><CameraScanner mode="scan" onToken={(token) => void handleToken(token)} /></Suspense>
          {verification.state !== 'idle' && (
            <div className={`verification-result verification-${verification.state}`} role={verification.state === 'failure' ? 'alert' : 'status'}>
              {verification.state === 'pending' ? <LoaderCircle size={16} className="loading-spin" /> : verification.state === 'success' ? <CheckCircle2 size={17} /> : <ShieldAlert size={17} />}
              <span>
                <strong>{verification.state === 'success' ? 'Check-in Verified Successfully' : verification.state === 'pending' ? 'Verifying scan' : alerts.length ? 'Check-in rejected · beep continues' : 'Check-in rejected'}</strong>
                <small>{verification.message}</small>
              </span>
            </div>
          )}
        </section>
        <aside className="qr-instructions">
          <article className="panel instruction-panel">
            <span className="eyebrow">HOW CHECK-IN WORKS</span>
            <h2>Three verified steps</h2>
            <div className="instruction-step"><span>01</span><div><strong>Be in your assigned room</strong><small>The QR must match the classroom assigned to your scheduled lecture.</small></div></div>
            <div className="instruction-step"><span>02</span><div><strong>Scan the classroom QR</strong><small>Camera-decoded tokens are sent to the Tech Mate backend for validation.</small></div></div>
            <div className="instruction-step"><span>03</span><div><strong>Backend records check-in</strong><small>Duplicate check-ins and invalid or expired QRs are rejected; late beeps stop only on success.</small></div></div>
          </article>
          <article className="qr-expiry-card">
            <Clock3 size={17} />
            <span>
              <strong>Mobile audio notice</strong>
              <small>Mobile browsers require an explicit tap to arm audio and may pause background sound when minimized. Keep Tech Mate open during active alerts.</small>
            </span>
          </article>
        </aside>
      </div>
    </div>
  )
}

export function LectureHistoryPage({ lectures, search = '' }: { lectures: BackendLecture[]; search?: string }) {
  const history = useMemo(
    () => lectures.filter((lecture) => ['Completed', 'Expired'].includes(lecture.status) || lecture.arrivalVerified),
    [lectures],
  )
  const filtered = history.filter((lecture) => `${lecture.subject} ${lecture.courseCode} ${lecture.classroomName}`.toLowerCase().includes(search.toLowerCase()))
  const columns: TableColumn<BackendLecture>[] = [
    { key: 'date', header: 'DATE', render: (lecture) => formatLongIsoDate(lecture.scheduledStartTime) },
    { key: 'lecture', header: 'LECTURE', render: (lecture) => <div className="subject-cell"><span className="subject-icon"><FileClock size={16} /></span><span><strong>{lecture.subject}</strong><small>{lecture.courseCode || 'Lecture'}</small></span></div> },
    { key: 'time', header: 'SCHEDULED', render: (lecture) => `${formatIsoTime(lecture.scheduledStartTime)}${lecture.scheduledEndTime ? ` – ${formatIsoTime(lecture.scheduledEndTime)}` : ''}` },
    { key: 'room', header: 'ROOM', render: (lecture) => lecture.classroomName },
    { key: 'arrival', header: 'CHECK-IN', render: (lecture) => lecture.actualArrivalTime ? `${formatIsoTime(lecture.actualArrivalTime)} (${lecture.delayMinutes}m delay)` : 'Not recorded' },
    { key: 'status', header: 'STATUS', render: (lecture) => <StatusBadge status={lecture.status} /> },
  ]
  const totalHours = Math.round(
    history.reduce((sum, l) => {
      if (l.actualStartTime && l.actualEndTime) {
        return sum + Math.max(0, (new Date(l.actualEndTime).getTime() - new Date(l.actualStartTime).getTime()) / 3_600_000)
      }
      return sum + 1
    }, 0) * 10,
  ) / 10
  const onTimeCount = history.filter((l) => l.arrivalVerified && l.delayMinutes <= 10).length
  const onTimeRate = history.length ? Math.round((onTimeCount / history.length) * 100) : 0

  return (
    <div className="management-page">
      <PageHeader eyebrow="SESSION ARCHIVE" title="Lecture history" description="Review completed sessions, actual check-in times, and delay logs." action={<Button variant="secondary" onClick={() => window.print()}><Download size={15} /> Print history</Button>} />
      <section className="stats-grid three-stats">
        <StatsCard label="Recorded sessions" value={String(history.length).padStart(2, '0')} note="Completed, verified, or expired" icon={Check} tone="mint" />
        <StatsCard label="On-time rate" value={`${onTimeRate}%`} note={`${onTimeCount} verified within grace period`} icon={UsersRound} tone="violet" />
        <StatsCard label="Monitored hours" value={String(totalHours)} note="Across recorded sessions" icon={Clock3} tone="amber" />
      </section>
      <section className="panel management-panel">
        <div className="panel-heading management-panel-heading"><div><h2>Past & verified sessions</h2><p>{filtered.length} sessions in MongoDB</p></div><span className="history-range"><CalendarDays size={14} /> Current term</span></div>
        <DataTable columns={columns} rows={filtered} emptyMessage="No completed or verified lectures recorded yet." />
      </section>
    </div>
  )
}

export function AiInsightsPage({ analytics }: { analytics: PunctualityAnalytics | null }) {
  const [filter, setFilter] = useState('All insights')
  const insights = analytics?.insights ?? []
  const filteredInsights = insights.filter((insight) => filter === 'All insights' || insight.type === filter)
  const pulseScore = analytics?.summary.evaluatedCount ? analytics.summary.onTimeRate : 0

  return (
    <div className="management-page">
      <PageHeader eyebrow="PUNCTUALITY SIGNALS" title="Monitoring insights" description="Data-driven signals computed from your verified lecture check-ins." action={<span className="ai-preview-pill"><Sparkles size={14} /> LIVE SIGNALS</span>} />
      <div className="ai-disclaimer"><ShieldCheck size={16} /><span><strong>Grounded in backend records.</strong> Insights below are computed directly from your scheduled lectures and check-in timestamps.</span></div>
      <section className="ai-insight-hero">
        <div>
          <span className="eyebrow">PUNCTUALITY PULSE</span>
          <h2>{pulseScore >= 85 ? 'Strong on-time classroom rhythm.' : analytics?.summary.totalLectures ? 'Review your recent check-in timings.' : 'Ready to monitor your schedule.'}</h2>
          <p>{analytics?.summary.evaluatedCount ? `${analytics.summary.onTimeCount} of ${analytics.summary.evaluatedCount} evaluated lectures started on time.` : 'Schedule lectures and check in with classroom QRs to build punctuality insights.'}</p>
        </div>
        <div className="ai-pulse-score"><Sparkles size={18} /><strong>{pulseScore}%</strong><small>on-time</small></div>
      </section>
      <div className="insight-filter-row">
        <div><h2>Active signals</h2><p>{filteredInsights.length} signal{filteredInsights.length === 1 ? '' : 's'}</p></div>
        <label className="filter-select"><select aria-label="Filter insights" value={filter} onChange={(event) => setFilter(event.target.value)}><option>All insights</option><option>Punctuality signal</option><option>Delay alert</option><option>Schedule note</option></select><ChevronDown size={14} /></label>
      </div>
      <div className="ai-insight-list">
        {filteredInsights.map((insight) => (
          <article className="panel ai-insight-card" key={insight.id}>
            <span className={`ai-insight-icon insight-${insight.tone}`}><Sparkles size={18} /></span>
            <div className="ai-insight-content">
              <div className="ai-insight-meta"><span>{insight.type}</span><span className={`confidence-tag confidence-${insight.tone}`}>{insight.confidence}</span></div>
              <h3>{insight.title}</h3>
              <p>{insight.description}</p>
              <Link className="insight-review-link" to="/analytics">Open analytics <ArrowRight size={14} /></Link>
            </div>
          </article>
        ))}
      </div>
      <div className="ai-footnote"><Lightbulb size={15} /> Monitoring metrics support transparent faculty punctuality and scheduling decisions.</div>
    </div>
  )
}

type ChatMessage = { id: string; role: 'assistant' | 'user'; text: string }

export function AiAssistantPage({
  user,
  lectures,
  analytics,
}: {
  user: AuthUser
  lectures: BackendLecture[]
  analytics: PunctualityAnalytics | null
}) {
  const firstName = user.name.trim().split(/\s+/)[0] || 'Faculty'
  const [prompt, setPrompt] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 'welcome', role: 'assistant', text: `Hi ${firstName}! Ask me about your scheduled lectures, on-time punctuality rate, or active delays from Tech Mate.` },
  ])
  const suggestions = ['Summarize my punctuality', 'What is my next lecture?', 'Any late or missed sessions?']

  function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const question = prompt.trim()
    if (!question) return
    const q = question.toLowerCase()
    const summary = analytics?.summary
    const next = lectures.find((l) => ['Live', 'Delayed', 'Scheduled'].includes(l.status))
    let answer = ''
    if (q.includes('punctuality') || q.includes('rate') || q.includes('summary')) {
      answer = summary && summary.totalLectures > 0
        ? `You have ${summary.totalLectures} scheduled lectures, ${summary.checkedInCount} verified check-ins (${summary.checkInRate}%), and an on-time arrival rate of ${summary.onTimeRate}% with an average delay of ${summary.avgDelayMinutes} min.`
        : 'No lectures are recorded in your account yet. Add a lecture in Lecture planner or Timetable to begin tracking punctuality.'
    } else if (q.includes('next') || q.includes('schedule') || q.includes('lecture')) {
      answer = next
        ? `Your next lecture is ${next.subject} in ${next.classroomName} scheduled at ${formatIsoTime(next.scheduledStartTime)} (currently ${next.status}).`
        : 'You have no upcoming or live lectures right now.'
    } else if (q.includes('late') || q.includes('missed') || q.includes('delay')) {
      const followUps = analytics?.followUps ?? []
      answer = followUps.length > 0
        ? `There are ${followUps.length} late or missed session(s). Most recent: ${followUps[0].subject} in ${followUps[0].classroomName} (${followUps[0].punctualityStatus}, ${followUps[0].delayMinutes} min delay).`
        : 'Great news — there are currently no late or missed sessions in your record.'
    } else {
      answer = `You currently have ${lectures.length} lecture(s) synced with Tech Mate. Try asking about your punctuality rate, next lecture, or late sessions.`
    }
    setMessages((current) => [...current, { id: `user-${Date.now()}`, role: 'user', text: question }, { id: `assistant-${Date.now()}`, role: 'assistant', text: answer }])
    setPrompt('')
  }

  return (
    <div className="management-page assistant-page">
      <PageHeader eyebrow="MONITORING ASSISTANT" title="Tech Mate assistant" description="Query your real-time schedule and punctuality records." action={<span className="ai-preview-pill"><span /> LIVE CONTEXT</span>} />
      <div className="assistant-layout">
        <section className="panel assistant-chat">
          <div className="assistant-chat-head"><span className="assistant-avatar"><Bot size={19} /></span><span><strong>Tech Mate assistant</strong><small><i /> Connected to your MongoDB schedule &amp; check-in summary</small></span></div>
          <div className="chat-messages">
            {messages.map((message) => <div className={`chat-message message-${message.role}`} key={message.id}>{message.role === 'assistant' && <span className="chat-mini-avatar"><Sparkles size={13} /></span>}<p>{message.text}</p></div>)}
          </div>
          {messages.length === 1 && <div className="prompt-suggestions"><span>TRY ASKING</span>{suggestions.map((suggestion) => <button key={suggestion} onClick={() => setPrompt(suggestion)}>{suggestion} <ArrowUpRight size={13} /></button>)}</div>}
          <form className="chat-composer" onSubmit={sendMessage}><textarea aria-label="Ask the Tech Mate assistant" rows={1} placeholder="Ask about your lectures or punctuality..." value={prompt} onChange={(event) => setPrompt(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit() } }} /><div className="composer-footer"><span><ShieldCheck size={13} /> Answers are computed locally from your backend records</span><button type="submit" aria-label="Send message" disabled={!prompt.trim()}><Send size={15} /></button></div></form>
          <div className="assistant-disclaimer">Rule-based assistant powered by your live Tech Mate MongoDB data.</div>
        </section>
        <aside className="assistant-side">
          <article className="panel assistant-context"><span className="eyebrow">YOUR LIVE CONTEXT</span><h3>Teaching workspace</h3><div><CalendarDays size={15} /><span><strong>{lectures.length}</strong><small>total lectures</small></span></div><div><UsersRound size={15} /><span><strong>{analytics?.summary.checkedInCount ?? 0}</strong><small>verified check-ins</small></span></div><div><Sparkles size={15} /><span><strong>{analytics?.summary.onTimeRate ?? 0}%</strong><small>on-time rate</small></span></div></article>
          <article className="assistant-safety"><ShieldCheck size={17} /><strong>Built for faculty transparency</strong><p>All responses reflect verified backend check-in timestamps and scheduled lectures.</p></article>
        </aside>
      </div>
    </div>
  )
}

export function ProfileSettingsPage({
  user,
  onUserUpdate,
  onToast,
}: {
  user: AuthUser
  onUserUpdate: (nextUser: AuthUser) => void
  onToast: (message: string) => void
}) {
  const [tab, setTab] = useState('Profile')
  const [displayName, setDisplayName] = useState(user.name)
  const [department, setDepartment] = useState(user.department ?? '')
  const [employeeNumber, setEmployeeNumber] = useState(user.employeeNumber ?? '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [passwordMessage, setPasswordMessage] = useState('')
  const [passwordError, setPasswordError] = useState('')

  const roleTitle = user.role === 'teacher'
    ? `Faculty${department ? ` · ${department}` : ''}`
    : user.role === 'admin'
      ? 'College administrator'
      : 'Student'

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setProfileError('')
    setSaving(true)
    try {
      const result = await updateProfile({
        name: displayName.trim(),
        department: department.trim(),
        employeeNumber: employeeNumber.trim(),
      })
      onUserUpdate(result.user)
      setSaved(true)
      onToast('Profile saved to your Tech Mate account.')
    } catch (error) {
      setProfileError(error instanceof Error ? error.message : 'Unable to save profile.')
    } finally {
      setSaving(false)
    }
  }

  async function handlePasswordChange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPasswordError('')
    setPasswordMessage('')
    setSaving(true)
    try {
      const result = await changePassword({ currentPassword, newPassword })
      setCurrentPassword('')
      setNewPassword('')
      setPasswordMessage(result.message)
      onToast('Password updated.')
    } catch (error) {
      setPasswordError(error instanceof Error ? error.message : 'Could not update password.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="management-page">
      <PageHeader eyebrow="ACCOUNT PREFERENCES" title="Profile & settings" description="Manage your Tech Mate faculty profile and security credentials." />
      <div className="settings-layout">
        <aside className="panel settings-nav">
          <div className="settings-user-card">
            <span className="settings-avatar">{displayName.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span>
            <strong>{displayName}</strong>
            <small>{roleTitle}</small>
            <span className="preview-chip">VERIFIED ACCOUNT</span>
          </div>
          {['Profile', 'Preferences', 'Notifications', 'Security'].map((item) => (
            <button className={`settings-tab ${tab === item ? 'settings-tab-active' : ''}`} key={item} onClick={() => { setTab(item); setSaved(false) }}>
              <span>{item === 'Profile' ? <UserRound size={15} /> : item === 'Preferences' ? <Sparkles size={15} /> : item === 'Notifications' ? <MessageCircle size={15} /> : <ShieldCheck size={15} />}</span>
              {item}
              <ChevronRight size={14} />
            </button>
          ))}
        </aside>
        <section className="panel settings-content">
          {tab === 'Profile' && (
            <>
              <div className="settings-content-heading"><h2>Personal information</h2><p>Saved directly to your Tech Mate MongoDB profile.</p></div>
              <form className="settings-form" onSubmit={(event) => void saveProfile(event)}>
                <FormInput label="Full name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} required minLength={2} />
                <FormInput label="Email address" type="email" value={user.email} readOnly />
                {user.role === 'teacher' && (
                  <>
                    <FormInput label="Department" value={department} onChange={(event) => setDepartment(event.target.value)} placeholder="e.g. Computer Science" />
                    <FormInput label="Employee ID" value={employeeNumber} onChange={(event) => setEmployeeNumber(event.target.value)} placeholder="e.g. FAC-204" />
                  </>
                )}
                <FormInput label="Role" value={roleTitle} readOnly />
                {profileError && <p className="auth-error" role="alert">{profileError}</p>}
                <div className="settings-save-row">
                  <span>{saved ? <><Check size={14} /> Saved to MongoDB</> : 'Changes update your active Tech Mate account.'}</span>
                  <Button variant="primary" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</Button>
                </div>
              </form>
            </>
          )}
          {tab === 'Preferences' && <PreferenceSettings onToast={onToast} />}
          {tab === 'Notifications' && <NotificationSettings onToast={onToast} />}
          {tab === 'Security' && (
            <div className="settings-content-heading">
              <h2>Security</h2>
              <p>Your session is secured by JWT authentication and bcrypt password hashing.</p>
              <form className="settings-form" onSubmit={(event) => void handlePasswordChange(event)}>
                <FormInput label="Current password" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
                <FormInput label="New password" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} minLength={8} required placeholder="At least 8 characters" />
                {passwordError && <p className="auth-error" role="alert">{passwordError}</p>}
                {passwordMessage && <p className="camera-scan-result" role="status">{passwordMessage}</p>}
                <Button variant="primary" type="submit" disabled={saving}>{saving ? 'Updating…' : 'Update password'}</Button>
              </form>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

function PreferenceSettings({ onToast }: { onToast: (message: string) => void }) {
  const [compact, setCompact] = useState(false)
  const [weekStartsMonday, setWeekStartsMonday] = useState(true)
  return <div className="settings-content-heading"><h2>Workspace preferences</h2><p>Choose how your timetable and lists are displayed.</p><PreferenceToggle title="Compact schedule view" description="Show more classes on screen at once." value={compact} onChange={setCompact} /><PreferenceToggle title="Start week on Monday" description="Use a Monday-first calendar layout." value={weekStartsMonday} onChange={setWeekStartsMonday} /><Button variant="primary" onClick={() => onToast('Display preferences updated.')}>Save preferences</Button></div>
}

function NotificationSettings({ onToast }: { onToast: (message: string) => void }) {
  const [lateBeep, setLateBeep] = useState(true)
  const [browserAlerts, setBrowserAlerts] = useState(true)
  return <div className="settings-content-heading"><h2>Late-alert notifications</h2><p>Configure browser notifications and foreground audio alerts.</p><PreferenceToggle title="Foreground late beep" description="Play repeating beep when a scheduled lecture exceeds the 10-minute grace period." value={lateBeep} onChange={setLateBeep} /><PreferenceToggle title="Browser notifications" description="Display desktop/mobile browser notifications when permitted." value={browserAlerts} onChange={setBrowserAlerts} /><Button variant="primary" onClick={() => onToast('Notification preferences updated.')}>Save settings</Button></div>
}

function PreferenceToggle({ title, description, value, onChange }: { title: string; description: string; value: boolean; onChange: (value: boolean) => void }) {
  return <div className="preference-toggle-row"><span><strong>{title}</strong><small>{description}</small></span><button className={`toggle-switch ${value ? 'toggle-on' : ''}`} role="switch" aria-checked={value} aria-label={title} onClick={() => onChange(!value)}><i /></button></div>
}
