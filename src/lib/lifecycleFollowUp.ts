import { createItem } from '../db/queries'
import type { Item, ItemStage } from '../db/types'
import { logActivity } from '../db/timeAndActivity'
import {
  loadUatFollowUpPref,
  saveUatFollowUpPref,
  type UatFollowUpPref,
} from './uatFollowUpPref'

export type LifecycleFollowUpKind = 'uat' | 'production'

export type LifecycleFollowUpPlan = {
  kind: LifecycleFollowUpKind
  title: string
  body: string
  stage: ItemStage
  prompt: string
}

export function planLifecycleFollowUp(
  item: Item,
  nextStatus: string | undefined,
): LifecycleFollowUpPlan | null {
  if (nextStatus !== 'done' || item.status === 'done') return null

  if (item.stage === 'sviluppo') {
    return {
      kind: 'uat',
      title: 'portare in ambiente di collaudo',
      body: [
        'portare in ambiente di collaudo',
        '',
        `Completed: ${item.title}`,
      ].join('\n'),
      stage: 'collaudo',
      prompt: 'Create a task to take this to UAT (collaudo)?',
    }
  }

  if (item.stage === 'collaudo') {
    return {
      kind: 'production',
      title: 'portare in ambiente di produzione',
      body: [
        'portare in ambiente di produzione',
        '',
        `Completed: ${item.title}`,
      ].join('\n'),
      stage: 'produzione',
      prompt: 'Create a task to take this to Production?',
    }
  }

  return null
}

export function createLifecycleFollowUp(item: Item, plan: LifecycleFollowUpPlan): Item {
  const created = createItem({
    project_id: item.project_id,
    tema_id: item.tema_id,
    title: plan.title,
    body: plan.body,
    status: 'todo',
    stage: plan.stage,
    source_item_id: item.id,
  })
  logActivity(
    plan.kind === 'uat' ? 'uat_followup_created' : 'production_followup_created',
    created.id,
    `from ${item.id}`,
  )
  return created
}

/** Returns whether to show the Ask dialog. May create immediately when Always. */
export function handleDoneLifecycleFollowUp(
  item: Item,
  nextStatus: string | undefined,
): { action: 'prompt' | 'created' | 'skip'; plan: LifecycleFollowUpPlan | null } {
  const plan = planLifecycleFollowUp(item, nextStatus)
  if (!plan) return { action: 'skip', plan: null }
  const pref = loadUatFollowUpPref()
  if (pref === 'never') return { action: 'skip', plan }
  if (pref === 'always') {
    createLifecycleFollowUp(item, plan)
    return { action: 'created', plan }
  }
  return { action: 'prompt', plan }
}

export function applyLifecycleFollowUpPref(pref: UatFollowUpPref): void {
  saveUatFollowUpPref(pref)
}
