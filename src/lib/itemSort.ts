import { DEFAULT_ITEM_PRIORITY, priorityToInt } from './itemPriority'
import type { Item, ItemPriority, TemaStage } from '../db/types'

/** Pipeline stage order for item lists: DEV → UAT → Prod → unset. */
export function stageSortKey(stage: TemaStage | null | undefined): number {
  if (stage === 'sviluppo') return 0
  if (stage === 'collaudo') return 1
  if (stage === 'produzione') return 2
  return 3
}

/**
 * Stored priority for sort: 1 = top, 2 = default, 3 = lowest.
 * Ascending puts top first (1 before 2 before 3).
 */
export function prioritySortKey(priority: ItemPriority | null | undefined): number {
  return priorityToInt(priority ?? DEFAULT_ITEM_PRIORITY)
}

/** Latest of created/updated ISO timestamps (lexicographic ISO compares safely). */
export function itemActivityAt(item: Pick<Item, 'created_at' | 'updated_at'>): string {
  const created = item.created_at || ''
  const updated = item.updated_at || ''
  return updated > created ? updated : created
}

export type ItemSortable = Pick<
  Item,
  'title' | 'priority' | 'created_at' | 'updated_at' | 'status'
>

/**
 * Shared item order: priority (1→3) → stage → create/update time → name.
 * Status (todo → suspended → done) stays as an outer key when listing mixed statuses.
 */
export function compareItems(
  a: ItemSortable,
  b: ItemSortable,
  stageA: TemaStage | null | undefined = null,
  stageB: TemaStage | null | undefined = null,
): number {
  const statusRank = (s: string) =>
    s === 'todo' ? 0 : s === 'suspended' ? 1 : 2
  const byStatus = statusRank(a.status) - statusRank(b.status)
  if (byStatus !== 0) return byStatus

  // Top priority first: 1 before 2 before 3 (ASC).
  const byPriority = prioritySortKey(a.priority) - prioritySortKey(b.priority)
  if (byPriority !== 0) return byPriority

  const byStage = stageSortKey(stageA) - stageSortKey(stageB)
  if (byStage !== 0) return byStage

  // Newer activity first.
  const actA = itemActivityAt(a)
  const actB = itemActivityAt(b)
  if (actA !== actB) return actB.localeCompare(actA)

  return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' })
}

/** Sort a copy of `items` with optional per-item tema stage. */
export function sortItems<T extends ItemSortable>(
  items: T[],
  getStage?: (item: T) => TemaStage | null | undefined,
): T[] {
  return [...items].sort((a, b) =>
    compareItems(a, b, getStage?.(a) ?? null, getStage?.(b) ?? null),
  )
}

/**
 * SQL ORDER BY fragment for item lists (no tema join — stage applied in JS when known).
 * Priority ASC (1 top first) → activity time DESC → title ASC; status outer key.
 */
export const ITEM_LIST_ORDER_SQL = `
  CASE status WHEN 'todo' THEN 0 WHEN 'suspended' THEN 1 ELSE 2 END,
  priority ASC,
  CASE WHEN updated_at > created_at THEN updated_at ELSE created_at END DESC,
  title COLLATE NOCASE ASC
`.trim()
