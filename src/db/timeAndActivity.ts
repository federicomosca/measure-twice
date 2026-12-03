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
  return allRows(
    `SELECT * FROM time_entries WHERE started_at >= :since ORDER BY started_at DESC`,
    { ':since': since },
  ).map(mapTime)
}
