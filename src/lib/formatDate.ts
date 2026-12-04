/**
 * Display timestamps as year-month-day + time (no ISO `T`).
 * Example: 2026-12-03 21:34
 */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return ''
  const normalized = value.trim().replace(' ', 'T')
  const d = new Date(
    normalized.length === 10 ? `${normalized}T00:00:00` : normalized,
  )
  if (Number.isNaN(d.getTime())) {
    return value.replace('T', ' ').slice(0, 16)
  }
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  const hh = String(d.getHours()).padStart(2, '0')
  const min = String(d.getMinutes()).padStart(2, '0')
  if (/T\d{2}:\d{2}/.test(normalized) || / \d{2}:\d{2}/.test(value)) {
    return `${yyyy}-${mm}-${dd} ${hh}:${min}`
  }
  return `${yyyy}-${mm}-${dd}`
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return ''
  return formatDateTime(value.slice(0, 10))
}

/** Local calendar day YYYY-MM-DD. */
export function formatLocalDay(date = new Date()): string {
  const yyyy = date.getFullYear()
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

/** Default note title = creation timestamp (local). */
export function formatNoteTitleNow(date = new Date()): string {
  const day = formatLocalDay(date)
  const hh = String(date.getHours()).padStart(2, '0')
  const min = String(date.getMinutes()).padStart(2, '0')
  return `${day} ${hh}:${min}`
}

/** Daily Note title (one per calendar day). */
export function formatQuickNoteTitle(date = new Date()): string {
  return `${formatLocalDay(date)} Daily Note`
}

/** Legacy title used before the Daily Note rename. */
export function formatLegacyQuickNoteTitle(date = new Date()): string {
  return `${formatLocalDay(date)} Quick Note`
}

/**
 * Value for `<input type="datetime-local">` from a stored timestamp.
 * Parses the same way as {@link formatDateTime} so the field matches the UI.
 */
export function toDatetimeLocalValue(value: string | null | undefined): string {
  if (!value) return ''
  const normalized = value.trim().replace(' ', 'T')
  const d = new Date(
    normalized.length === 10 ? `${normalized}T00:00:00` : normalized,
  )
  if (Number.isNaN(d.getTime())) return ''
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  const hh = String(d.getHours()).padStart(2, '0')
  const min = String(d.getMinutes()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`
}

/** Store form from a datetime-local input (`YYYY-MM-DDTHH:MM` → `…:00`). */
export function fromDatetimeLocalValue(value: string): string {
  const trimmed = value.trim()
  if (!trimmed) return ''
  const normalized = trimmed.replace(' ', 'T')
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(normalized)) {
    return `${normalized}:00`
  }
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(normalized)) {
    return normalized.slice(0, 19)
  }
  return normalized
}
