import { useEffect, useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { Bell, Check, X } from 'lucide-react'
import { useLateAlert } from './lateAlertContext'

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'dark' | 'quiet'
}

export function Button({ variant = 'secondary', className = '', ...props }: ButtonProps) {
  const variantClass = variant === 'primary' ? 'button-primary'
    : variant === 'dark' ? 'button-dark'
      : variant === 'quiet' ? 'button-quiet'
        : 'button-secondary'

  return <button className={`button ${variantClass} ${className}`.trim()} {...props} />
}

type FormInputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  hint?: string
  error?: string
}

export function FormInput({ label, hint, error, id, className = '', ...props }: FormInputProps) {
  const generatedId = id ?? `field-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`

  return (
    <label className={`form-field ${className}`} htmlFor={generatedId}>
      <span>{label}</span>
      <input id={generatedId} aria-invalid={Boolean(error)} aria-describedby={error ? `${generatedId}-error` : hint ? `${generatedId}-hint` : undefined} {...props} />
      {error && <small className="field-error" id={`${generatedId}-error`}>{error}</small>}
      {!error && hint && <small className="field-hint" id={`${generatedId}-hint`}>{hint}</small>}
    </label>
  )
}

type ModalProps = {
  open: boolean
  title: string
  eyebrow?: string
  description?: string
  onClose: () => void
  children: ReactNode
  className?: string
}

export function Modal({ open, title, eyebrow, description, onClose, children, className = '' }: ModalProps) {
  useEffect(() => {
    if (!open) return
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [open, onClose])

  if (!open) return null
  const titleId = `modal-title-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section className={`modal-card ${className}`.trim()} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="modal-heading">
          <div>
            {eyebrow && <span className="eyebrow">{eyebrow}</span>}
            <h2 id={titleId}>{title}</h2>
            {description && <p>{description}</p>}
          </div>
          <button className="icon-button" aria-label="Close dialog" onClick={onClose}><X size={18} /></button>
        </div>
        {children}
      </section>
    </div>
  )
}

export function StatusBadge({ status }: { status: string }) {
  const key = status.toLowerCase().replace(/\s+/g, '-')
  return <span className={`status-badge status-${key}`}><i />{status}</span>
}

export function LoadingState({ label = 'Loading workspace…' }: { label?: string }) {
  return (
    <div className="loading-state" role="status" aria-live="polite">
      <span className="loading-spinner" />
      <span>{label}</span>
    </div>
  )
}

export function NotificationCenter({ upcomingCount = 0 }: { upcomingCount?: number }) {
  const [open, setOpen] = useState(false)
  const [read, setRead] = useState(false)
  const { alerts } = useLateAlert()
  const unreadCount = alerts.length + (upcomingCount > 0 ? 1 : 0)

  return (
    <div className="popover-anchor">
      <button
        className="icon-button notification-button"
        aria-label={read || unreadCount === 0 ? 'Open notifications' : `Open notifications, ${unreadCount} unread`}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <Bell size={18} />
        {!read && unreadCount > 0 && <i className="notification-dot" />}
      </button>
      {open && (
        <div className="popover notification-popover">
          <div className="popover-header">
            <div><strong>Notifications</strong><small>Live lecture monitoring updates</small></div>
            <button className="mark-read" onClick={() => setRead(true)}><Check size={12} /> Mark read</button>
          </div>
          {alerts.map((alert) => (
            <div className="notification-item" key={alert.lectureId}>
              <span className="notification-symbol rose">!</span>
              <div><strong>Late lecture · {alert.subject}</strong><small>{alert.classroomName} · {alert.delayMinutes} min delayed</small></div>
            </div>
          ))}
          <div className="notification-item">
            <span className="notification-symbol violet"><Bell size={14} /></span>
            <div>
              <strong>{upcomingCount > 0 ? `${upcomingCount} upcoming lecture${upcomingCount === 1 ? '' : 's'}` : 'Schedule synced'}</strong>
              <small>{alerts.length > 0 ? 'Scan the classroom QR to resolve active alerts.' : 'No overdue teacher check-ins right now.'}</small>
            </div>
          </div>
          <div className="popover-demo-note">Tech Mate · Real-time lecture monitor</div>
        </div>
      )}
    </div>
  )
}

export type TableColumn<Row> = {
  key: string
  header: string
  render: (row: Row) => ReactNode
}

export function DataTable<Row extends { id: string }>({
  columns,
  rows,
  emptyMessage = 'Nothing to show yet.',
}: {
  columns: TableColumn<Row>[]
  rows: Row[]
  emptyMessage?: string
}) {
  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead><tr>{columns.map((column) => <th key={column.key}>{column.header}</th>)}</tr></thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>{columns.map((column) => <td key={column.key}>{column.render(row)}</td>)}</tr>
          ))}
          {rows.length === 0 && <tr><td className="empty-row" colSpan={columns.length}>{emptyMessage}</td></tr>}
        </tbody>
      </table>
    </div>
  )
}
