const KEY = 'mtco.openAtLogin.v1'
const EVENT = 'mtco-open-at-login-change'

export const OPEN_AT_LOGIN_CHANGE_EVENT = EVENT

/**
 * Open Measure Twice when Windows starts (current-user login).
 * Default off unless this pref was already saved.
 */
export function loadOpenAtLoginPref(): boolean {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw === '1' || raw === 'true') return true
    if (raw === '0' || raw === 'false') return false
  } catch {
    /* ignore */
  }
  return false
}

export function saveOpenAtLoginPref(enabled: boolean): void {
  try {
    localStorage.setItem(KEY, enabled ? '1' : '0')
  } catch {
    /* ignore */
  }
}
