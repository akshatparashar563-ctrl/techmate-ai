import { apiRequest } from './apiClient'

export type LateAlert = {
  lectureId: string
  subject: string
  courseCode?: string
  classroomId: string
  classroomName: string
  scheduledStartTime: string
  delayMinutes: number
  lateAlertStatus: 'active'
}

export type ArrivalVerification = {
  success: true
  message: string
  lectureId: string
  actualArrivalTime: string
  delayMinutes: number
  arrivalVerified: true
  lateAlertStatus: 'resolved'
}

export type TeacherCheckInResponse = {
  success: true
  message: string
  lectureId: string
  subject: string
  classroomId: string
  actualArrivalTime: string
  delayMinutes: number
  punctualityStatus: 'on_time' | 'late'
  arrivalVerified: true
  lateAlertStatus: 'resolved'
  status: string
}

export async function getActiveLateAlerts() {
  return apiRequest<{ success: true; alerts: LateAlert[] }>('/teacher/late-alerts')
}

export async function verifyLateArrival(lectureId: string, token: string) {
  return apiRequest<ArrivalVerification>(`/teacher/late-alerts/${encodeURIComponent(lectureId)}/verify-arrival`, {
    method: 'POST',
    body: JSON.stringify({ token }),
  })
}

export async function verifyTeacherCheckIn(token: string, lectureId?: string) {
  return apiRequest<TeacherCheckInResponse>('/teacher/check-in', {
    method: 'POST',
    body: JSON.stringify({ token, ...(lectureId ? { lectureId } : {}) }),
  })
}

export type BackendLecture = {
  id: string
  subject: string
  courseCode: string
  teacherId: string
  teacherName: string
  classroomId: string
  classroomName: string
  classroomCode: string
  scheduledStartTime: string
  scheduledEndTime: string | null
  actualArrivalTime: string | null
  actualStartTime: string | null
  actualEndTime: string | null
  delayMinutes: number
  lateAlertStatus: string
  arrivalVerified: boolean
  status: string
  timetableId: string | null
}

export type BackendClassroom = { id: string; name: string; code: string }
export type BackendTeacher = { id: string; name: string; email: string }
export type IssuedClassroomQr = { qrPayload: string; expiresAt: string; lecture: { id: string; subject: string; classroomId: string } }
export type IssuedStaticClassroomQr = {
  token: string
  qrPayload: string
  expiresAt: string
  classroom: BackendClassroom
}

export type TimetableSlot = {
  id: string
  subject: string
  courseCode: string
  dayOfWeek: number
  startTime: string
  endTime: string
  classroomId: string
  classroomName: string
}

export type TeacherCheckInRecord = {
  id: string
  lectureId: string
  subject: string
  courseCode: string
  teacherName: string
  classroomId: string
  classroomName: string
  scheduledStartTime: string
  scheduledEndTime: string | null
  actualCheckInTime: string | null
  delayMinutes: number
  punctualityStatus: 'On Time' | 'Late' | 'Missed' | 'Pending'
  lectureStatus: string
  arrivalVerified: boolean
  verificationMethod: string | null
}

export type PunctualityAnalytics = {
  summary: {
    totalLectures: number
    completedLectures: number
    liveLectures: number
    scheduledLectures: number
    delayedLectures: number
    missedLectures: number
    checkedInCount: number
    onTimeCount: number
    lateCount: number
    evaluatedCount: number
    onTimeRate: number
    checkInRate: number
    avgDelayMinutes: number
  }
  weeklyTrend: Array<{ day: string; rate: number; previous: number; total: number }>
  subjectBreakdown: Array<{ subject: string; rate: number; total: number; onTime: number; late: number; missed: number }>
  followUps: TeacherCheckInRecord[]
  insights: Array<{ id: string; title: string; description: string; type: string; confidence: string; tone: string }>
  records: TeacherCheckInRecord[]
}

export async function getBackendLectures() {
  return apiRequest<{ success: true; lectures: BackendLecture[] }>('/lectures')
}

export async function getBackendClassrooms() {
  return apiRequest<{ success: true; classrooms: BackendClassroom[] }>('/classrooms')
}

export async function getBackendTeachers() {
  return apiRequest<{ success: true; teachers: BackendTeacher[] }>('/admin/teachers')
}

export async function createBackendLecture(input: {
  subject: string
  courseCode?: string
  teacherId: string
  classroomId: string
  scheduledStartTime: string
  scheduledEndTime?: string
}) {
  return apiRequest<{ success: true; lecture: BackendLecture }>('/lectures', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function createTeacherLecture(input: {
  subject: string
  courseCode?: string
  classroomId?: string
  room?: string
  scheduledStartTime: string
  scheduledEndTime?: string
}) {
  return apiRequest<{ success: true; lecture: BackendLecture }>('/teacher/lectures', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function deleteTeacherLecture(lectureId: string) {
  return apiRequest<{ success: true }>(`/teacher/lectures/${encodeURIComponent(lectureId)}`, {
    method: 'DELETE',
  })
}

export async function startBackendLecture(lectureId: string) {
  return apiRequest<{ success: true; lecture: { id: string; status: string; actualStartTime: string } }>(
    `/lectures/${encodeURIComponent(lectureId)}/start`,
    { method: 'POST', body: JSON.stringify({}) },
  )
}

export async function endBackendLecture(lectureId: string) {
  return apiRequest<{ success: true; lecture: { id: string; status: string; actualEndTime: string } }>(
    `/lectures/${encodeURIComponent(lectureId)}/end`,
    { method: 'POST', body: JSON.stringify({}) },
  )
}

export async function createBackendClassroom(input: { name: string; code: string }) {
  return apiRequest<{ success: true; classroom: BackendClassroom }>('/classrooms', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function createArrivalQr(lectureId: string) {
  return apiRequest<{ success: true } & IssuedClassroomQr>(`/lectures/${encodeURIComponent(lectureId)}/arrival-qr`, {
    method: 'POST',
    body: JSON.stringify({}),
  })
}

export async function getClassroomQrStatus(classroomId: string) {
  return apiRequest<{ success: true; classroom: BackendClassroom; hasActiveQr: boolean; expiresAt: string | null }>(
    `/classrooms/${encodeURIComponent(classroomId)}/qr`,
  )
}

export async function createStaticClassroomQr(classroomId: string, expiresInSeconds = 43200) {
  return apiRequest<{ success: true } & IssuedStaticClassroomQr>(
    `/classrooms/${encodeURIComponent(classroomId)}/qr`,
    { method: 'POST', body: JSON.stringify({ expiresInSeconds }) },
  )
}

export async function getTimetableSlots() {
  return apiRequest<{ success: true; timetable: TimetableSlot[] }>('/timetable')
}

export async function createTimetableSlot(input: {
  subject: string
  courseCode?: string
  dayOfWeek: number
  startTime: string
  endTime: string
  classroomId?: string
  classroom?: string
}) {
  return apiRequest<{ success: true; slot: TimetableSlot }>('/timetable', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function deleteTimetableSlot(timetableId: string) {
  return apiRequest<{ success: true }>(`/timetable/${encodeURIComponent(timetableId)}`, {
    method: 'DELETE',
  })
}

export async function getTeacherCheckIns() {
  return apiRequest<{ success: true; checkIns: TeacherCheckInRecord[] }>('/teacher/check-ins')
}

export async function getPunctualityAnalytics() {
  return apiRequest<{ success: true; analytics: PunctualityAnalytics }>('/analytics/punctuality')
}
