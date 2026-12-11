import { useMemo, useState, type CSSProperties } from 'react'
import type { Tema, TreeAccount } from '../db/types'
import { formatDate, formatLocalDay, MONTH_ABBR } from '../lib/formatDate'
import { IconTema } from './KindIcons'

type Props = {
  tree: TreeAccount[]
  onOpenTema: (id: string) => void
  onBack: () => void
}

type CalendarTema = Tema & {
  projectName: string
  accountName: string
  accountColor: string
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const

function parseYmd(ymd: string): Date {
  const [y, m, d] = ymd.split('-').map(Number)
  return new Date(y, (m ?? 1) - 1, d ?? 1)
}

function monthAnchor(ymd: string): string {
  return `${ymd.slice(0, 7)}-01`
}

function shiftMonth(anchor: string, delta: number): string {
  const d = parseYmd(monthAnchor(anchor))
  d.setMonth(d.getMonth() + delta)
  return formatLocalDay(d).slice(0, 8) + '01'
}

function monthLabel(anchor: string): string {
  const d = parseYmd(monthAnchor(anchor))
  const mon = MONTH_ABBR[d.getMonth()] ?? 'jan'
  return `${d.getFullYear()} ${mon}`
}

/** Monday-first month grid cells (local dates). */
function buildMonthCells(anchor: string): Array<{
  key: string
  day: string
  label: string
  muted: boolean
}> {
  const start = parseYmd(monthAnchor(anchor))
  const year = start.getFullYear()
  const month = start.getMonth()
  const firstDow = (start.getDay() + 6) % 7 // Mon=0
  const gridStart = new Date(year, month, 1 - firstDow)
  const cells: Array<{ key: string; day: string; label: string; muted: boolean }> =
    []
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart)
    d.setDate(gridStart.getDate() + i)
    const day = formatLocalDay(d)
    cells.push({
      key: day,
      day,
      label: String(d.getDate()),
      muted: d.getMonth() !== month,
    })
  }
  return cells
}

function temiWithDue(tree: TreeAccount[]): CalendarTema[] {
  const out: CalendarTema[] = []
  for (const account of tree) {
    for (const project of account.projects) {
      for (const tema of project.temi) {
        if (!tema.due_at) continue
        out.push({
          ...tema,
          projectName: project.name,
          accountName: account.name,
          accountColor: account.color,
        })
      }
    }
  }
  return out.sort((a, b) => {
    const byDue = (a.due_at ?? '').localeCompare(b.due_at ?? '')
    if (byDue !== 0) return byDue
    return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' })
  })
}

