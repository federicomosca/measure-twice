const KEY = 'mtco.temaNotesOpen.v1'

/** Default open so existing notes stay visible until the user collapses. */
export function loadTemaNotesOpenPref(): boolean {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw === '0' || raw === 'false') return false
    if (raw === '1' || raw === 'true') return true
  } catch {
    /* ignore */
  }
  return true
}

export function saveTemaNotesOpenPref(open: boolean): void {
  try {
    localStorage.setItem(KEY, open ? '1' : '0')
  } catch {
    /* ignore */
  }
}
