/** Local calendar day YYYY-MM-DD (Tema / Item start + due). */

export function normalizeCalendarDay(
  value: string | null | undefined,
): string | null {
  if (value == null) return null
  const s = String(value).trim()
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10)
  return null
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

/** Prefill both calendar dates from a selected day. */
export function prefillDatesFromDay(day: string): {
  start_date: string | null
  due_at: string | null
} {
  const d = normalizeCalendarDay(day)
  return { start_date: d, due_at: d }
}
