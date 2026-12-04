import type { ItemType } from '../db/types'
import { itemTypeLabel } from '../lib/itemType'

/** Light list badge for item type (Bug fix / Evo / CR). */
export function ItemTypeTag({ type }: { type: ItemType | null | undefined }) {
  const label = itemTypeLabel(type)
  if (!label) return null
  return <span className={`item-type-tag type-${type}`}>{label}</span>
}
