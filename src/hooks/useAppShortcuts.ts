import { useEffect } from 'react'
import { getItem, getProject, getTema } from '../db/queries'
import type { NavSelection } from '../db/types'

export type ShortcutCreate =
  | { type: 'account' }
  | { type: 'project'; accountId: string }
  | { type: 'tema'; projectId: string }
  | { type: 'item'; projectId: string; temaId: string | null }

type Options = {
  enabled: boolean
  selection: NavSelection
  dialogOpen: boolean
  onCreate: (action: ShortcutCreate) => void
  onFlash?: (message: string) => void
}

function resolveProjectId(selection: NavSelection): string | null {
  if (selection.kind === 'project') return selection.id
  if (selection.kind === 'tema') return getTema(selection.id)?.project_id ?? null
  if (selection.kind === 'item') return getItem(selection.id)?.project_id ?? null
  return null
}

function resolveAccountId(selection: NavSelection): string | null {
  if (selection.kind === 'account') return selection.id
  const projectId = resolveProjectId(selection)
  if (!projectId) return null
  return getProject(projectId)?.account_id ?? null
}

function resolveTemaId(selection: NavSelection): string | null {
  if (selection.kind === 'tema') return selection.id
  if (selection.kind === 'item') return getItem(selection.id)?.tema_id ?? null
  return null
}

/**
 * Scorciatoie allineate al vault Obsidian di Federico (Slice 1):
 * Alt+K tema (ex Knowledge), Alt+I item, Alt+P progetto, Alt+A account.
 * Alt+S (SAL) e Alt+L (Lessons) restano per dopo.
 */
export function useAppShortcuts({
  enabled,
  selection,
  dialogOpen,
  onCreate,
  onFlash,
}: Options): void {
  useEffect(() => {
    if (!enabled) return

    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return
      if (dialogOpen) return

      const key = e.key.toLowerCase()
      if (!['k', 'i', 'p', 'a'].includes(key)) return

      e.preventDefault()
      e.stopPropagation()

      if (key === 'a') {
        onCreate({ type: 'account' })
        return
      }

      if (key === 'p') {
        const accountId = resolveAccountId(selection)
        if (!accountId) {
          onFlash?.(
            'Apri un account (o un suo progetto) per creare un progetto. Oppure Alt+A.',
          )
          return
        }
        onCreate({ type: 'project', accountId })
        return
      }

      if (key === 'k') {
        const projectId = resolveProjectId(selection)
        if (!projectId) {
          onFlash?.('Apri un progetto per creare un tema (Alt+K).')
          return
        }
        onCreate({ type: 'tema', projectId })
        return
      }

      if (key === 'i') {
        const projectId = resolveProjectId(selection)
        if (!projectId) {
          onFlash?.('Apri un progetto o un tema per creare un item (Alt+I).')
          return
        }
        onCreate({
          type: 'item',
          projectId,
          temaId: resolveTemaId(selection),
        })
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [enabled, selection, dialogOpen, onCreate, onFlash])
}
