import { formatLocalDay, parseStoredDate } from './formatDate.ts'

/** Local calendar day YYYY-MM-DD (Tema / Item start + due). */

export function normalizeCalendarDay(
  value: string | null | undefined,
): string | null {
  if (value == null) return null
  const s = String(value).trim()
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10)
  return null
}

/**
 * Local calendar day of a stored instant (not UTC wall-clock).
 * Date-only `YYYY-MM-DD` values are already calendar days.
 */
export function localCalendarDayOf(
  stored: string | null | undefined,
  now = new Date(),
): string {
  if (stored) {
    const trimmed = String(stored).trim()
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed
    const d = parseStoredDate(trimmed)
    if (d) return formatLocalDay(d)
  }
  return formatLocalDay(now)
}

/** Unique start/due days, in that order. */
export function calendarDaysOf(
  startDate: string | null | undefined,
  dueAt: string | null | undefined,
): string[] {
  const days: string[] = []
  const start = normalizeCalendarDay(startDate)
  const due = normalizeCalendarDay(dueAt)
  if (start) days.push(start)
  if (due && due !== start) days.push(due)
  return days
}

export function isOnCalendarDay(
  startDate: string | null | undefined,
  dueAt: string | null | undefined,
  day: string,
): boolean {
  const key = normalizeCalendarDay(day)
  if (!key) return false
  return calendarDaysOf(startDate, dueAt).includes(key)
}

/** Prefill due from a selected Calendar day. Start/end stay auto. */
export function prefillDueFromDay(day: string): {
  due_at: string | null
} {
  return { due_at: normalizeCalendarDay(day) }
}

/**
 * Item due cannot be later than the parent Tema due.
 * Empty due stays empty; missing parent due does not constrain.
 */
export function clampDueToParent(
  due: string | null | undefined,
  parentDue: string | null | undefined,
): string | null {
  const d = normalizeCalendarDay(due)
  if (!d) return null
  const max = normalizeCalendarDay(parentDue)
  if (max && d > max) return max
  return d
}
