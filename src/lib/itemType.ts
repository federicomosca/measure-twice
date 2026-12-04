import type { ItemType } from '../db/types'

export const ITEM_TYPES: { value: ItemType; label: string }[] = [
  { value: 'bug_fix', label: 'Bug fix' },
  { value: 'evo', label: 'Evo' },
  { value: 'cr', label: 'CR' },
]

export function itemTypeLabel(type: ItemType | null | undefined): string | null {
  if (!type) return null
  return ITEM_TYPES.find((t) => t.value === type)?.label ?? type
}

export function parseItemType(raw: unknown): ItemType | null {
  const v = String(raw ?? '')
  if (v === 'bug_fix' || v === 'evo' || v === 'cr') return v
  return null
}
