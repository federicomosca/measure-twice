import { useMemo } from 'react'
import type { TreeAccount } from '../db/types'
import {
  listTimeEntriesLastDays,
  type TimeEntry,
} from '../db/timeAndActivity'

type Props = {
  tree: TreeAccount[]
  onOpenProject: (projectId: string) => void
  onBack: () => void
}

type ItemLoc = {
  projectId: string
  projectName: string
  accountName: string
  temaId: string | null
  temaTitle: string
}

type Bucket = {
  key: string
  projectId: string
  projectName: string
  accountName: string
  temaTitle: string
  ms: number
}

function buildItemIndex(tree: TreeAccount[]): Map<string, ItemLoc> {
  const map = new Map<string, ItemLoc>()
  for (const account of tree) {
    for (const project of account.projects) {
      for (const tema of project.temi) {
        for (const item of tema.items) {
          map.set(item.id, {
            projectId: project.id,
            projectName: project.name,
            accountName: account.name,
            temaId: tema.id,
            temaTitle: tema.title,
          })
        }
      }
      for (const item of project.looseItems) {
        map.set(item.id, {
          projectId: project.id,
          projectName: project.name,
          accountName: account.name,
          temaId: null,
          temaTitle: 'Quick Items',
        })
      }
    }
  }
  return map
}

function entryMs(entry: TimeEntry, now = Date.now()): number {
  const startRaw = /Z$|[+-]\d{2}:\d{2}$/.test(entry.started_at)
    ? entry.started_at
    : `${entry.started_at}Z`
  const start = Date.parse(startRaw)
  if (!Number.isFinite(start)) return 0
  if (!entry.ended_at) return Math.max(0, now - start)
  const endRaw = /Z$|[+-]\d{2}:\d{2}$/.test(entry.ended_at)
    ? entry.ended_at
    : `${entry.ended_at}Z`
  const end = Date.parse(endRaw)
  if (!Number.isFinite(end) || end < start) return 0
  return end - start
}

function formatDuration(ms: number): string {
  const mins = Math.round(ms / 60000)
  if (mins < 1) return '<1m'
  if (mins < 60) return `${mins}m`
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return m === 0 ? `${h}h` : `${h}h ${m}m`
}

function dayKey(iso: string): string {
  return iso.slice(0, 10)
}

function aggregate(
  entries: TimeEntry[],
  index: Map<string, ItemLoc>,
): Bucket[] {
  const map = new Map<string, Bucket>()
  const now = Date.now()
  for (const entry of entries) {
    const loc = index.get(entry.item_id)
    if (!loc) continue
    const key = `${loc.projectId}::${loc.temaId ?? 'loose'}`
    const prev = map.get(key)
    const ms = entryMs(entry, now)
    if (prev) {
      prev.ms += ms
    } else {
      map.set(key, {
        key,
        projectId: loc.projectId,
        projectName: loc.projectName,
        accountName: loc.accountName,
        temaTitle: loc.temaTitle,
        ms,
      })
    }
  }
  return [...map.values()]
    .filter((b) => b.ms > 0)
    .sort((a, b) => b.ms - a.ms || a.projectName.localeCompare(b.projectName))
}

export function TimelineView({ tree, onOpenProject, onBack }: Props) {
  const index = useMemo(() => buildItemIndex(tree), [tree])
  const timers = useMemo(() => listTimeEntriesLastDays(7), [tree])

  const totals = useMemo(() => aggregate(timers, index), [timers, index])

  const byDay = useMemo(() => {
    const days = new Map<string, TimeEntry[]>()
    for (const entry of timers) {
      const day = dayKey(entry.started_at)
      if (!days.has(day)) days.set(day, [])
      days.get(day)!.push(entry)
    }
    return [...days.entries()]
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([day, entries]) => ({
        day,
        buckets: aggregate(entries, index),
      }))
      .filter((d) => d.buckets.length > 0)
  }, [timers, index])

  return (
    <div className="pane timeline-pane">
      <header className="pane-header">
        <div>
          <button type="button" className="linkish" onClick={onBack}>
            ← Workspace
          </button>
          <h1>Last 7 days</h1>
          <p className="muted small">
            Time spent by project and Tema (not individual items)
          </p>
        </div>
      </header>

      <section className="moc-section" style={{ borderTop: 0, paddingTop: 0, marginTop: 0 }}>
        <h2>Totals</h2>
        {totals.length === 0 ? (
          <p className="empty-hint">
            No timer time in the last 7 days. Start a timer on an item.
          </p>
        ) : (
          <ul className="moc-items flat">
            {totals.map((b) => (
              <li key={b.key}>
                <button type="button" onClick={() => onOpenProject(b.projectId)}>
                  <span className="muted small">{formatDuration(b.ms)}</span>
                  <span className="timeline-bucket">
                    <strong>
                      {b.projectName} · {b.temaTitle}
                    </strong>
                    <span className="muted small">{b.accountName}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {byDay.length > 0 && (
        <section className="moc-section">
          <h2>By day</h2>
          {byDay.map(({ day, buckets }) => (
            <div key={day} className="timeline-day">
              <h3>{day}</h3>
              <ul className="moc-items flat">
                {buckets.map((b) => (
                  <li key={`${day}-${b.key}`}>
                    <button
                      type="button"
                      onClick={() => onOpenProject(b.projectId)}
                    >
                      <span className="muted small">{formatDuration(b.ms)}</span>
                      <span className="timeline-bucket">
                        <strong>
                          {b.projectName} · {b.temaTitle}
                        </strong>
                        <span className="muted small">{b.accountName}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}
    </div>
  )
}
