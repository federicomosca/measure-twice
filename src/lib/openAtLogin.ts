import { isDesktopApp } from '../db/desktopStore'
import { appendCrashLog } from './crashLog'
import { loadOpenAtLoginPref } from './openAtLoginPref'

type TauriInternals = {
  invoke: <T>(
    cmd: string,
    args?: Record<string, unknown>,
    options?: unknown,
  ) => Promise<T>
}

function getInvoke(): TauriInternals['invoke'] | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as { __TAURI_INTERNALS__?: TauriInternals }
  return w.__TAURI_INTERNALS__?.invoke ?? null
}

/** Push the JS preference into the HKCU Run key (Windows login). */
export async function syncDesktopOpenAtLogin(enabled: boolean): Promise<void> {
  if (!isDesktopApp()) return
  const invoke = getInvoke()
  if (!invoke) return
  try {
    await invoke('set_open_at_login', { enable: enabled })
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    void appendCrashLog('WARN', `set_open_at_login: ${msg}`)
  }
}

/** Apply the stored pref to the OS (no-op in the browser). */
export async function applyStoredOpenAtLogin(): Promise<void> {
  await syncDesktopOpenAtLogin(loadOpenAtLoginPref())
}
