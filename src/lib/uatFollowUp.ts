import { createItem } from '../db/queries'
import type { Item } from '../db/types'
import { logActivity } from '../db/timeAndActivity'
import {
  loadUatFollowUpPref,
  saveUatFollowUpPref,
  type UatFollowUpPref,
} from './uatFollowUpPref'

export function shouldOfferUatFollowUp(item: Item, nextStatus: string | undefined): boolean {
  return (
    nextStatus === 'done' &&
    item.status !== 'done' &&
    item.stage === 'sviluppo'
  )
}

export function createUatFollowUpFrom(item: Item): Item {
  const title = item.title.replace(/^\s*UAT:\s*/i, '')
  const created = createItem({
    project_id: item.project_id,
    tema_id: item.tema_id,
    title: `UAT: ${title}`,
    body: item.body,
    status: 'todo',
    stage: 'collaudo',
  })
  logActivity('uat_followup_created', created.id, `from ${item.id}`)
  return created
}

/** Returns whether to show the Ask dialog. May create immediately when Always. */
export function handleDoneForUat(
  item: Item,
  nextStatus: string | undefined,
): 'prompt' | 'created' | 'skip' {
  if (!shouldOfferUatFollowUp(item, nextStatus)) return 'skip'
  const pref = loadUatFollowUpPref()
  if (pref === 'never') return 'skip'
  if (pref === 'always') {
    createUatFollowUpFrom(item)
    return 'created'
  }
  return 'prompt'
}

export function applyUatPref(pref: UatFollowUpPref): void {
  saveUatFollowUpPref(pref)
}
