import { createItem, getTema, updateTema } from '../db/queries'
import type { Item, TemaStage } from '../db/types'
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
  /** Next Tema stage after accepting the follow-up. */
  stage: TemaStage
  prompt: string
}

export function planLifecycleFollowUp(
  item: Item,
  nextStatus: string | undefined,
): LifecycleFollowUpPlan | null {
  if (nextStatus !== 'done' || item.status === 'done') return null
  if (!item.tema_id) return null

  const tema = getTema(item.tema_id)
  if (!tema?.stage) return null

  if (tema.stage === 'sviluppo') {
    return {
      kind: 'uat',
      title: 'portare in ambiente di collaudo',
      body: [
        'portare in ambiente di collaudo',
        '',
        `Completed: ${item.title}`,
        `Tema: ${tema.title}`,
      ].join('\n'),
      stage: 'collaudo',
      prompt: 'Create a task to take this Tema to UAT (collaudo)?',
    }
  }

  if (tema.stage === 'collaudo') {
    return {
      kind: 'production',
      title: 'portare in ambiente di produzione',
      body: [
        'portare in ambiente di produzione',
        '',
        `Completed: ${item.title}`,
        `Tema: ${tema.title}`,
      ].join('\n'),
      stage: 'produzione',
      prompt: 'Create a task to take this Tema to Production?',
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
    source_item_id: item.id,
  })
  if (item.tema_id) {
    updateTema(item.tema_id, { stage: plan.stage })
  }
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
