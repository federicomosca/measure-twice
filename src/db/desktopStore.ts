import { invoke } from '@tauri-apps/api/core'

/** True when running inside the Tauri desktop shell. */
export function isDesktopApp(): boolean {
  return (
    typeof window !== 'undefined' &&
    ('__TAURI_INTERNALS__' in window || '__TAURI__' in window)
  )
}

export async function loadDesktopDbDump(): Promise<string | null> {
  if (!isDesktopApp()) return null
  try {
    return await invoke<string | null>('load_db_dump')
  } catch (err) {
    console.error('MTCO: failed to load desktop DB dump', err)
    return null
  }
}

export async function saveDesktopDbDump(data: string): Promise<void> {
  if (!isDesktopApp()) return
  try {
    await invoke('save_db_dump', { data })
  } catch (err) {
    console.error('MTCO: failed to save desktop DB dump', err)
  }
}

export async function getDesktopDataDir(): Promise<string | null> {
  if (!isDesktopApp()) return null
  try {
    return await invoke<string>('get_data_dir')
  } catch {
    return null
  }
}
