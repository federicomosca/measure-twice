const LABELS: Record<string, string> = {
  todo: 'da fare',
  done: 'fatto',
  suspended: 'sospeso',
}

/** Checkbox/icon-only status mark (no text labels in lists). */
export function StatusMark({ status }: { status: string }) {
  const key = status in LABELS ? status : 'todo'
  return (
    <span
      className={`status-mark ${key}`}
      role="img"
      aria-label={LABELS[key]}
      title={LABELS[key]}
    />
  )
}
