import type { ItemType, TemaType } from '../db/types'
import { itemTypeLabel, temaTypeLabel } from '../lib/itemType'
import { isBuiltinItemType } from '../lib/projectConfig'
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
  if (type === 'cr') return <IconCr className={cls} />
  return null
}

function TemaTypeIcon({
  type,
  className,
}: {
  type: TemaType
  className?: string
}) {
  if (type === 'mixed') return null
  return <ItemTypeIcon type={type} className={className} />
}

/** Light list badge for item type (builtin icon + label, or custom text). */
export function ItemTypeTag({ type }: { type: ItemType | null | undefined }) {
  const label = itemTypeLabel(type)
  if (!label || !type) return null
  const builtin = isBuiltinItemType(type)
  return (
    <span
      className={`item-type-tag ${builtin ? `type-${type}` : 'type-custom'}`}
      title={label}
    >
      {builtin ? <ItemTypeIcon type={type} /> : null}
      <span className="item-type-label">{label}</span>
    </span>
  )
}

/** Light list badge for Tema type. */
export function TemaTypeTag({ type }: { type: TemaType | null | undefined }) {
  const label = temaTypeLabel(type)
  if (!label || !type) return null
  const builtin = isBuiltinItemType(type)
  return (
    <span
      className={`item-type-tag ${builtin ? `type-${type}` : 'type-custom'}`}
      title={label}
    >
      {builtin ? <TemaTypeIcon type={type} /> : null}
      <span className="item-type-label">{label}</span>
    </span>
  )
}

export { ItemTypeIcon, TemaTypeIcon }
