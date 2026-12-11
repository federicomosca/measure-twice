const KEY = 'mtco.openOnCreate.v1'

/**
 * When on, creating an account/project/tema/item/note opens that record’s page.
 * When off, stay on the current view. Default on (preserves prior behavior).
 */
export function loadOpenOnCreatePref(): boolean {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw === '1' || raw === 'true') return true
    if (raw === '0' || raw === 'false') return false
  } catch {
    /* ignore */
  }
  return true
}

export function saveOpenOnCreatePref(enabled: boolean): void {
  try {
    localStorage.setItem(KEY, enabled ? '1' : '0')
  } catch {
    /* ignore */
  }
}