export function CalendarView({ tree, onOpenTema, onBack }: Props) {
  const today = formatLocalDay()
  const [anchor, setAnchor] = useState(() => monthAnchor(today))
  const [selectedDay, setSelectedDay] = useState<string | null>(null)

  const dated = useMemo(() => temiWithDue(tree), [tree])
  const byDay = useMemo(() => {
    const map = new Map<string, CalendarTema[]>()
    for (const tema of dated) {
      const day = tema.due_at!
      const list = map.get(day) ?? []
      list.push(tema)
      map.set(day, list)
    }
    return map
  }, [dated])

  const cells = useMemo(() => buildMonthCells(anchor), [anchor])
  const monthPrefix = anchor.slice(0, 7)
  const monthDated = dated.filter((t) => (t.due_at ?? '').startsWith(monthPrefix))
  const dayList =
    selectedDay && byDay.get(selectedDay)
      ? byDay.get(selectedDay)!
      : monthDated

  return (
    <div className="pane calendar-pane">
      <header className="pane-header">
        <div>
          <button type="button" className="linkish" onClick={onBack}>
            ← Workspace
          </button>
          <h1>Calendar</h1>
        </div>
      </header>

      <div className="cal-period-row">
        <div className="time-period-nav">
          <button
            type="button"
            className="ghost time-nav-btn"
            aria-label="Previous month"
            onClick={() => {
              setAnchor(shiftMonth(anchor, -1))
              setSelectedDay(null)
            }}
          >
            ‹
          </button>
          <strong className="time-period-label">{monthLabel(anchor)}</strong>
          <button
            type="button"
            className="ghost time-nav-btn"
            aria-label="Next month"
            onClick={() => {
              setAnchor(shiftMonth(anchor, 1))
              setSelectedDay(null)
            }}
          >
            ›
          </button>
        </div>
        <div className="cal-quick">
          <button
            type="button"
            className="ghost small"
            onClick={() => {
              setAnchor(monthAnchor(today))
              setSelectedDay(today)
            }}
          >
            Today
          </button>
          <label className="time-specific">
            <span className="muted small">Month</span>
            <input
              type="month"
              value={anchor.slice(0, 7)}
              onChange={(e) => {
                if (e.target.value) {
                  setAnchor(`${e.target.value}-01`)
                  setSelectedDay(null)
                }
              }}
            />
          </label>
        </div>
      </div>

      <div className="cal-grid-head" aria-hidden>
        {WEEKDAYS.map((d) => (
          <span key={d} className="cal-grid-head-cell">
            {d}
          </span>
        ))}
      </div>
      <div className="cal-grid" role="grid" aria-label="Tema due dates">
        {cells.map((cell) => {
          const list = byDay.get(cell.day) ?? []
          const isToday = cell.day === today
          const isSelected = cell.day === selectedDay
          return (
            <button
              key={cell.key}
              type="button"
              role="gridcell"
              className={`cal-cell${cell.muted ? ' muted-cell' : ''}${isToday ? ' is-today' : ''}${isSelected ? ' active' : ''}${list.length ? ' has-temi' : ''}`}
              onClick={() =>
                setSelectedDay((prev) => (prev === cell.day ? null : cell.day))
              }
              aria-label={
                list.length
                  ? `${formatDate(cell.day)}, ${list.length} tema${list.length === 1 ? '' : 'i'}`
                  : formatDate(cell.day)
              }
            >
              <span className="cal-cell-day">{cell.label}</span>
              {list.length > 0 ? (
                <ul className="cal-cell-temi">
                  {list.slice(0, 3).map((tema) => (
                    <li
                      key={tema.id}
                      style={
                        {
                          ['--account-color']: tema.accountColor,
                        } as CSSProperties
                      }
                      title={`${tema.title} · ${tema.accountName}`}
                    >
                      <span className="cal-dot" aria-hidden />
                      <span className="cal-cell-title">{tema.title}</span>
                    </li>
                  ))}
                  {list.length > 3 ? (
                    <li className="cal-more muted small">+{list.length - 3}</li>
                  ) : null}
                </ul>
              ) : (
                <span className="cal-cell-empty" />
              )}
            </button>
          )
        })}
      </div>

      <section className="cal-day-list" aria-label="Temi for selection">
        <div className="cal-day-list-head">
          <strong>
            {selectedDay
              ? formatDate(selectedDay)
              : `${monthLabel(anchor)} · ${monthDated.length} tema${monthDated.length === 1 ? '' : 'i'}`}
          </strong>
          {selectedDay ? (
            <button
              type="button"
              className="linkish"
              onClick={() => setSelectedDay(null)}
            >
              Clear
            </button>
          ) : null}
        </div>
        {dayList.length === 0 ? (
          <p className="empty-hint">
            {selectedDay
              ? 'No Temi due on this day.'
              : 'No Temi with a due date in this month.'}
          </p>
        ) : (
          <ul className="moc-items flat cal-tema-list">
            {dayList.map((tema) => (
              <li key={tema.id}>
                <button
                  type="button"
                  onClick={() => onOpenTema(tema.id)}
                  style={
                    {
                      ['--account-color']: tema.accountColor,
                    } as CSSProperties
                  }
                >
                  <span
                    className="cal-account-dot"
                    style={{ background: tema.accountColor }}
                    aria-hidden
                  />
                  <IconTema className="kind-icon" />
                  <span className="timeline-bucket">
                    <strong>{tema.title}</strong>
                    <span className="muted small">
                      {formatDate(tema.due_at)} · {tema.accountName} ·{' '}
                      {tema.projectName}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
