const KEY = 'mtco.notesListFilter.v1'
/** Legacy boolean knowledge-only filter. */
const LEGACY_KNOWLEDGE_KEY = 'mtco.notesKnowledgeFilter.v1'

/**
 * Notes list chip filter:
 * - all — every note
 * - knowledge / question / both — only those kinds
 * - neither — only daily + generic notes (exclude knowledge and question)
 */
export type NotesListFilter =
  | 'all'
  | 'knowledge'
  | 'question'
  | 'both'
  | 'neither'

function parseFilter(raw: string | null): NotesListFilter | null {
  if (
    raw === 'all' ||
    raw === 'knowledge' ||
    raw === 'question' ||
    raw === 'both' ||
    raw === 'neither'
  ) {
    return raw
  }
  return null
}

/** Notes list chip filter (persisted). */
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

export function notesFilterShowsKnowledge(filter: NotesListFilter): boolean {
  return filter === 'knowledge' || filter === 'both'
}

export function notesFilterShowsQuestion(filter: NotesListFilter): boolean {
  return filter === 'question' || filter === 'both'
}

/** Combine knowledge/question chip bits into a filter (both off → all). */
export function notesFilterFromKindBits(
  knowledge: boolean,
  question: boolean,
): NotesListFilter {
  if (knowledge && question) return 'both'
  if (knowledge) return 'knowledge'
  if (question) return 'question'
  return 'all'
}
