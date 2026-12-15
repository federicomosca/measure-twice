/** Start + due date pickers — Tema only (v1.1.2 editable pair). */

type Patch = {
  start_date?: string | null
  due_at?: string | null
}

type Props = {
  startDate: string | null
  dueAt: string | null
  onChange: (patch: Patch) => void
  startLabel?: string
  dueLabel?: string
}

function DateRow({
  fieldKey,
  label,
  value,
  onChange,
  onClear,
}: {
  fieldKey: string
  label: string
  value: string
  onChange: (next: string | null) => void
  onClear: () => void
}) {
  return (
    <div className="prop-row tema-due-row">
      <div className="prop-key">{fieldKey}</div>
      <div className="prop-val">
        <input
          type="date"
          value={value}
          aria-label={label}
          onChange={(e) => onChange(e.target.value || null)}
        />
        {value ? (
          <button
            type="button"
            className="linkish tema-due-clear"
            onClick={onClear}
          >
            Clear
          </button>
        ) : null}
      </div>
    </div>
  )
}

export function CalendarDateFields({
  startDate,
  dueAt,
  onChange,
  startLabel = 'Start date',
  dueLabel = 'Due date',
}: Props) {
  return (
    <>
      <DateRow
        fieldKey="start"
        label={startLabel}
        value={startDate ?? ''}
        onChange={(start_date) => onChange({ start_date })}
        onClear={() => onChange({ start_date: null })}
      />
      <DateRow
        fieldKey="due"
        label={dueLabel}
        value={dueAt ?? ''}
        onChange={(due_at) => onChange({ due_at })}
        onClear={() => onChange({ due_at: null })}
      />
    </>
  )
}
