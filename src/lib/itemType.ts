import type { ItemType, TemaType } from '../db/types'

export const ITEM_TYPES: { value: ItemType; label: string }[] = [
  { value: 'analysis', label: 'Analysis' },
  { value: 'bug_fix', label: 'Bug fix' },
  { value: 'cr', label: 'CR' },
  { value: 'evo', label: 'Evo' },
]

/** Tema types = item types + Mixed (Tema only). */
export const TEMA_TYPES: { value: TemaType; label: string }[] = [
  ...ITEM_TYPES,
  { value: 'mixed', label: 'Mixed' },
]

export function itemTypeLabel(type: ItemType | null | undefined): string | null {
  if (!type) return null
  return ITEM_TYPES.find((t) => t.value === type)?.label ?? type
}

export function temaTypeLabel(type: TemaType | null | undefined): string | null {
  if (!type) return null
  return TEMA_TYPES.find((t) => t.value === type)?.label ?? type
}

export function parseItemType(raw: unknown): ItemType | null {
  const v = String(raw ?? '').trim()
  if (!v) return null
  // Builtin set plus any template-defined id.
  return v
}

export function parseTemaType(raw: unknown): TemaType | null {
  const v = String(raw ?? '').trim()
  if (!v) return null
  if (v === 'mixed') return 'mixed'
  return parseItemType(v)
}

/**
 * Default item type when **creating** under a Tema:
 * typed Tema → that type; Mixed or unset → null.
 * Never used to rewrite existing items when the Tema type changes.
 */
export function defaultItemTypeForTema(
  temaType: TemaType | null | undefined,
): ItemType | null {
  if (!temaType || temaType === 'mixed') return null
  return temaType
}
