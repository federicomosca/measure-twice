import type { ItemStatus } from '../db/types'

/** Canonical item statuses (vault settings: labels only, no add/delete). */
export const ITEM_STATUS_IDS: ItemStatus[] = [
  'todo',
  'in_progress',
  'done',
  'suspended',
]

/**
 * Tema page group order: To do → In progress → Suspended → Done
 * (Suspended stays above Done).
 */
export const TEMA_STATUS_GROUP_ORDER: ItemStatus[] = [
  'todo',
  'in_progress',
  'suspended',
  'done',
]

/** Open work (project “open” counts, Pipeline). Pickup stays todo-only. */
export function isOpenItemStatus(status: string): boolean {
  return status === 'todo' || status === 'in_progress'
}

/** Priority applies while the item is still in flight. */
export function isActivePriorityStatus(status: string): boolean {
  return status === 'todo' || status === 'in_progress'
}
