import type { BindParams, SqlValue } from 'sql.js'
import { v4 as uuid } from 'uuid'
import { getDatabase, persistDatabase } from './client'

export type TimeEntry = {
  id: string
  item_id: string
  started_at: string
  ended_at: string | null
  note: string
}

export type ActivityEvent = {
  id: string
  at: string
  kind: string
  item_id: string | null
  detail: string
}

function allRows(sql: string, params: BindParams = {}): Record<string, SqlValue>[] {
  const db = getDatabase()
  const stmt = db.prepare(sql)
  stmt.bind(params)
  const rows: Record<string, SqlValue>[] = []
  while (stmt.step()) rows.push(stmt.getAsObject())
  stmt.free()
  return rows
}

function mapTime(r: Record<string, SqlValue>): TimeEntry {
  return {
    id: String(r.id),
    item_id: String(r.item_id),
    started_at: String(r.started_at),
    ended_at: r.ended_at == null ? null : String(r.ended_at),
    note: String(r.note ?? ''),
  }
}

function mapActivity(r: Record<string, SqlValue>): ActivityEvent {
  return {
    id: String(r.id),
    at: String(r.at),
    kind: String(r.kind),
    item_id: r.item_id == null ? null : String(r.item_id),
    detail: String(r.detail ?? ''),
  }
}

function nowIso(): string {
  return new Date().toISOString().slice(0, 19)
}

export function logActivity(kind: string, itemId: string | null, detail = ''): void {
  const db = getDatabase()
  db.run(
    `INSERT INTO activity_events (id, at, kind, item_id, detail)
     VALUES (:id, :at, :kind, :item_id, :detail)`,
    {
      ':id': uuid(),
      ':at': nowIso(),
      ':kind': kind,
      ':item_id': itemId,
      ':detail': detail,
    },
  )
  persistDatabase()
}

export function listActivitySince(isoDate: string): ActivityEvent[] {
  return allRows(
    `SELECT * FROM activity_events WHERE at >= :since ORDER BY at DESC`,
    { ':since': isoDate },
  ).map(mapActivity)
}

export function listActivityLastDays(days: number): ActivityEvent[] {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return listActivitySince(d.toISOString().slice(0, 19))
}

export function getRunningTimer(itemId: string): TimeEntry | null {
  const rows = allRows(
    `SELECT * FROM time_entries WHERE item_id = :item_id AND ended_at IS NULL
     ORDER BY started_at DESC LIMIT 1`,
    { ':item_id': itemId },
  )
  return rows[0] ? mapTime(rows[0]) : null
}

export function getAnyRunningTimer(): TimeEntry | null {
  const rows = allRows(
    `SELECT * FROM time_entries WHERE ended_at IS NULL ORDER BY started_at DESC LIMIT 1`,
  )
  return rows[0] ? mapTime(rows[0]) : null
}

export function startTimer(itemId: string, note = ''): TimeEntry {
  const running = getAnyRunningTimer()
  if (running) stopTimer(running.id)
  const id = uuid()
  const started = nowIso()
  const db = getDatabase()
  db.run(
    `INSERT INTO time_entries (id, item_id, started_at, ended_at, note)
     VALUES (:id, :item_id, :started_at, NULL, :note)`,
    { ':id': id, ':item_id': itemId, ':started_at': started, ':note': note },
  )
  logActivity('timer_start', itemId, note)
  persistDatabase()
  return {
    id,
    item_id: itemId,
    started_at: started,
    ended_at: null,
    note,
  }
}

export function stopTimer(entryId: string): TimeEntry | null {
  const rows = allRows(`SELECT * FROM time_entries WHERE id = :id`, { ':id': entryId })
  if (!rows[0]) return null
  const ended = nowIso()
  const db = getDatabase()
  db.run(`UPDATE time_entries SET ended_at = :ended_at WHERE id = :id`, {
    ':ended_at': ended,
    ':id': entryId,
  })
  const itemId = String(rows[0].item_id)
  logActivity('timer_stop', itemId, '')
  persistDatabase()
  return mapTime({ ...rows[0], ended_at: ended })
}

export function deleteTimeEntry(entryId: string): boolean {
  const rows = allRows(`SELECT * FROM time_entries WHERE id = :id`, { ':id': entryId })
  if (!rows[0]) return false
  const itemId = String(rows[0].item_id)
  const db = getDatabase()
  db.run(`DELETE FROM time_entries WHERE id = :id`, { ':id': entryId })
  logActivity('timer_delete', itemId, '')
  persistDatabase()
  return true
}

