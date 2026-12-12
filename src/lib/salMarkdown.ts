/** Parse Obsidian SAL markdown (frontmatter + ## project sections). */

export type SalSectionFlags = {
  hot: boolean
  think: boolean
  developments: boolean
  uat: boolean
  in_production: boolean
}

export type SalSection = {
  heading: string
  notes: string
  flags: SalSectionFlags
}

export type ParsedSalDoc = {
  day: string | null
  body: string
  sections: SalSection[]
}

const EMPTY_FLAGS: SalSectionFlags = {
  hot: false,
  think: false,
  developments: false,
  uat: false,
  in_production: false,
}

function stripFrontmatter(raw: string): { meta: Record<string, string>; body: string } {
  const text = raw.replace(/^\uFEFF/, '')
  if (!text.startsWith('---')) {
    return { meta: {}, body: text.trim() }
  }
  const end = text.indexOf('\n---', 3)
  if (end < 0) return { meta: {}, body: text.trim() }
  const yaml = text.slice(3, end).trim()
  const body = text.slice(end + 4).replace(/^\n+/, '').trim()
  const meta: Record<string, string> = {}
  for (const line of yaml.split('\n')) {
    const m = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/)
    if (!m) continue
    meta[m[1]] = m[2].replace(/^["']|["']$/g, '').trim()
  }
  return { meta, body }
}

function parseFlags(block: string): { flags: SalSectionFlags; notes: string } {
  const flags = { ...EMPTY_FLAGS }
  const noteLines: string[] = []
  for (const line of block.split('\n')) {
    const check = line.match(/^\s*-\s*\[([ xX])\]\s*\*\*([^*]+)\*\*/)
    if (check) {
      const on = check[1].toLowerCase() === 'x'
      const key = check[2].trim().toUpperCase()
      if (key === 'HOT') flags.hot = on
      else if (key === 'THINK' || key === 'PENSARE' || key === 'ANALISI')
        flags.think = on
      else if (key === 'SVILUPPI' || key === 'SVILUPPO' || key === 'DEV')
        flags.developments = on
      else if (key === 'UAT' || key === 'COLLAUDO') flags.uat = on
      else if (
        key === 'IN ESERCIZIO' ||
        key === 'IN PRODUZIONE' ||
        key === 'PRODUZIONE' ||
        key === 'PROD'
      ) {
        flags.in_production = on
      }
      // Legacy CLOSED/CHIUSO/COMPLETA ignored (use archive / online instead).
      continue
    }
    noteLines.push(line)
  }
  const notes = noteLines.join('\n').trim()
  return { flags, notes }
}

/** Split SAL markdown into day + per-project sections. */
export function parseSalMarkdown(raw: string): ParsedSalDoc {
  const { meta, body } = stripFrontmatter(raw)
  const dayMatch = (meta.created_at || '').match(/(\d{4}-\d{2}-\d{2})/)
  const day = dayMatch ? dayMatch[1] : null

  const sections: SalSection[] = []
  const parts = body.split(/^##\s+/m)
  // parts[0] is preamble before first ##
  for (const part of parts.slice(1)) {
    const nl = part.indexOf('\n')
    const heading = (nl < 0 ? part : part.slice(0, nl)).trim()
    const rest = nl < 0 ? '' : part.slice(nl + 1)
    if (!heading) continue
    const { flags, notes } = parseFlags(rest)
    sections.push({ heading, notes, flags })
  }

  return { day, body, sections }
}

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

const HEADING_ALIASES: Record<string, string> = {
  'coldiretti portale del dipendente': 'coldiretti scrivania del dipendente',
}

/**
 * Match a SAL section heading like "Coldiretti - CAA" to a project id.
 */
export function matchProjectIdForSalHeading(
  heading: string,
  projects: Array<{ id: string; name: string }>,
): string | null {
  const key = HEADING_ALIASES[norm(heading)] ?? norm(heading)
  for (const p of projects) {
    if (norm(p.name) === key) return p.id
  }
  // Allow heading without account prefix if unique
  const tail = key.includes(' ') ? key.split(' ').slice(1).join(' ') : key
  const tailHits = projects.filter((p) => {
    const n = norm(p.name)
    return n === key || n.endsWith(` ${tail}`) || n.includes(key)
  })
  if (tailHits.length === 1) return tailHits[0].id
  return null
}
