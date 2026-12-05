import type { ItemPriority } from '../db/types'

export const ITEM_PRIORITIES: { value: ItemPriority; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
]

/** DB storage: 0 = low, 1 = medium, 2 = high. */
export function priorityToInt(priority: ItemPriority): number {
  if (priority === 'high') return 2
  if (priority === 'medium') return 1
  return 0
}

export function intToPriority(value: number | null | undefined): ItemPriority {
  const n = Number(value ?? 0)
  if (n >= 2) return 'high'
  if (n === 1) return 'medium'
  return 'low'
}

/** Cycle low → medium → high → low (title-row control). */
export function nextPriority(priority: ItemPriority): ItemPriority {
  if (priority === 'low') return 'medium'
  if (priority === 'medium') return 'high'
  return 'low'
}

/** Outer rings beyond the status circle: low 0, medium 1, high 2. */
export function priorityRingCount(priority: ItemPriority): number {
  return priorityToInt(priority)
}

export function priorityLabel(priority: ItemPriority): string {
  return ITEM_PRIORITIES.find((p) => p.value === priority)?.label ?? 'Low'
}
