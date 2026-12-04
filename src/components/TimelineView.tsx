import { useMemo, useState } from 'react'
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

type TimelineMode = 'project' | 'tema' | 'day'

type ItemLoc = {
  projectId: string
  projectName: string
  accountName: string
  temaId: string | null
  temaTitle: string
}

type TemaBucket = {
  key: string
  projectId: string
  projectName: string
  accountName: string
  temaTitle: string
  ms: number
  /** Distinct calendar days (from started_at) with activity. */
  days: number
}

type ProjectBucket = {
  projectId: string
  projectName: string
  accountName: string
  ms: number
  days: number
}

const MODES: { id: TimelineMode; label: string }[] = [
  { id: 'project', label: 'By project' },
  { id: 'tema', label: 'By Tema' },
  { id: 'day', label: 'By day' },
]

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

function formatDays(n: number): string {
  return n === 1 ? '1 day' : `${n} days`
}

function dayKey(iso: string): string {
  return iso.slice(0, 10)
}

function aggregateTema(
  entries: TimeEntry[],
  index: Map<string, ItemLoc>,
): TemaBucket[] {
  const map = new Map<
    string,
    Omit<TemaBucket, 'days'> & { daySet: Set<string> }
  >()
  const now = Date.now()
  for (const entry of entries) {
    const loc = index.get(entry.item_id)
    if (!loc) continue
    const key = `${loc.projectId}::${loc.temaId ?? 'loose'}`
    const ms = entryMs(entry, now)
    if (ms <= 0) continue
    const day = dayKey(entry.started_at)
    const prev = map.get(key)
    if (prev) {
      prev.ms += ms
      prev.daySet.add(day)
    } else {
      map.set(key, {
        key,
        projectId: loc.projectId,
        projectName: loc.projectName,
        accountName: loc.accountName,
        temaTitle: loc.temaTitle,
        ms,
        daySet: new Set([day]),
      })
    }
  }
  return [...map.values()]
    .map(({ daySet, ...rest }) => ({ ...rest, days: daySet.size }))
    .sort((a, b) => b.ms - a.ms || a.projectName.localeCompare(b.projectName))
}

function aggregateProject(
  entries: TimeEntry[],
  index: Map<string, ItemLoc>,
): ProjectBucket[] {
  const map = new Map<
    string,
    Omit<ProjectBucket, 'days'> & { daySet: Set<string> }
  >()
  const now = Date.now()
  for (const entry of entries) {
    const loc = index.get(entry.item_id)
    if (!loc) continue
    const ms = entryMs(entry, now)
    if (ms <= 0) continue
    const day = dayKey(entry.started_at)
    const prev = map.get(loc.projectId)
    if (prev) {
      prev.ms += ms
      prev.daySet.add(day)
    } else {
      map.set(loc.projectId, {
        projectId: loc.projectId,
        projectName: loc.projectName,
        accountName: loc.accountName,
        ms,
        daySet: new Set([day]),
      })
    }
  }
  return [...map.values()]
    .map(({ daySet, ...rest }) => ({ ...rest, days: daySet.size }))
    .sort(
      (a, b) =>
        b.days - a.days ||
        b.ms - a.ms ||
        a.projectName.localeCompare(b.projectName),
    )
}

export function TimelineView({ tree, onOpenProject, onBack }: Props) {
  const [mode, setMode] = useState<TimelineMode>('project')
  const index = useMemo(() => buildItemIndex(tree), [tree])
  const timers = useMemo(() => listTimeEntriesLastDays(7), [tree])

  const byTema = useMemo(() => aggregateTema(timers, index), [timers, index])
  const byProject = useMemo(
    () => aggregateProject(timers, index),
    [timers, index],
  )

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
        buckets: aggregateTema(entries, index),
      }))
      .filter((d) => d.buckets.length > 0)
  }, [timers, index])

  const empty = (
    <p className="empty-hint">
      No timer time in the last 7 days. Start a timer on an item.
    </p>
  )

  return (
    <div className="pane timeline-pane">
      <header className="pane-header">
        <div>
          <button type="button" className="linkish" onClick={onBack}>
            ← Workspace
          </button>
          <h1>Last 7 days</h1>
          <p className="muted small">
            Duration and days worked — pick a view
          </p>
        </div>
      </header>

      <div
        className="timeline-mode-bar"
        role="tablist"
        aria-label="Timeline view"
      >
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={mode === m.id}
            className={
              mode === m.id ? 'timeline-mode-btn active' : 'timeline-mode-btn'
            }
            onClick={() => setMode(m.id)}
          >
            {m.label}
          </button>
        ))}
      </div>

      <section
        className="moc-section"
        style={{ borderTop: 0, paddingTop: 0, marginTop: 0 }}
        role="tabpanel"
      >
        {mode === 'project' &&
          (byProject.length === 0 ? (
            empty
          ) : (
            <ul className="moc-items flat">
              {byProject.map((b) => (
                <li key={b.projectId}>
                  <button
                    type="button"
                    onClick={() => onOpenProject(b.projectId)}
                  >
                    <span className="muted small timeline-meta">
                      <span>{formatDays(b.days)}</span>
                      <span aria-hidden>·</span>
                      <span>{formatDuration(b.ms)}</span>
                    </span>
                    <span className="timeline-bucket">
                      <strong>{b.projectName}</strong>
                      <span className="muted small">{b.accountName}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ))}

        {mode === 'tema' &&
          (byTema.length === 0 ? (
            empty
          ) : (
            <ul className="moc-items flat">
              {byTema.map((b) => (
                <li key={b.key}>
                  <button
                    type="button"
                    onClick={() => onOpenProject(b.projectId)}
                  >
                    <span className="muted small timeline-meta">
                      <span>{formatDays(b.days)}</span>
                      <span aria-hidden>·</span>
                      <span>{formatDuration(b.ms)}</span>
                    </span>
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
          ))}

        {mode === 'day' &&
          (byDay.length === 0 ? (
            empty
          ) : (
            byDay.map(({ day, buckets }) => (
              <div key={day} className="timeline-day">
                <h3>{day}</h3>
                <ul className="moc-items flat">
                  {buckets.map((b) => (
                    <li key={`${day}-${b.key}`}>
                      <button
                        type="button"
                        onClick={() => onOpenProject(b.projectId)}
                      >
                        <span className="muted small">
                          {formatDuration(b.ms)}
                        </span>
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
            ))
          ))}
      </section>
    </div>
  )
}
