const KEY = 'mtco.spellcheck.v1'

/** Default off — Italian notes get false positives from English dictionaries. */
export function loadSpellcheckPref(): boolean {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw === '1' || raw === 'true') return true
    if (raw === '0' || raw === 'false') return false
  } catch {
    /* ignore */
  }
  return false
}

export function saveSpellcheckPref(enabled: boolean): void {
  try {
    localStorage.setItem(KEY, enabled ? '1' : '0')
  } catch {
    /* ignore */
  }
}
