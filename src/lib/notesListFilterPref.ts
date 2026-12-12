const KEY = 'mtco.notesListFilter.v1'
/** Legacy boolean knowledge-only filter. */
const LEGACY_KNOWLEDGE_KEY = 'mtco.notesKnowledgeFilter.v1'

export type NotesListFilter = 'all' | 'knowledge' | 'question'

function parseFilter(raw: string | null): NotesListFilter | null {
  if (raw === 'all' || raw === 'knowledge' || raw === 'question') return raw
  return null
}

/** Notes list chip filter: all | knowledge-only | question-only. */
export function loadNotesListFilterPref(): NotesListFilter {
  try {
    const next = parseFilter(localStorage.getItem(KEY))
    if (next) return next
    const legacy = localStorage.getItem(LEGACY_KNOWLEDGE_KEY)
    if (legacy === '1' || legacy === 'true') return 'knowledge'
  } catch {
    /* ignore */
  }
  return 'all'
}

export function saveNotesListFilterPref(filter: NotesListFilter): void {
  try {
    localStorage.setItem(KEY, filter)
  } catch {
    /* ignore */
  }
}
