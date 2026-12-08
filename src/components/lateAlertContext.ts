import { createContext, useContext } from 'react'
import type { UserRole } from './AppShell'
import type { LateAlert, TeacherCheckInResponse } from '../services/lateAlertApi'

export type LateAlertContextValue = {
  role: UserRole
  alerts: LateAlert[]
  serviceError: string
  soundEnabled: boolean
  soundMessage: string
  enableAlertSound: () => Promise<void>
  verifyArrival: (lectureId: string, token: string) => Promise<string>
  checkInWithQr: (token: string, lectureId?: string) => Promise<TeacherCheckInResponse>
  refreshAlerts: () => Promise<boolean>
}

export const LateAlertContext = createContext<LateAlertContextValue | null>(null)

export function useLateAlert() {
  const value = useContext(LateAlertContext)
  if (!value) throw new Error('useLateAlert must be used inside LateAlertProvider.')
  return value
}
