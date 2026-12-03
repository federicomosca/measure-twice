import { useMemo } from 'react'
import { formatDateTime } from '../lib/formatDate'
import type { TreeAccount } from '../db/types'
import {
  listActivityLastDays,
  listTimeEntriesLastDays,
  type ActivityEvent,
  type TimeEntry,
} from '../db/timeAndActivity'

type Props = {
  tree: TreeAccount[]
  onOpenItem: (id: string) => void
  onBack: () => void
}

function itemTitle(tree: TreeAccount[], id: string | null): string {
  if (!id) return '—'
  for (const a of tree) {
    for (const p of a.projects) {
      for (const t of p.temi) {
        const hit = t.items.find((i) => i.id === id)
        if (hit) return hit.title
      }
      const loose = p.looseItems.find((i) => i.id === id)
      if (loose) return loose.title
    }
  }
  return id.slice(0, 8)
}

function durationLabel(entry: TimeEntry): string {
  if (!entry.ended_at) return 'running'
  const ms = new Date(entry.ended_at).getTime() - new Date(entry.started_at).getTime()
  if (!Number.isFinite(ms) || ms < 0) return '—'
  const mins = Math.round(ms / 60000)
  if (mins < 60) return `${mins}m`
  const h = Math.floor(mins / 60)
  return `${h}h ${mins % 60}m`
}

function kindLabel(kind: string): string {
  if (kind === 'timer_start') return 'Timer started'
  if (kind === 'timer_stop') return 'Timer stopped'
  if (kind === 'status_changed') return 'Status changed'
  if (kind === 'item_created') return 'Item created'
  return kind
}

export function TimelineView({ tree, onOpenItem, onBack }: Props) {
  const activity = useMemo(() => listActivityLastDays(7), [tree])
  const timers = useMemo(() => listTimeEntriesLastDays(7), [tree])

  const byDay = useMemo(() => {
    const map = new Map<string, ActivityEvent[]>()
    for (const ev of activity) {
      const day = ev.at.slice(0, 10)
      if (!map.has(day)) map.set(day, [])
      map.get(day)!.push(ev)
    }
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]))
  }, [activity])

  return (
    <div className="pane timeline-pane">
      <header className="pane-header">
        <div>
          <button type="button" className="linkish" onClick={onBack}>
            ← Workspace
          </button>
          <h1>Last 7 days</h1>
          <p className="muted small">Activity and timers</p>
        </div>
      </header>

      <section className="moc-section">
        <h2>Timers</h2>
        {timers.length === 0 ? (
          <p className="empty-hint">No timer sessions in the last 7 days.</p>
        ) : (
          <ul className="moc-items flat">
            {timers.map((t) => (
              <li key={t.id}>
                <button type="button" onClick={() => onOpenItem(t.item_id)}>
                  <span className="muted small">{durationLabel(t)}</span>
                  {itemTitle(tree, t.item_id)}
                  <span className="muted small">{formatDateTime(t.started_at)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="moc-section">
        <h2>Activity</h2>
        {byDay.length === 0 ? (
          <p className="empty-hint">No activity logged yet. Start a timer on an item.</p>
        ) : (
          byDay.map(([day, events]) => (
            <div key={day} className="timeline-day">
              <h3>{day}</h3>
              <ul className="moc-items flat">
                {events.map((ev) => (
                  <li key={ev.id}>
                    <button
                      type="button"
                      disabled={!ev.item_id}
                      onClick={() => ev.item_id && onOpenItem(ev.item_id)}
                    >
                      <span className="muted small">{formatDateTime(ev.at)}</span>
                      {kindLabel(ev.kind)}
                      {ev.item_id ? ` · ${itemTitle(tree, ev.item_id)}` : ''}
                      {ev.detail ? ` — ${ev.detail}` : ''}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </section>
    </div>
  )
}
