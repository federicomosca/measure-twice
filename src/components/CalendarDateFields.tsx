import { useEffect, useRef, useState } from 'react'
import {
  clampDueToParent,
  combineDue,
  dueTimePart,
  formatCalendarDateTime,
  normalizeCalendarDay,
  storedDueHasTime,
} from '../lib/calendarDates'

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
  const maxDay = normalizeCalendarDay(dueMax) || undefined
  const focused = useRef(false)
  const [draftDay, setDraftDay] = useState(normalizeCalendarDay(dueAt) ?? '')
  const [withTime, setWithTime] = useState(storedDueHasTime(dueAt))
  const [draftTime, setDraftTime] = useState(dueTimePart(dueAt))

  useEffect(() => {
    if (focused.current) return
    setDraftDay(normalizeCalendarDay(dueAt) ?? '')
    setWithTime(storedDueHasTime(dueAt))
    setDraftTime(dueTimePart(dueAt))
  }, [dueAt])

  const commitDue = (day: string, time: string, includeTime: boolean) => {
    const next = clampDueToParent(combineDue(day || null, time, includeTime), dueMax)
    setDraftDay(normalizeCalendarDay(next) ?? '')
    setDraftTime(dueTimePart(next))
    if (next !== (dueAt || null)) onDueChange(next)
  }

  return (
    <>
      <div className="prop-row">
        <div className="prop-key">start</div>
        <div className="prop-val">
          <span className="muted">{formatCalendarDateTime(startDate) || '—'}</span>
        </div>
      </div>
      <div className="prop-row">
        <div className="prop-key">end</div>
        <div className="prop-val">
          <span className="muted">{formatCalendarDateTime(endDate) || '—'}</span>
        </div>
      </div>
      <div className="prop-row tema-due-row">
        <div className="prop-key">due</div>
        <div className="prop-val">
          <input
            type="date"
            value={draftDay}
            max={maxDay}
            aria-label="Due date"
            onFocus={() => {
              focused.current = true
            }}
            onChange={(e) => {
              const day = e.target.value
              setDraftDay(day)
              commitDue(day, draftTime, withTime)
            }}
            onBlur={() => {
              focused.current = false
              commitDue(draftDay, draftTime, withTime)
            }}
          />
          <label className="due-time-toggle">
            <input
              type="checkbox"
              checked={withTime}
              aria-label="Include due time"
              onChange={(e) => {
                const next = e.target.checked
                setWithTime(next)
                if (draftDay) commitDue(draftDay, draftTime, next)
              }}
            />
            time
          </label>
          {withTime ? (
            <input
              type="time"
              value={draftTime}
              aria-label="Due time"
              onFocus={() => {
                focused.current = true
              }}
              onChange={(e) => {
                const time = e.target.value
                setDraftTime(time)
                commitDue(draftDay, time, true)
              }}
              onBlur={() => {
                focused.current = false
                commitDue(draftDay, draftTime, true)
              }}
            />
          ) : null}
          {dueAt ? (
            <button
              type="button"
              className="linkish tema-due-clear"
              onClick={() => {
                setDraftDay('')
                setDraftTime('00:00')
                setWithTime(false)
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
