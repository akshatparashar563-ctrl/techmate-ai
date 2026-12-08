import { useState, type FormEvent } from 'react'
import { CalendarDays, Clock3, ShieldCheck } from 'lucide-react'
import type { BackendClassroom } from '../services/lateAlertApi'
import { Button, Modal } from './ui'

export type NewLectureInput = {
  subject: string
  courseCode: string
  classroomId?: string
  room: string
  date: string
  start: string
  end: string
}

type CreateLectureModalProps = {
  open: boolean
  classrooms: BackendClassroom[]
  onClose: () => void
  onSave: (lecture: NewLectureInput) => Promise<void>
}

function localDateValue() {
  const now = new Date()
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 10)
}

export function CreateLectureModal({ open, classrooms, onClose, onSave }: CreateLectureModalProps) {
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [selectedClassroomId, setSelectedClassroomId] = useState('')

  if (!open) return null

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const formData = new FormData(event.currentTarget)
    const date = String(formData.get('date'))
    const start = String(formData.get('start'))
    const end = String(formData.get('end'))
    const roomInput = String(formData.get('room') ?? '').trim()
    const chosenRoom = classrooms.find((room) => room.id === selectedClassroomId)

    if (new Date(`${date}T${end}`) <= new Date(`${date}T${start}`)) {
      setError('End time must be later than the start time.')
      return
    }
    if (!chosenRoom && !roomInput) {
      setError('Choose a classroom or enter a room name.')
      return
    }

    setSaving(true)
    try {
      await onSave({
        subject: String(formData.get('subject')).trim(),
        courseCode: String(formData.get('code') ?? '').trim(),
        classroomId: chosenRoom?.id,
        room: chosenRoom?.name ?? roomInput,
        date,
        start,
        end,
      })
      setSelectedClassroomId('')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to save lecture.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} title="Plan a lecture" eyebrow="LECTURE SCHEDULER" description="Schedule a monitored lecture in MongoDB." onClose={onClose}>
      <form className="lecture-form" onSubmit={(event) => void handleSubmit(event)}>
        <label className="form-field form-wide">
          <span>Subject name</span>
          <input name="subject" required maxLength={180} placeholder="e.g. Data Structures" />
        </label>
        <label className="form-field">
          <span>Course code</span>
          <input name="code" maxLength={32} placeholder="CS-501" />
        </label>
        {classrooms.length > 0 ? (
          <label className="form-field">
            <span>Classroom</span>
            <select value={selectedClassroomId} onChange={(event) => setSelectedClassroomId(event.target.value)}>
              <option value="">Enter new room…</option>
              {classrooms.map((room) => (
                <option key={room.id} value={room.id}>{room.name} ({room.code})</option>
              ))}
            </select>
          </label>
        ) : null}
        {(!classrooms.length || !selectedClassroomId) && (
          <label className="form-field">
            <span>{classrooms.length ? 'New classroom name' : 'Classroom'}</span>
            <input name="room" required={!selectedClassroomId} maxLength={120} placeholder="Room 201" />
          </label>
        )}
        <label className="form-field form-wide">
          <span>Date</span>
          <span className="input-with-icon"><CalendarDays size={16} /><input name="date" type="date" defaultValue={localDateValue()} required /></span>
        </label>
        <label className="form-field">
          <span>Start time</span>
          <span className="input-with-icon"><Clock3 size={16} /><input name="start" type="time" required /></span>
        </label>
        <label className="form-field">
          <span>End time</span>
          <span className="input-with-icon"><Clock3 size={16} /><input name="end" type="time" required /></span>
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="form-notice"><ShieldCheck size={15} /> Saved to MongoDB. Late-arrival monitoring begins after the 10-minute grace period.</div>
        <div className="modal-actions">
          <Button type="button" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={saving}>{saving ? 'Saving…' : 'Schedule lecture'}</Button>
        </div>
      </form>
    </Modal>
  )
}
