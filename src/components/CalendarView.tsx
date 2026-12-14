import { useMemo, useState, type CSSProperties } from 'react'
import {
  deleteOfficeDay,
  getOfficeDay,
  listOfficeDaysBetween,
  upsertOfficeArrival,
} from '../db/queries'
import type { Item, OfficeDay, Tema, TreeAccount, TreeProject } from '../db/types'
import {
  dayOfLocalDateTime,
  defaultOfficeArrival,
  expectedLeaveAt,
  formatClock,
  formatOfficeDateTime,
} from '../lib/officeArrival'
import {
  formatDate,
  formatLocalDay,
  MONTH_ABBR,
} from '../lib/formatDate'
import { compareTemi } from '../lib/itemSort'
import { isTemaListPriorityActive } from '../lib/itemStatus'
import { getWorkspaceEntityConfig } from '../db/queries'
import { IconTema } from './KindIcons'
import { ListPriorityMark } from './PriorityMark'
import { OfficeArrivalDialog } from './OfficeArrivalDialog'

type Props = {
  tree: TreeAccount[]
  unassignedProjects?: TreeProject[]
  /** Bump from App after mutations so office markers refresh. */
  tick?: number
  onOpenTema: (id: string) => void
  onChanged?: () => void
  onBack: () => void
}

type CalendarTema = Tema & {
  items: Item[]
  projectName: string
  accountName: string
  accountColor: string
}

