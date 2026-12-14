import type { ItemPriority } from '../db/types'
import { DEFAULT_ITEM_PRIORITY, priorityLabel } from '../lib/itemPriority'
import { isActivePriorityStatus } from '../lib/itemStatus'
import { IconItem } from './KindIcons'
import { PriorityMark } from './PriorityMark'

const LABELS: Record<string, string> = {
  todo: 'to do',
  in_progress: 'in progress',
  done: 'done',
  suspended: 'suspended',
}

type Props = {
  status: string
  /** Priority level 1|2|3 — list diamond only when priority is 1 (todo). */
  priority?: ItemPriority
  className?: string
}

/**
 * Item status mark — status circle + priority diamond.
 * List badge only for priority 1 (top); 2/3 stay editable on the item page.
 */
export function StatusMark({
  status,
  priority = DEFAULT_ITEM_PRIORITY,
  className,
}: Props) {
  const key = status in LABELS ? status : 'todo'
  const showPriority = isActivePriorityStatus(key) && priority === 1
  const label = showPriority
    ? `${LABELS[key]}, priority ${priorityLabel(priority)}`
    : LABELS[key]
  return (
    <span
      className={['status-priority-marks', className ?? '']
        .filter(Boolean)
        .join(' ')}
      title={label}
    >
      <IconItem
        status={key}
        className={['kind-icon', 'item-icon', key, 'status-mark-icon']
          .filter(Boolean)
          .join(' ')}
      />
      {showPriority ? (
        <PriorityMark
          className="priority-mark status-priority-diamond"
          size={12}
          level={priority}
        />
      ) : null}
    </span>
  )
}
