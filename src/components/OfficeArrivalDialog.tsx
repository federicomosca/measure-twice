import { useEffect, useRef, useState } from 'react'
import {
  defaultOfficeArrival,
  normalizeOfficeArrivalInput,
} from '../lib/officeArrival'
import { toDatetimeLocalValue } from '../lib/formatDate'

type Props = {
  /** Prefill; defaults to now − 5 minutes. */
  initialArrivedAt?: string
  confirmLabel?: string
  title?: string
  lead?: string
  onConfirm: (arrivedAt: string) => void
  onCancel: () => void
}

/** First-open / Calendar prompt for office arrival time. */
export function OfficeArrivalDialog({
  initialArrivedAt,
  confirmLabel = 'Save',
  title = 'Office arrival',
  lead = 'First open today — set when you arrived. Expected leave is arrival + 9 hours (Calendar marker only; no time track).',
  onConfirm,
  onCancel,
}: Props) {
  const [value, setValue] = useState(() =>
    toDatetimeLocalValue(initialArrivedAt ?? defaultOfficeArrival()),
  )
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])

  const canSubmit = Boolean(normalizeOfficeArrivalInput(value))

  const submit = () => {
    const stored = normalizeOfficeArrivalInput(value)
    if (!stored) return
    onConfirm(stored)
  }

  return (
    <div className="modal-backdrop" role="presentation" onClick={onCancel}>
      <form
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="office-arrival-title"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <h2 id="office-arrival-title">{title}</h2>
        <p className="muted small password-dialog-lead">{lead}</p>
        <label>
          <span>Arrival</span>
          <input
            ref={inputRef}
            type="datetime-local"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        </label>
        <div className="modal-actions">
          <button type="button" className="ghost" onClick={onCancel}>
            Not now
          </button>
          <button type="submit" disabled={!canSubmit}>
            {confirmLabel}
          </button>
        </div>
      </form>
    </div>
  )
}
