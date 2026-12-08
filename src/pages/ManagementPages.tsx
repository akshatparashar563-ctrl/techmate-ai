import { useMemo, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronDown,
  Clock3,
  Download,
  FileBarChart2,
  FileSpreadsheet,
  Filter,
  Printer,
  ScanLine,
  Search,
  Trash2,
  UsersRound,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Link } from 'react-router-dom'
import { StatsCard } from '../components/StatsCard'
import {
  deleteTeacherLecture,
  type BackendLecture,
  type PunctualityAnalytics,
  type TeacherCheckInRecord,
} from '../services/lateAlertApi'

function formatIsoTime(value: string) {
  return new Date(value).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

function formatIsoDate(value: string) {
  return new Date(value).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function StatusBadge({ status }: { status: string }) {
  return <span className={`status-badge status-${status.toLowerCase()}`}><i />{status}</span>
}

function PunctualityBadge({ status }: { status: TeacherCheckInRecord['punctualityStatus'] }) {
  const cssClass = status === 'On Time'
    ? 'attendance-present'
    : status === 'Late'
      ? 'attendance-late'
      : status === 'Missed'
        ? 'attendance-absent'
        : 'attendance-late'
  return <span className={`attendance-badge ${cssClass}`}><i />{status}</span>
}

type LecturesPageProps = {
  lectures: BackendLecture[]
  search: string
  onCreate: () => void
  onQr: () => void
  onRefresh: () => void
  onToast: (message: string) => void
}

export function LecturesPage({ lectures, search, onCreate, onQr, onRefresh, onToast }: LecturesPageProps) {
  const [statusFilter, setStatusFilter] = useState('All classes')
  const [deletingId, setDeletingId] = useState('')
  const filtered = lectures.filter((lecture) => {
    const matchesSearch = `${lecture.subject} ${lecture.courseCode} ${lecture.classroomName}`.toLowerCase().includes(search.toLowerCase())
    return matchesSearch && (statusFilter === 'All classes' || lecture.status === statusFilter)
  })

  async function handleDelete(lectureId: string) {
    setDeletingId(lectureId)
    try {
      await deleteTeacherLecture(lectureId)
      onToast('Scheduled lecture removed.')
      onRefresh()
    } catch (error) {
      onToast(error instanceof Error ? error.message : 'Unable to delete lecture.')
    } finally {
      setDeletingId('')
    }
  }

  return (
    <div className="management-page">
      <div className="page-heading">
        <div><span className="eyebrow">YOUR TEACHING</span><h1>Lecture schedule</h1><p>Schedule lectures and keep every classroom session on time.</p></div>
        <button className="button button-primary" onClick={onCreate}><CalendarDays size={16} /> Plan a lecture</button>
      </div>
      <section className="stats-grid three-stats">
        <StatsCard label="Total lectures" value={String(lectures.length).padStart(2, '0')} note="Stored in MongoDB" icon={CalendarDays} tone="violet" />
        <StatsCard label="Completed" value={String(lectures.filter((lecture) => lecture.status === 'Completed').length).padStart(2, '0')} note="Finished sessions" icon={Check} tone="mint" />
        <StatsCard label="Scheduled / Live" value={String(lectures.filter((lecture) => ['Scheduled', 'Live', 'Delayed'].includes(lecture.status)).length).padStart(2, '0')} note="Active & upcoming" icon={Clock3} tone="amber" />
      </section>
      <section className="panel management-panel">
        <div className="panel-heading management-panel-heading">
          <div><h2>All lectures</h2><p>{filtered.length} monitored sessions</p></div>
          <div className="table-controls">
            <label className="filter-select"><Filter size={15} /><select aria-label="Filter by lecture status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>All classes</option><option>Live</option><option>Scheduled</option><option>Delayed</option><option>Completed</option><option>Expired</option></select><ChevronDown size={14} /></label>
            <button className="button button-secondary" onClick={onCreate}><CalendarDays size={15} /> New lecture</button>
          </div>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead><tr><th>SUBJECT</th><th>DATE</th><th>TIME</th><th>CLASSROOM</th><th>STATUS</th><th>CHECK-IN</th></tr></thead>
            <tbody>
              {filtered.map((lecture) => (
                <tr key={lecture.id}>
                  <td><div className="subject-cell"><span className="subject-icon"><FileBarChart2 size={16} /></span><span><strong>{lecture.subject}</strong><small>{lecture.courseCode || 'Lecture'}</small></span></div></td>
                  <td>{formatIsoDate(lecture.scheduledStartTime)}</td>
                  <td>{formatIsoTime(lecture.scheduledStartTime)}{lecture.scheduledEndTime ? ` – ${formatIsoTime(lecture.scheduledEndTime)}` : ''}</td>
                  <td>{lecture.classroomName}</td>
                  <td><StatusBadge status={lecture.status} /></td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {lecture.arrivalVerified ? (
                        <span className="completed-check" title="Arrival verified"><Check size={15} /> Verified</span>
                      ) : (
                        <Link className="checkin-link" to="/attendance/qr"><ScanLine size={15} /> Check in</Link>
                      )}
                      <button className="icon-button" title="Classroom QR codes" aria-label={`Classroom QR for ${lecture.subject}`} onClick={onQr}><FileBarChart2 size={14} /></button>
                      {lecture.status === 'Scheduled' && !lecture.arrivalVerified && (
                        <button
                          className="icon-button"
                          title="Delete scheduled lecture"
                          aria-label={`Delete ${lecture.subject}`}
                          disabled={deletingId === lecture.id}
                          onClick={() => void handleDelete(lecture.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && <tr><td className="empty-row" colSpan={6}>No lectures match the current search or filter.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
      <div className="management-note"><span className="note-icon">i</span> Lectures past their 10-minute grace period without a verified QR check-in automatically trigger a late alert.</div>
    </div>
  )
}

export function AttendancePage({ checkIns, search }: { checkIns: TeacherCheckInRecord[]; search: string }) {
  const [statusFilter, setStatusFilter] = useState('All statuses')
  const filtered = checkIns.filter((record) => {
    const matchesSearch = `${record.subject} ${record.courseCode} ${record.classroomName} ${record.teacherName}`.toLowerCase().includes(search.toLowerCase())
    return matchesSearch && (statusFilter === 'All statuses' || record.punctualityStatus === statusFilter)
  })
  const onTime = checkIns.filter((record) => record.punctualityStatus === 'On Time').length
  const late = checkIns.filter((record) => record.punctualityStatus === 'Late').length
  const missed = checkIns.filter((record) => record.punctualityStatus === 'Missed').length
  const evaluated = onTime + late + missed

  return (
    <div className="management-page">
      <div className="page-heading"><div><span className="eyebrow">TEACHER PUNCTUALITY</span><h1>Teacher check-in log</h1><p>Review verified classroom QR check-ins, actual arrival times, and late delays.</p></div><button className="button button-secondary" onClick={() => window.print()}><Printer size={16} /> Print records</button></div>
      <section className="stats-grid three-stats">
        <StatsCard label="On Time" value={`${evaluated ? Math.round((onTime / evaluated) * 100) : 0}%`} note={`${onTime} of ${evaluated} evaluated lectures`} icon={Check} tone="mint" />
        <StatsCard label="Missed" value={String(missed).padStart(2, '0')} note="Expired without check-in" icon={UsersRound} tone="rose" />
        <StatsCard label="Late arrivals" value={String(late).padStart(2, '0')} note="Checked in or alerted after grace period" icon={Clock3} tone="amber" />
      </section>
      <section className="panel management-panel">
        <div className="panel-heading management-panel-heading">
          <div><h2>Lecture check-in activity</h2><p>{filtered.length} of {checkIns.length} monitored sessions</p></div>
          <div className="table-controls">
            <label className="table-search"><Search size={15} /><input placeholder="Search via top bar..." value={search} readOnly aria-label="Search is available in the top bar" /></label>
            <label className="filter-select"><Filter size={15} /><select aria-label="Filter by punctuality status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>All statuses</option><option>On Time</option><option>Late</option><option>Missed</option><option>Pending</option></select><ChevronDown size={14} /></label>
          </div>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead><tr><th>LECTURE</th><th>CLASSROOM</th><th>SCHEDULED</th><th>ACTUAL CHECK-IN</th><th>DELAY</th><th>STATUS</th></tr></thead>
            <tbody>
              {filtered.map((record) => (
                <tr key={record.id}>
                  <td><div className="student-cell"><span className={`student-initial student-${record.punctualityStatus === 'On Time' ? 'present' : record.punctualityStatus === 'Missed' ? 'absent' : 'late'}`}>{record.subject.slice(0, 2).toUpperCase()}</span><span><strong>{record.subject}</strong><small>{record.courseCode || record.teacherName}</small></span></div></td>
                  <td>{record.classroomName}</td>
                  <td>{formatIsoDate(record.scheduledStartTime)} · {formatIsoTime(record.scheduledStartTime)}</td>
                  <td>{record.actualCheckInTime ? formatIsoTime(record.actualCheckInTime) : 'Not checked in'}</td>
                  <td>{record.delayMinutes > 0 ? `${record.delayMinutes} min` : '0 min'}</td>
                  <td><PunctualityBadge status={record.punctualityStatus} /></td>
                </tr>
              ))}
              {filtered.length === 0 && <tr><td className="empty-row" colSpan={6}>No check-in records match your search.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
      <div className="management-note"><span className="note-icon">i</span> Check-ins are recorded with server timestamps only after classroom QR and teacher assignment verification succeed.</div>
    </div>
  )
}

export function AnalyticsPage({ analytics }: { analytics: PunctualityAnalytics | null }) {
  const [showNotes, setShowNotes] = useState(false)
  const summary = analytics?.summary ?? {
    totalLectures: 0,
    completedLectures: 0,
    liveLectures: 0,
    scheduledLectures: 0,
    delayedLectures: 0,
    missedLectures: 0,
    checkedInCount: 0,
    onTimeCount: 0,
    lateCount: 0,
    evaluatedCount: 0,
    onTimeRate: 0,
    checkInRate: 0,
    avgDelayMinutes: 0,
  }
  const weeklyTrend = analytics?.weeklyTrend ?? []
  const subjectData = analytics?.subjectBreakdown ?? []
  const topInsight = analytics?.insights?.[0]

  return (
    <div className="management-page">
      <div className="page-heading"><div><span className="eyebrow">PERFORMANCE OVERVIEW</span><h1>Teacher punctuality analytics</h1><p>Real-time lecture start punctuality, delay trends, and subject performance.</p></div><button className="button button-secondary" onClick={() => window.print()}><CalendarDays size={16} /> Print report</button></div>
      <section className="stats-grid">
        <StatsCard label="On-time rate" value={`${summary.onTimeRate}%`} note={`${summary.onTimeCount} of ${summary.evaluatedCount} evaluated`} icon={Check} tone="violet" />
        <StatsCard label="Verified check-ins" value={String(summary.checkedInCount)} note={`${summary.checkInRate}% of scheduled classes`} icon={UsersRound} tone="mint" />
        <StatsCard label="Average delay" value={`${summary.avgDelayMinutes} min`} note="Across checked-in & late lectures" icon={Clock3} tone="amber" />
        <StatsCard label="Completed lectures" value={String(summary.completedLectures)} note={`Of ${summary.totalLectures} total lectures`} icon={CalendarDays} tone="rose" />
      </section>
      <section className="dashboard-grid analytics-charts">
        <article className="panel trend-panel">
          <div className="panel-heading"><div><h2>Weekly punctuality trend</h2><p>On-time percentage by day</p></div><span className="chart-summary"><ArrowUpRight size={15} /> {summary.onTimeRate}% on-time</span></div>
          <div className="trend-chart analytics-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyTrend} margin={{ top: 10, right: 12, left: -18, bottom: 0 }} barGap={5}>
                <CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeDasharray="4 5" />
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} dy={10} />
                <YAxis domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 10 }} tickFormatter={(value: number) => `${value}%`} />
                <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, fontSize: 12 }} formatter={(value) => [`${value}%`, '']} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 11, paddingTop: 16 }} />
                <Bar dataKey="rate" name="This week" fill="#7566dd" radius={[5, 5, 0, 0]} />
                <Bar dataKey="previous" name="Last week" fill="#d9d5e8" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>
        <article className="panel subject-panel">
          <div className="panel-heading"><div><h2>Punctuality by subject</h2><p>On-time check-in rate</p></div></div>
          <div className="subject-bars">
            {subjectData.map((item, index) => (
              <div className="subject-bar-row" key={item.subject}>
                <div className="subject-bar-label"><span>{item.subject}</span><strong>{item.rate}%</strong></div>
                <div className="subject-bar-track"><span className={`subject-bar-fill fill-${index % 4}`} style={{ width: `${item.rate}%` }} /></div>
              </div>
            ))}
            {subjectData.length === 0 && <p className="dashboard-system-muted">Schedule and check in to lectures to populate subject metrics.</p>}
          </div>
          <div className="chart-note"><i /> Computed directly from MongoDB lecture check-in records.</div>
        </article>
      </section>
      <section className="insights-callout">
        <span className="insight-callout-icon"><ArrowUpRight size={19} /></span>
        <div>
          <strong>{topInsight?.title ?? 'Monitoring summary'}</strong>
          <p>{topInsight?.description ?? 'All figures above are aggregated directly from your verified backend records.'}</p>
        </div>
        <button className="text-link" onClick={() => setShowNotes((current) => !current)}>{showNotes ? 'Hide details' : 'View details'} <ArrowRight size={15} /></button>
      </section>
      {showNotes && <div className="management-note"><span className="note-icon">i</span> Punctuality is measured against scheduled start time plus the configured 10-minute grace period.</div>}
    </div>
  )
}

type ReportsPageProps = {
  lectures: BackendLecture[]
  checkIns: TeacherCheckInRecord[]
  onToast: (message: string) => void
}

function csvCell(value: string) {
  return `"${value.replaceAll('"', '""')}"`
}

function downloadCsv(filename: string, rows: string[][]) {
  const csv = rows.map((row) => row.map(csvCell).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function ReportsPage({ lectures, checkIns, onToast }: ReportsPageProps) {
  const [reportType, setReportType] = useState('Teacher check-ins')
  const reports = useMemo(() => [
    {
      title: 'Teacher check-in summary',
      description: 'Verified QR check-ins, arrival timestamps, and delay minutes.',
      icon: UsersRound,
      action: () => downloadCsv('tech-mate-checkins.csv', [
        ['Subject', 'Course code', 'Teacher', 'Classroom', 'Scheduled start', 'Actual check-in', 'Delay (min)', 'Punctuality'],
        ...checkIns.map((record) => [
          record.subject,
          record.courseCode,
          record.teacherName,
          record.classroomName,
          new Date(record.scheduledStartTime).toISOString(),
          record.actualCheckInTime ? new Date(record.actualCheckInTime).toISOString() : '',
          String(record.delayMinutes),
          record.punctualityStatus,
        ]),
      ]),
    },
    {
      title: 'Lecture activity',
      description: 'Scheduled sessions, classrooms, and execution statuses.',
      icon: CalendarDays,
      action: () => downloadCsv('tech-mate-lectures.csv', [
        ['Subject', 'Course code', 'Classroom', 'Scheduled start', 'Scheduled end', 'Actual start', 'Actual end', 'Status'],
        ...lectures.map((lecture) => [
          lecture.subject,
          lecture.courseCode,
          lecture.classroomName,
          new Date(lecture.scheduledStartTime).toISOString(),
          lecture.scheduledEndTime ? new Date(lecture.scheduledEndTime).toISOString() : '',
          lecture.actualStartTime ? new Date(lecture.actualStartTime).toISOString() : '',
          lecture.actualEndTime ? new Date(lecture.actualEndTime).toISOString() : '',
          lecture.status,
        ]),
      ]),
    },
    {
      title: 'Late & missed sessions',
      description: 'Lectures delayed beyond the grace period or missed.',
      icon: FileBarChart2,
      action: () => downloadCsv('tech-mate-late-followups.csv', [
        ['Subject', 'Classroom', 'Scheduled start', 'Delay (min)', 'Punctuality'],
        ...checkIns
          .filter((record) => record.punctualityStatus === 'Late' || record.punctualityStatus === 'Missed')
          .map((record) => [
            record.subject,
            record.classroomName,
            new Date(record.scheduledStartTime).toISOString(),
            String(record.delayMinutes),
            record.punctualityStatus,
          ]),
      ]),
    },
  ], [checkIns, lectures])

  function generateCustomReport() {
    const data = reportType === 'Lecture activity'
      ? [
        ['Subject', 'Course code', 'Classroom', 'Scheduled start', 'Status'],
        ...lectures.map((lecture) => [lecture.subject, lecture.courseCode, lecture.classroomName, new Date(lecture.scheduledStartTime).toISOString(), lecture.status]),
      ]
      : [
        ['Subject', 'Teacher', 'Classroom', 'Scheduled start', 'Actual check-in', 'Delay (min)', 'Punctuality'],
        ...checkIns.map((record) => [
          record.subject,
          record.teacherName,
          record.classroomName,
          new Date(record.scheduledStartTime).toISOString(),
          record.actualCheckInTime ? new Date(record.actualCheckInTime).toISOString() : '',
          String(record.delayMinutes),
          record.punctualityStatus,
        ]),
      ]
    downloadCsv('tech-mate-custom-report.csv', data)
    onToast('Downloaded CSV report from live Tech Mate records.')
  }

  return (
    <div className="management-page">
      <div className="page-heading"><div><span className="eyebrow">EXPORT CENTER</span><h1>Reports & exports</h1><p>Download verified lecture monitoring and punctuality reports as CSV.</p></div><button className="button button-secondary" onClick={() => window.print()}><Printer size={16} /> Print page</button></div>
      <div className="report-card-grid">
        {reports.map(({ title, description, icon: Icon, action }) => (
          <article className="panel report-card" key={title}>
            <span className="report-icon"><Icon size={19} /></span>
            <span className="eyebrow">CSV REPORT</span>
            <h2>{title}</h2><p>{description}</p>
            <button className="button button-secondary" onClick={() => {
              action()
              onToast('Downloaded CSV report from live Tech Mate records.')
            }}><Download size={15} /> Download CSV</button>
          </article>
        ))}
      </div>
      <section className="panel custom-report-panel">
        <div className="custom-report-intro"><span className="report-icon"><FileBarChart2 size={19} /></span><div><h2>Build a custom report</h2><p>Choose the monitoring dataset you need and export it as CSV.</p></div></div>
        <div className="custom-report-controls">
          <label className="form-field"><span>Report type</span><select value={reportType} onChange={(event) => setReportType(event.target.value)}><option>Teacher check-ins</option><option>Lecture activity</option></select></label>
          <label className="form-field"><span>Scope</span><select defaultValue="All recorded"><option>All recorded</option><option>This week</option><option>This month</option></select></label>
          <button className="button button-primary" onClick={generateCustomReport}><Download size={16} /> Generate report</button>
        </div>
      </section>
      <div className="management-note"><span className="note-icon"><FileSpreadsheet size={13} /></span> Exports are built directly from your MongoDB lecture and check-in records.</div>
    </div>
  )
}
