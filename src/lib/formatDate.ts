/** Display dates without ISO `T` — Italian-friendly local format. */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return ''
  const normalized = value.trim().replace(' ', 'T')
  const d = new Date(normalized.length === 10 ? `${normalized}T00:00:00` : normalized)
  if (Number.isNaN(d.getTime())) {
    return value.replace('T', ' ').slice(0, 16)
  }
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const yyyy = d.getFullYear()
  const hh = String(d.getHours()).padStart(2, '0')
  const min = String(d.getMinutes()).padStart(2, '0')
  // Has time component?
  if (/T\d{2}:\d{2}/.test(normalized) || / \d{2}:\d{2}/.test(value)) {
    return `${dd}/${mm}/${yyyy} ${hh}:${min}`
  }
  return `${dd}/${mm}/${yyyy}`
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return ''
  return formatDateTime(value.slice(0, 10))
}