type DayMarker = {
  kind: 'arrival' | 'leave'
  officeDay: OfficeDay
  at: string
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

function shiftDay(ymd: string, delta: number): string {
  const d = parseYmd(ymd)
  d.setDate(d.getDate() + delta)
  return formatLocalDay(d)
}

function lastDayOfMonth(anchor: string): string {
  const d = parseYmd(monthAnchor(anchor))
  d.setMonth(d.getMonth() + 1)
  d.setDate(0)
  return formatLocalDay(d)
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

function temiWithDue(
  tree: TreeAccount[],
  unassigned: TreeProject[] = [],
): CalendarTema[] {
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
  for (const project of unassigned) {
    for (const tema of project.temi) {
      if (!tema.due_at) continue
      out.push({
        ...tema,
        projectName: project.name,
        accountName: '',
        accountColor: '#5c6b7a',
      })
    }
  }
  return out.sort((a, b) => {
    const byDue = (a.due_at ?? '').localeCompare(b.due_at ?? '')
    if (byDue !== 0) return byDue
    return compareTemi(a, b)
  })
}

function markersByDay(officeDays: OfficeDay[]): Map<string, DayMarker[]> {
  const map = new Map<string, DayMarker[]>()
  const push = (day: string, marker: DayMarker) => {
    const list = map.get(day) ?? []
    list.push(marker)
    map.set(day, list)
  }
  for (const office of officeDays) {
    const leaveAt = expectedLeaveAt(office.arrived_at)
    push(office.day, {
      kind: 'arrival',
      officeDay: office,
      at: office.arrived_at,
    })
    push(dayOfLocalDateTime(leaveAt), {
      kind: 'leave',
      officeDay: office,
      at: leaveAt,
    })
  }
  for (const list of map.values()) {
    list.sort((a, b) => a.at.localeCompare(b.at))
  }
  return map
}

export function CalendarView({
  tree,
  unassignedProjects = [],
  tick = 0,
  onOpenTema,
  onChanged,
  onBack,
}: Props) {
  const today = formatLocalDay()
  const [anchor, setAnchor] = useState(() => monthAnchor(today))
  const [selectedDay, setSelectedDay] = useState<string | null>(null)
  const [editOpen, setEditOpen] = useState(false)

  const dated = useMemo(
    () => temiWithDue(tree, unassignedProjects),
    [tree, unassignedProjects],
  )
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

  const officeDays = useMemo(() => {
    void tick
    const from = shiftDay(monthAnchor(anchor), -1)
    const to = lastDayOfMonth(anchor)
    return listOfficeDaysBetween(from, to)
  }, [anchor, tick])

  const officeByDay = useMemo(() => markersByDay(officeDays), [officeDays])

  const cells = useMemo(() => buildMonthCells(anchor), [anchor])
  const monthPrefix = anchor.slice(0, 7)
  const monthDated = dated.filter((t) => (t.due_at ?? '').startsWith(monthPrefix))
  const dayList =
    selectedDay && byDay.get(selectedDay)
      ? byDay.get(selectedDay)!
      : monthDated

  const selectedOffice = selectedDay ? getOfficeDay(selectedDay) : null
  const selectedMarkers = selectedDay
    ? (officeByDay.get(selectedDay) ?? [])
    : []
  const selectedLeave = selectedOffice
    ? expectedLeaveAt(selectedOffice.arrived_at)
    : null

  return (
    <div className="pane calendar-pane">
      <header className="pane-header">
        <div>
          <button type="button" className="linkish" onClick={onBack}>
            ← Home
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
      <div className="cal-grid" role="grid" aria-label="Calendar">
        {cells.map((cell) => {
          const list = byDay.get(cell.day) ?? []
          const markers = officeByDay.get(cell.day) ?? []
          const isToday = cell.day === today
          const isSelected = cell.day === selectedDay
          const hasContent = list.length > 0 || markers.length > 0
          return (
            <button
              key={cell.key}
              type="button"
              role="gridcell"
              className={`cal-cell${cell.muted ? ' muted-cell' : ''}${isToday ? ' is-today' : ''}${isSelected ? ' active' : ''}${list.length ? ' has-temi' : ''}${markers.length ? ' has-office' : ''}`}
              onClick={() =>
                setSelectedDay((prev) => (prev === cell.day ? null : cell.day))
              }
              aria-label={
                hasContent
                  ? `${formatDate(cell.day)}, ${list.length} tema${list.length === 1 ? '' : 'i'}${markers.length ? `, office ${markers.map((m) => m.kind).join(' ')}` : ''}`
                  : formatDate(cell.day)
              }
            >
              <span className="cal-cell-day">{cell.label}</span>
              {markers.length > 0 ? (
                <ul className="cal-cell-office">
                  {markers.map((m) => (
                    <li key={`${m.kind}-${m.officeDay.day}`}>
                      <span className={`cal-office-tag ${m.kind}`}>
                        {m.kind === 'arrival' ? 'In' : 'Out'}{' '}
                        {formatClock(m.at)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}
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
                      <ListPriorityMark
                        priority={tema.priority}
                        enabled={getWorkspaceEntityConfig().tema_priority}
                        active={isTemaListPriorityActive(tema.items)}
                      />
                      <span className="cal-cell-title">{tema.title}</span>
                    </li>
                  ))}
                  {list.length > 3 ? (
                    <li className="cal-more muted small">+{list.length - 3}</li>
                  ) : null}
                </ul>
              ) : markers.length === 0 ? (
                <span className="cal-cell-empty" />
              ) : null}
            </button>
          )
        })}
      </div>

      <section className="cal-day-list" aria-label="Day details">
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

        {selectedDay ? (
          <div className="cal-office-panel">
            <div className="cal-office-row">
              <strong>Office</strong>
              <div className="cal-office-actions">
                {selectedOffice ? (
                  <>
                    <button
                      type="button"
                      className="ghost small"
                      onClick={() => setEditOpen(true)}
                    >
                      Edit arrival
                    </button>
                    <button
                      type="button"
                      className="ghost small"
                      onClick={() => {
                        deleteOfficeDay(selectedOffice.day)
                        onChanged?.()
                      }}
                    >
                      Clear
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="ghost small"
                    onClick={() => setEditOpen(true)}
                  >
                    Set arrival
                  </button>
                )}
              </div>
            </div>
            {selectedOffice ? (
              <ul className="cal-office-detail">
                <li>
                  <span className="cal-office-tag arrival">Arrival</span>
                  <span>{formatOfficeDateTime(selectedOffice.arrived_at)}</span>
                </li>
                {selectedLeave ? (
                  <li>
                    <span className="cal-office-tag leave">Expected leave</span>
                    <span>{formatOfficeDateTime(selectedLeave)}</span>
                    {dayOfLocalDateTime(selectedLeave) !== selectedDay ? (
                      <span className="muted small">
                        ({dayOfLocalDateTime(selectedLeave)})
                      </span>
                    ) : null}
                  </li>
                ) : null}
              </ul>
            ) : selectedMarkers.length > 0 ? (
              <ul className="cal-office-detail">
                {selectedMarkers.map((m) => (
                  <li key={`${m.kind}-${m.officeDay.day}`}>
                    <span className={`cal-office-tag ${m.kind}`}>
                      {m.kind === 'arrival' ? 'Arrival' : 'Expected leave'}
                    </span>
                    <span>{formatOfficeDateTime(m.at)}</span>
                    {m.kind === 'leave' && m.officeDay.day !== selectedDay ? (
                      <span className="muted small">
                        (from {m.officeDay.day})
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted small">No office arrival for this day.</p>
            )}
            <p className="muted small cal-office-hint">
              Leave = arrival + 9 hours · Calendar marker only (no time track).
            </p>
          </div>
        ) : null}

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
                  <ListPriorityMark
                    priority={tema.priority}
                    enabled={getWorkspaceEntityConfig().tema_priority}
                    active={isTemaListPriorityActive(tema.items)}
                  />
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

      {editOpen && selectedDay ? (
        <OfficeArrivalDialog
          title={selectedOffice ? 'Edit office arrival' : 'Set office arrival'}
          lead="Saved as a Calendar marker. Expected leave is arrival + 9 hours — not a time-track entry."
          confirmLabel="Save"
          initialArrivedAt={
            selectedOffice?.arrived_at ??
            `${selectedDay}T${defaultOfficeArrival().slice(11)}`
          }
          onCancel={() => setEditOpen(false)}
          onConfirm={(arrivedAt) => {
            const prevDay = selectedOffice?.day
            const nextDay = dayOfLocalDateTime(arrivedAt)
            upsertOfficeArrival(arrivedAt)
            if (prevDay && prevDay !== nextDay) {
              deleteOfficeDay(prevDay)
            }
            setEditOpen(false)
            setSelectedDay(nextDay)
            onChanged?.()
          }}
        />
      ) : null}
    </div>
  )
}
