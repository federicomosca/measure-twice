import { listTree } from './queries'
import {
  exportDatabaseBase64,
  exportVaultFileContent,
  getDatabase,
  getStorageKey,
} from './client'

export type WorkspaceExport = {
  exported_at: string
  organization: string
  accounts: ReturnType<typeof listTree>
  time_entries: Array<Record<string, unknown>>
  activity_events: Array<Record<string, unknown>>
}

/**
 * Full sql.js dump for Import / USB (same format as AppData workspace vault `.b64`).
 * Prefer this over JSON for restore into the desktop app.
 * When the vault is encrypted, prefer `exportWorkspaceDumpAsync` (ciphertext blob).
 */
export function exportWorkspaceDump(): { filename: string; content: string } {
  const stamp = new Date().toISOString().slice(0, 10)
  return {
    filename: `${getStorageKey()}-${stamp}.b64`,
    content: exportDatabaseBase64(),
  }
}

/** Export plaintext `.b64` or encrypted `.mtcoenc.json` depending on vault crypto. */
export async function exportWorkspaceDumpAsync(): Promise<{
  filename: string
  content: string
}> {
  return exportVaultFileContent()
}

/** Readable workspace JSON (inspection / USB). Not accepted by Import — use .b64 dump. */
export function exportWorkspaceAsJson(): { filename: string; content: string } {
  const db = getDatabase()
  const timeEntries: Array<Record<string, unknown>> = []
  const activity: Array<Record<string, unknown>> = []

  try {
    const te = db.prepare('SELECT * FROM time_entries ORDER BY started_at DESC')
    while (te.step()) timeEntries.push(te.getAsObject())
    te.free()
  } catch {
    /* table may be missing on ancient dumps */
  }

  try {
    const ae = db.prepare('SELECT * FROM activity_events ORDER BY at DESC')
    while (ae.step()) activity.push(ae.getAsObject())
    ae.free()
  } catch {
    /* ignore */
  }

  const payload: WorkspaceExport = {
    exported_at: new Date().toISOString(),
    organization: 'Bluarancio S.p.A.',
    accounts: listTree(),
    time_entries: timeEntries,
    activity_events: activity,
  }

  const stamp = new Date().toISOString().slice(0, 10)
  return {
    filename: `mtco-workspace-${stamp}.json`,
    content: JSON.stringify(payload, null, 2),
  }
}

export function downloadJsonFile(filename: string, content: string): void {
  const mime = filename.endsWith('.b64')
    ? 'text/plain;charset=utf-8'
    : 'application/json;charset=utf-8'
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
