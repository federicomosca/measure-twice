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

/** Daily Quick Note title (one per calendar day). */
export function formatQuickNoteTitle(date = new Date()): string {
  return `${formatLocalDay(date)} Quick Note`
}