export function updateTimeEntry(
  entryId: string,
  patch: { started_at: string; ended_at: string | null },
): TimeEntry | null {
  const rows = allRows(`SELECT * FROM time_entries WHERE id = :id`, { ':id': entryId })
  if (!rows[0]) return null
  const started = patch.started_at.trim()
  if (!started) return null
  const ended =
    patch.ended_at == null || patch.ended_at.trim() === ''
      ? null
      : patch.ended_at.trim()
  if (ended) {
    const startMs = parseEntryMs(started)
    const endMs = parseEntryMs(ended)
    if (endMs < startMs) return null
  }
  const db = getDatabase()
  db.run(
    `UPDATE time_entries SET started_at = :started_at, ended_at = :ended_at WHERE id = :id`,
    {
      ':started_at': started,
      ':ended_at': ended,
      ':id': entryId,
    },
  )
  const itemId = String(rows[0].item_id)
  logActivity('timer_edit', itemId, '')
  persistDatabase()
  return mapTime({
    ...rows[0],
    started_at: started,
    ended_at: ended,
  })
}

/** Manual backfill entry (start/end required; duration derived from them). */
export function createTimeEntry(
  itemId: string,
  fields: { started_at: string; ended_at: string; note?: string },
): TimeEntry | null {
  const started = fields.started_at.trim()
  const ended = fields.ended_at.trim()
  if (!started || !ended) return null
  const startMs = parseEntryMs(started)
  const endMs = parseEntryMs(ended)
  if (endMs < startMs) return null
  const id = uuid()
  const note = fields.note ?? ''
  const db = getDatabase()
  db.run(
    `INSERT INTO time_entries (id, item_id, started_at, ended_at, note)
     VALUES (:id, :item_id, :started_at, :ended_at, :note)`,
    {
      ':id': id,
      ':item_id': itemId,
      ':started_at': started,
      ':ended_at': ended,
      ':note': note,
    },
  )
  logActivity('timer_add', itemId, note)
  persistDatabase()
  return {
    id,
    item_id: itemId,
    started_at: started,
    ended_at: ended,
    note,
  }
}

export function listTimeEntriesForItem(itemId: string): TimeEntry[] {
  return allRows(
    `SELECT * FROM time_entries WHERE item_id = :item_id ORDER BY started_at DESC`,
    { ':item_id': itemId },
  ).map(mapTime)
}

export function listTimeEntriesLastDays(days: number): TimeEntry[] {
  const d = new Date()
  d.setDate(d.getDate() - days)
  const since = d.toISOString().slice(0, 19)
  return listTimeEntriesInRange(since, null)
}

/**
 * Time entries with started_at in [fromInclusive, toExclusive).
 * Pass null for toExclusive to leave the upper bound open.
 */
export function listTimeEntriesInRange(
  fromInclusive: string,
  toExclusive: string | null,
): TimeEntry[] {
  if (toExclusive) {
    return allRows(
      `SELECT * FROM time_entries
       WHERE started_at >= :from AND started_at < :to
       ORDER BY started_at DESC`,
      { ':from': fromInclusive, ':to': toExclusive },
    ).map(mapTime)
  }
  return allRows(
    `SELECT * FROM time_entries WHERE started_at >= :from ORDER BY started_at DESC`,
    { ':from': fromInclusive },
  ).map(mapTime)
}

function parseEntryMs(iso: string): number {
  const withZ = /Z$|[+-]\d{2}:?\d{2}$/.test(iso) ? iso : `${iso}Z`
  const t = Date.parse(withZ)
  return Number.isFinite(t) ? t : Date.now()
}

/** Duration of one timer entry (running timers count until now). */
export function timeEntryMs(entry: TimeEntry, now = Date.now()): number {
  const start = parseEntryMs(entry.started_at)
  const end = entry.ended_at ? parseEntryMs(entry.ended_at) : now
  return Math.max(0, end - start)
}

export function formatTrackedDuration(ms: number): string {
  const mins = Math.round(ms / 60000)
  if (mins < 1) return ms > 0 ? '<1m' : '0m'
  if (mins < 60) return `${mins}m`
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return m === 0 ? `${h}h` : `${h}h ${m}m`
}

/** Sum tracked time for the given item ids (all history). */
export function sumTrackedMsForItems(itemIds: string[], now = Date.now()): number {
  if (itemIds.length === 0) return 0
  const idSet = new Set(itemIds)
  const rows = allRows(`SELECT * FROM time_entries`).map(mapTime)
  let total = 0
  for (const entry of rows) {
    if (!idSet.has(entry.item_id)) continue
    total += timeEntryMs(entry, now)
  }
  return total
}

export function sumTrackedMsForTema(temaId: string): number {
  const ids = allRows(`SELECT id FROM items WHERE tema_id = :tid`, {
    ':tid': temaId,
  }).map((r) => String(r.id))
  return sumTrackedMsForItems(ids)
}

export function sumTrackedMsForProject(projectId: string): number {
  const ids = allRows(`SELECT id FROM items WHERE project_id = :pid`, {
    ':pid': projectId,
  }).map((r) => String(r.id))
  return sumTrackedMsForItems(ids)
}

export function sumTrackedMsForAccount(accountId: string): number {
  const ids = allRows(
    `SELECT i.id FROM items i
     JOIN projects p ON p.id = i.project_id
     WHERE p.account_id = :aid`,
    { ':aid': accountId },
  ).map((r) => String(r.id))
  return sumTrackedMsForItems(ids)
}
