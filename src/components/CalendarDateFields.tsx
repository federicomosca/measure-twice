import { useEffect, useRef, useState } from 'react'
import { clampDueToParent } from '../lib/calendarDates'
import { formatDate } from '../lib/formatDate'

type Props = {
  startDate: string | null
  endDate: string | null
  dueAt: string | null
  /** Parent Tema due — item due cannot be later. */
  dueMax?: string | null
  onDueChange: (due_at: string | null) => void
}

export function CalendarDateFields({
  startDate,
  endDate,
  dueAt,
  dueMax = null,
  onDueChange,
}: Props) {
  const max = dueMax || undefined
  const focused = useRef(false)
  const [draft, setDraft] = useState(dueAt ?? '')

  useEffect(() => {
    if (!focused.current) setDraft(dueAt ?? '')
  }, [dueAt])

  const commitDue = (raw: string) => {
    const next = clampDueToParent(raw || null, dueMax)
    setDraft(next ?? '')
    if (next !== (dueAt || null)) onDueChange(next)
  }

  return (
    <>
      <div className="prop-row">
        <div className="prop-key">start</div>
        <div className="prop-val">
          <span className="muted">{formatDate(startDate) || '—'}</span>
        </div>
      </div>
      <div className="prop-row">
        <div className="prop-key">end</div>
        <div className="prop-val">
          <span className="muted">{formatDate(endDate) || '—'}</span>
        </div>
      </div>
      <div className="prop-row tema-due-row">
        <div className="prop-key">due</div>
        <div className="prop-val">
          <input
            type="date"
            value={draft}
            max={max}
            aria-label="Due date"
            onFocus={() => {
              focused.current = true
            }}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => {
              focused.current = false
              commitDue(draft)
            }}
          />
          {dueAt ? (
            <button
              type="button"
              className="linkish tema-due-clear"
              onClick={() => {
                setDraft('')
                onDueChange(null)
              }}
            >
              Clear
            </button>
          ) : null}
        </div>
      </div>
    </>
  )
}
