const KEY = 'mtco.notesKnowledgeFilter.v1'

/** When true, Notes list shows only `kind === 'knowledge'`. */
export function loadNotesKnowledgeFilterPref(): boolean {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw === '1' || raw === 'true') return true
    if (raw === '0' || raw === 'false') return false
  } catch {
    /* ignore */
  }
  return false
}

export function saveNotesKnowledgeFilterPref(onlyKnowledge: boolean): void {
  try {
    localStorage.setItem(KEY, onlyKnowledge ? '1' : '0')
  } catch {
    /* ignore */
  }
}
