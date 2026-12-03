const LABELS: Record<string, string> = {
  todo: 'to do',
  done: 'done',
  suspended: 'suspended',
}

type Props = {
  status: string
  /** Priority = outer ring (double circle). */
  priority?: boolean
  className?: string
}

/**
 * Item status mark: always a circle.
 * todo = red, done = grey filled, suspended = amber outline.
 * Priority adds a second outer ring.
 */
export function StatusMark({ status, priority = false, className }: Props) {
  const key = status in LABELS ? status : 'todo'
  const label = priority ? `${LABELS[key]}, priority` : LABELS[key]
  return (
    <span
      className={[
        'status-mark',
        key,
        priority ? 'priority' : '',
        className ?? '',
      ]
        .filter(Boolean)
        .join(' ')}
      role="img"
      aria-label={label}
      title={label}
    />
  )
}
