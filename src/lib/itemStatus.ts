import type { ItemStatus } from '../db/types'

/**
 * Canonical item statuses (vault settings: labels only, no add/delete).
 * List order: to do → in progress → suspended → done.
 */
export const ITEM_STATUS_IDS: ItemStatus[] = [
  'todo',
  'in_progress',
  'suspended',
  'done',
]

/**
 * Mixed item lists and Tema page groups:
 * To do → In progress → Suspended → Done.
 */
export const ITEM_STATUS_LIST_ORDER: ItemStatus[] = ITEM_STATUS_IDS

/** Tema page groups use the same status order as every other item list. */
export const TEMA_STATUS_GROUP_ORDER: ItemStatus[] = ITEM_STATUS_LIST_ORDER

/** Open work (Pickup main lists, project “open” counts, Pipeline). */
export function isOpenItemStatus(status: string): boolean {
  return status === 'todo' || status === 'in_progress'
}

/** Pickup bottom section — suspended only (done stays out). */
export function isPickupSuspendedStatus(status: string): boolean {
  return status === 'suspended'
}

/** Priority applies while the item is still in flight. */
export function isActivePriorityStatus(status: string): boolean {
  return status === 'todo' || status === 'in_progress'
}

/**
 * Tema list P1 badge: hide when every child item is done/suspended.
 * Empty Temi still show P1; badge returns when any item is todo / in progress.
 */
export function isTemaListPriorityActive(
  items: Array<{ status: string }>,
): boolean {
  if (items.length === 0) return true
  return items.some((item) => isActivePriorityStatus(item.status))
}

/** Tema end stamps when every child item is Done (at least one item). */
export function isTemaComplete(items: Array<{ status: string }>): boolean {
  return items.length > 0 && items.every((item) => item.status === 'done')
}
