import {
  formatLocalDay,
  fromDatetimeLocalValue,
  toDatetimeLocalValue,
} from './formatDate'

/** Local wall-clock ISO `YYYY-MM-DDTHH:MM:SS` (no Z). */
export function localDateTimeIso(date = new Date()): string {
  const yyyy = date.getFullYear()
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  const hh = String(date.getHours()).padStart(2, '0')
  const min = String(date.getMinutes()).padStart(2, '0')
  const ss = String(date.getSeconds()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}T${hh}:${min}:${ss}`
}

/** Default office arrival = now − 5 minutes (local). */
export function defaultOfficeArrival(date = new Date()): string {
  return localDateTimeIso(new Date(date.getTime() - 5 * 60 * 1000))
}

function parseLocalDateTime(value: string): Date | null {
  const normalized = value.trim().replace(' ', 'T')
  const d = new Date(
    normalized.length === 10 ? `${normalized}T00:00:00` : normalized,
  )
  return Number.isNaN(d.getTime()) ? null : d
}

/** Expected leave = arrival + 9 hours (local wall clock). */
export function expectedLeaveAt(arrivedAt: string): string {
  const d = parseLocalDateTime(arrivedAt)
  if (!d) return arrivedAt
  d.setHours(d.getHours() + 9)
  return localDateTimeIso(d)
}

/** Calendar day (YYYY-MM-DD) for a stored local datetime. */
export function dayOfLocalDateTime(value: string): string {
  const d = parseLocalDateTime(value)
  return d ? formatLocalDay(d) : value.slice(0, 10)
}

/** HH:MM for calendar markers. */
export function formatClock(value: string): string {
  const local = toDatetimeLocalValue(value)
  return local.length >= 16 ? local.slice(11, 16) : value.slice(11, 16)
}

/** Normalize datetime-local (or stored) input to vault form. */
export function normalizeOfficeArrivalInput(value: string): string {
  const stored = fromDatetimeLocalValue(value)
  if (!stored) return ''
  return stored.length === 19 ? stored : `${stored.slice(0, 16)}:00`
}
