import type { ItemPriority } from '../db/types'
import { priorityLabel } from '../lib/itemPriority'
import { IconItem } from './KindIcons'

const LABELS: Record<string, string> = {
  todo: 'to do',
  done: 'done',
  suspended: 'suspended',
}

type Props = {
  status: string
  /** Priority rings: low / medium / high. */
  priority?: ItemPriority
  className?: string
}

/**
 * Item status mark — same SVG as sidebar (always a circle).
 * todo = red, done = grey filled, suspended = amber.
 * Priority adds outer rings (medium 1, high 2).
 */
export function StatusMark({ status, priority = 'low', className }: Props) {
  const key = status in LABELS ? status : 'todo'
  const label =
    priority === 'low'
      ? LABELS[key]
      : `${LABELS[key]}, ${priorityLabel(priority).toLowerCase()} priority`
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
