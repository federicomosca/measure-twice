import type { ItemType, TemaType } from '../db/types'
import { itemTypeLabel, temaTypeLabel } from '../lib/itemType'
import {
  IconAnalysis,
  IconBugFix,
  IconCr,
  IconEvo,
  IconMixed,
} from './KindIcons'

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
  if (type === 'analysis') return <IconAnalysis className={cls} />
  return <IconCr className={cls} />
}

function TemaTypeIcon({
  type,
  className,
}: {
  type: TemaType
  className?: string
}) {
  const cls = className ?? 'kind-icon item-type-icon'
  if (type === 'mixed') return <IconMixed className={cls} />
  return <ItemTypeIcon type={type} className={cls} />
}

/** Light list badge for item type (Bug fix / Evo / CR / Analysis). */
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

/** Light list badge for Tema type (includes Mixed). */
export function TemaTypeTag({ type }: { type: TemaType | null | undefined }) {
  const label = temaTypeLabel(type)
  if (!label || !type) return null
  return (
    <span className={`item-type-tag type-${type}`} title={label}>
      <TemaTypeIcon type={type} />
      <span className="item-type-label">{label}</span>
    </span>
  )
}

export { ItemTypeIcon, TemaTypeIcon }
