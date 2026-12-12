const KEY = 'mtco.officeArrivalPrompt.v1'

/**
 * When on, first open of a weekday can prompt for office arrival.
 * When off, the prompt is never shown (Calendar can still set arrivals).
 * Default off (unset / missing key → disabled).
 */
export function loadOfficeArrivalPromptPref(): boolean {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw === '0' || raw === 'false') return false
    if (raw === '1' || raw === 'true') return true
  } catch {
    /* ignore */
  }
  return false
}

export function saveOfficeArrivalPromptPref(enabled: boolean): void {
  try {
    localStorage.setItem(KEY, enabled ? '1' : '0')
  } catch {
    /* ignore */
  }
}
