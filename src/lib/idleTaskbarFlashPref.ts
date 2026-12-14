const KEY = 'mtco.idleTaskbarFlash.v1'
const EVENT = 'mtco-idle-taskbar-flash-change'

export const IDLE_TASKBAR_FLASH_CHANGE_EVENT = EVENT

/**
 * Flash the Windows taskbar after 23 minutes with no running timer.
 * Default on (matches the existing hidden nudge).
 */
export function loadIdleTaskbarFlashPref(): boolean {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw === '0' || raw === 'false') return false
    if (raw === '1' || raw === 'true') return true
  } catch {
    /* ignore */
  }
  return true
}

export function saveIdleTaskbarFlashPref(enabled: boolean): void {
  try {
    localStorage.setItem(KEY, enabled ? '1' : '0')
  } catch {
    /* ignore */
  }
}
