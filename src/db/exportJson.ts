import { listTree } from './queries'
import { getDatabase } from './client'

export type WorkspaceExport = {
  exported_at: string
  organization: string
  accounts: ReturnType<typeof listTree>
  time_entries: Array<Record<string, unknown>>
  activity_events: Array<Record<string, unknown>>
}

/** Full local workspace JSON (USB / backup). Never includes secrets. */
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
  const blob = new Blob([content], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
