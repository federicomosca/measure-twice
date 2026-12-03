export type Frontmatter = Record<string, unknown>

/** Minimal YAML-ish frontmatter parser for Obsidian notes. */
export function parseFrontmatter(raw: string): { data: Frontmatter; body: string } {
  const text = raw.replace(/^\uFEFF/, '')
  if (!text.startsWith('---')) return { data: {}, body: text }
  const end = text.indexOf('\n---', 3)
  if (end < 0) return { data: {}, body: text }
  const block = text.slice(3, end).replace(/^\n/, '')
  const body = text.slice(end + 4).replace(/^\n/, '')
  const data: Frontmatter = {}
  const lines = block.split('\n')
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    const m = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/)
    if (!m) {
      i += 1
      continue
    }
    const key = m[1]
    let val = m[2].trim()
    if (val === '' || val === '|' || val === '>') {
      // list or nested
      const list: string[] = []
      i += 1
      while (i < lines.length && /^\s+-\s+/.test(lines[i])) {
        list.push(lines[i].replace(/^\s+-\s+/, '').replace(/^["']|["']$/g, ''))
        i += 1
      }
      data[key] = list
      continue
    }
    if (val.startsWith('[') && val.endsWith(']')) {
      data[key] = val
        .slice(1, -1)
        .split(',')
        .map((s) => s.trim().replace(/^["']|["']$/g, ''))
        .filter(Boolean)
    } else if (val === 'true' || val === 'false') {
      data[key] = val === 'true'
    } else {
      data[key] = val.replace(/^["']|["']$/g, '')
    }
    i += 1
  }
  return { data, body }
}

export function wikiTarget(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const m = value.match(/\[\[([^\]|#]+)/)
  return m ? m[1].trim() : value.trim() || null
}

export function asString(value: unknown): string {
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  return ''
}

export function asBool(value: unknown): boolean {
  return value === true || value === 'true'
}

export function tagList(data: Frontmatter): string[] {
  const tags = data.tags
  if (Array.isArray(tags)) {
    return tags.map((t) => String(t).replace(/^#/, '').trim().toLowerCase())
  }
  if (typeof tags === 'string') {
    return tags
      .split(/[\s,]+/)
      .map((t) => t.replace(/^#/, '').trim().toLowerCase())
      .filter(Boolean)
  }
  return []
}
