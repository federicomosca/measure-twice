import { IconItem } from './KindIcons'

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
 * Item status mark — same SVG as sidebar (always a circle).
 * todo = red, done = grey filled, suspended = amber.
 * Priority adds a second outer ring.
 */
export function StatusMark({ status, priority = false, className }: Props) {
  const key = status in LABELS ? status : 'todo'
  const label = priority ? `${LABELS[key]}, priority` : LABELS[key]
  return (
    <IconItem
      status={key}
      priority={priority}
      className={[
        'kind-icon',
        'item-icon',
        key,
        'status-mark-icon',
        className ?? '',
      ]
        .filter(Boolean)
        .join(' ')}
      title={label}
    />
  )
}
