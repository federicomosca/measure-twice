import type { ItemType } from '../db/types'
import { itemTypeLabel } from '../lib/itemType'
import { IconBugFix, IconCr, IconEvo } from './KindIcons'

function ItemTypeIcon({
  type,
  className,
}: {
  type: ItemType
  className?: string
}) {
  const cls = className ?? 'kind-icon item-type-icon'
  if (type === 'bug_fix') return <IconBugFix className={cls} />
  if (type === 'evo') return <IconEvo className={cls} />
  return <IconCr className={cls} />
}

/** Light list badge for item type (Bug fix / Evo / CR). */
export function ItemTypeTag({ type }: { type: ItemType | null | undefined }) {
  const label = itemTypeLabel(type)
  if (!label || !type) return null
  return (
    <span className={`item-type-tag type-${type}`} title={label}>
      <ItemTypeIcon type={type} />
      <span className="item-type-label">{label}</span>
    </span>
  )
}

export { ItemTypeIcon }
