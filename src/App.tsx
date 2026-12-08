import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { HashRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { CreateLectureModal, type NewLectureInput } from './components/Dialogs'
import { LateAlertProvider } from './components/LateAlertProvider'
import { LoadingState } from './components/ui'
import { ApiError, setUnauthorizedListener } from './services/apiClient'
import { currentUser, logout, type AuthUser } from './services/authApi'
import {
  createTeacherLecture,
  getBackendClassrooms,
  getBackendLectures,
  getPunctualityAnalytics,
  getTeacherCheckIns,
  type BackendClassroom,
  type BackendLecture,
  type PunctualityAnalytics,
  type TeacherCheckInRecord,
} from './services/lateAlertApi'
import './App.css'

const LandingPage = lazy(() => import('./pages/AuthPages').then((module) => ({ default: module.LandingPage })))
const LoginPage = lazy(() => import('./pages/AuthPages').then((module) => ({ default: module.LoginPage })))
const RegistrationPage = lazy(() => import('./pages/AuthPages').then((module) => ({ default: module.RegistrationPage })))
const DashboardPage = lazy(() => import('./pages/DashboardPage').then((module) => ({ default: module.DashboardPage })))
const LecturesPage = lazy(() => import('./pages/ManagementPages').then((module) => ({ default: module.LecturesPage })))
const AttendancePage = lazy(() => import('./pages/ManagementPages').then((module) => ({ default: module.AttendancePage })))
const AnalyticsPage = lazy(() => import('./pages/ManagementPages').then((module) => ({ default: module.AnalyticsPage })))
const ReportsPage = lazy(() => import('./pages/ManagementPages').then((module) => ({ default: module.ReportsPage })))
const StudentDashboardPage = lazy(() => import('./pages/AdditionalPages').then((module) => ({ default: module.StudentDashboardPage })))
const AdminDashboardPage = lazy(() => import('./pages/AdditionalPages').then((module) => ({ default: module.AdminDashboardPage })))
const TimetablePage = lazy(() => import('./pages/AdditionalPages').then((module) => ({ default: module.TimetablePage })))
const LiveLecturePage = lazy(() => import('./pages/AdditionalPages').then((module) => ({ default: module.LiveLecturePage })))
const TeacherAttendanceQrPage = lazy(() => import('./pages/AdditionalPages').then((module) => ({ default: module.TeacherAttendanceQrPage })))
const QrAttendancePage = lazy(() => import('./pages/AdditionalPages').then((module) => ({ default: module.QrAttendancePage })))
const LectureHistoryPage = lazy(() => import('./pages/AdditionalPages').then((module) => ({ default: module.LectureHistoryPage })))
const AiInsightsPage = lazy(() => import('./pages/AdditionalPages').then((module) => ({ default: module.AiInsightsPage })))
const AiAssistantPage = lazy(() => import('./pages/AdditionalPages').then((module) => ({ default: module.AiAssistantPage })))
const ProfileSettingsPage = lazy(() => import('./pages/AdditionalPages').then((module) => ({ default: module.ProfileSettingsPage })))
const ClassroomQrPage = lazy(() => import('./pages/AdditionalPages').then((module) => ({ default: module.ClassroomQrPage })))

type WorkspaceProps = {
  user: AuthUser
  onUserUpdate: (nextUser: AuthUser) => void
  onLogout: () => Promise<void>
}

function Workspace({ user, onUserUpdate, onLogout }: WorkspaceProps) {
  const { role } = user
  const [lectures, setLectures] = useState<BackendLecture[]>([])
  const [classrooms, setClassrooms] = useState<BackendClassroom[]>([])
  const [checkIns, setCheckIns] = useState<TeacherCheckInRecord[]>([])
  const [analytics, setAnalytics] = useState<PunctualityAnalytics | null>(null)
  const [dataLoading, setDataLoading] = useState(true)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [toast, setToast] = useState('')
  const [isDark, setIsDark] = useState(false)
  const navigate = useNavigate()
  const dashboardPath = role === 'admin'
    ? '/admin/dashboard'
    : role === 'student'
      ? '/student/dashboard'
      : '/teacher/dashboard'

  const refreshWorkspace = useCallback(async () => {
    try {
      const [lecturesRes, classroomsRes] = await Promise.all([
        getBackendLectures(),
        getBackendClassrooms(),
      ])
      setLectures(lecturesRes.lectures)
      setClassrooms(classroomsRes.classrooms)

      if (role === 'teacher' || role === 'admin') {
        const [checkInsRes, analyticsRes] = await Promise.all([
          getTeacherCheckIns(),
          getPunctualityAnalytics(),
        ])
        setCheckIns(checkInsRes.checkIns)
        setAnalytics(analyticsRes.analytics)
      }
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 401)) {
        setToast(error instanceof Error ? error.message : 'Unable to refresh Tech Mate data.')
      }
    } finally {
      setDataLoading(false)
    }
  }, [role])

  useEffect(() => {
    void refreshWorkspace()
    const timer = window.setInterval(() => {
      void refreshWorkspace()
    }, 60_000)
    return () => window.clearInterval(timer)
  }, [refreshWorkspace])

  useEffect(() => {
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light'
  }, [isDark])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 3600)
    return () => window.clearTimeout(timer)
  }, [toast])

  async function addLecture(input: NewLectureInput) {
    const startDate = new Date(`${input.date}T${input.start}`)
    const endDate = new Date(`${input.date}T${input.end}`)
    await createTeacherLecture({
      subject: input.subject,
      courseCode: input.courseCode || undefined,
      ...(input.classroomId ? { classroomId: input.classroomId } : { room: input.room }),
      scheduledStartTime: startDate.toISOString(),
      scheduledEndTime: endDate.toISOString(),
    })
    setIsCreateOpen(false)
    setToast('Lecture scheduled and saved to MongoDB.')
    await refreshWorkspace()
  }

  const upcomingCount = lectures.filter((l) => ['Scheduled', 'Live', 'Delayed'].includes(l.status)).length
  const alertCount = lectures.filter((l) => l.lateAlertStatus === 'active' && !l.arrivalVerified).length

  return (
    <LateAlertProvider key={role} role={role} onCheckInVerified={() => void refreshWorkspace()}>
      <AppShell
        role={role}
        user={user}
        alertCount={alertCount}
        upcomingCount={upcomingCount}
        onCreate={() => setIsCreateOpen(true)}
        onToggleTheme={() => setIsDark((current) => !current)}
        onLogout={onLogout}
        isDark={isDark}
        search={search}
        onSearchChange={setSearch}
      >
        <Suspense fallback={<LoadingState />}>
          <Routes>
            <Route path="/dashboard" element={<Navigate to={dashboardPath} replace />} />
            <Route
              path="/teacher/dashboard"
              element={role === 'teacher'
                ? (
                  <DashboardPage
                    user={user}
                    lectures={lectures}
                    analytics={analytics}
                    loading={dataLoading}
                    search={search}
                    onCreate={() => setIsCreateOpen(true)}
                    onQr={() => navigate('/teacher/attendance-qr')}
                    onRefresh={() => void refreshWorkspace()}
                    onToast={setToast}
                  />
                )
                : <Navigate to={dashboardPath} replace />}
            />
            <Route path="/student/dashboard" element={role === 'student' ? <StudentDashboardPage user={user} /> : <Navigate to={dashboardPath} replace />} />
            <Route
              path="/admin/dashboard"
              element={role === 'admin'
                ? <AdminDashboardPage user={user} lectures={lectures} checkIns={checkIns} analytics={analytics} />
                : <Navigate to={dashboardPath} replace />}
            />
            <Route
              path="/lectures"
              element={(
                <LecturesPage
                  lectures={lectures}
                  search={search}
                  onCreate={() => setIsCreateOpen(true)}
                  onQr={() => navigate('/teacher/attendance-qr')}
                  onRefresh={() => void refreshWorkspace()}
                  onToast={setToast}
                />
              )}
            />
            <Route
              path="/timetable"
              element={(
                <TimetablePage
                  lectures={lectures}
                  classrooms={classrooms}
                  onRefresh={() => void refreshWorkspace()}
                  onToast={setToast}
                />
              )}
            />
            <Route
              path="/live-lecture"
              element={(
                <LiveLecturePage
                  lectures={lectures}
                  checkIns={checkIns}
                  onRefresh={() => void refreshWorkspace()}
                  onToast={setToast}
                />
              )}
            />
            <Route
              path="/teacher/attendance-qr"
              element={role === 'teacher' ? <TeacherAttendanceQrPage classrooms={classrooms} /> : <Navigate to={dashboardPath} replace />}
            />
            <Route path="/attendance/qr" element={<QrAttendancePage lectures={lectures} onRefresh={() => void refreshWorkspace()} />} />
            <Route path="/attendance" element={<AttendancePage checkIns={checkIns} search={search} />} />
            <Route path="/lecture-history" element={<LectureHistoryPage lectures={lectures} search={search} />} />
            <Route path="/analytics" element={<AnalyticsPage analytics={analytics} />} />
            <Route path="/ai-insights" element={<AiInsightsPage analytics={analytics} />} />
            <Route path="/ai-assistant" element={<AiAssistantPage user={user} lectures={lectures} analytics={analytics} />} />
            <Route path="/settings" element={<ProfileSettingsPage user={user} onUserUpdate={onUserUpdate} onToast={setToast} />} />
            <Route path="/admin/classroom-qr" element={role === 'admin' ? <ClassroomQrPage /> : <Navigate to={dashboardPath} replace />} />
            <Route path="/admin/classroom-qr/:lectureId" element={role === 'admin' ? <ClassroomQrPage /> : <Navigate to={dashboardPath} replace />} />
            <Route path="/profile" element={<Navigate to="/settings" replace />} />
            <Route path="/reports" element={<ReportsPage lectures={lectures} checkIns={checkIns} onToast={setToast} />} />
            <Route path="*" element={<Navigate to={dashboardPath} replace />} />
          </Routes>
        </Suspense>
        <CreateLectureModal open={isCreateOpen} classrooms={classrooms} onClose={() => setIsCreateOpen(false)} onSave={addLecture} />
        {toast && <div className="toast" role="status"><span className="toast-dot" />{toast}</div>}
      </AppShell>
    </LateAlertProvider>
  )
}

function App() {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [sessionLoading, setSessionLoading] = useState(true)

  useEffect(() => {
    setUnauthorizedListener(() => {
      setUser(null)
    })
    return () => setUnauthorizedListener(null)
  }, [])

  useEffect(() => {
    let active = true
    void currentUser()
      .then(({ user: fetchedUser }) => {
        if (active) setUser(fetchedUser)
      })
      .catch((error: unknown) => {
        if (active && !(error instanceof ApiError && error.status === 401)) {
          console.error('Unable to restore the Tech Mate session:', error)
        }
      })
      .finally(() => {
        if (active) setSessionLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  async function signOut() {
    await logout()
    setUser(null)
  }

  return (
    <HashRouter>
      <Suspense fallback={<LoadingState />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage onLogin={setUser} />} />
          <Route path="/register" element={<RegistrationPage onRegister={setUser} />} />
          <Route
            path="*"
            element={sessionLoading
              ? <LoadingState />
              : user
                ? <Workspace user={user} onUserUpdate={setUser} onLogout={signOut} />
                : <Navigate to="/login" replace />}
          />
        </Routes>
      </Suspense>
    </HashRouter>
  )
}

export default App
