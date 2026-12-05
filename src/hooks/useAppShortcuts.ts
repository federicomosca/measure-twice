import { useEffect } from 'react'
import { getItem, getProject, getTema } from '../db/queries'
import type { NavSelection, NoteKind } from '../db/types'

export type ShortcutCreate =
  | { type: 'account' }
  | { type: 'project'; accountId?: string }
  | { type: 'tema'; projectId: string }
  | { type: 'item'; projectId: string; temaId: string | null }
  | { type: 'note'; noteKind: NoteKind }

type Options = {
  enabled: boolean
  selection: NavSelection
  dialogOpen: boolean
  onCreate: (action: ShortcutCreate) => void
  onFlash?: (message: string) => void
  onSal?: () => void
  onLessons?: () => void
  onQuickNote?: () => void
  /** Open Calendar (Tema due dates) — Alt+C. */
  onCalendar?: () => void
  /** Open Obsidian-like quick switcher (Alt+O). */
  onQuickSwitcher?: () => void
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
 * Shortcuts aligned with Federico’s Obsidian vault:
 * Alt+K tema, Alt+I item, Alt+P project, Alt+A account,
 * Alt+S today’s SAL, Alt+L Learn, Alt+N Notes (Daily Note),
 * Alt+C Calendar (Tema due dates),
 * Alt+O quick switcher (avoids Ctrl/Cmd+O/P browser & OS bindings).
 */
export function useAppShortcuts({
  enabled,
  selection,
  dialogOpen,
  onCreate,
  onFlash,
  onSal,
  onLessons,
  onQuickNote,
  onCalendar,
  onQuickSwitcher,
}: Options): void {
  useEffect(() => {
    if (!enabled) return

    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return

      const key = e.key.toLowerCase()

      // Alt+O: parent toggles the switcher (and no-ops if another modal is open).
      if (key === 'o') {
        e.preventDefault()
        e.stopPropagation()
        onQuickSwitcher?.()
        return
      }

      if (dialogOpen) return
      if (!['k', 'i', 'p', 'a', 's', 'l', 'n', 'c'].includes(key)) return

      e.preventDefault()
      e.stopPropagation()

      if (key === 's') {
        onSal?.()
        return
      }

      if (key === 'l') {
        onLessons?.()
        return
      }

      if (key === 'n') {
        onQuickNote?.()
        return
      }

      if (key === 'c') {
        onCalendar?.()
        return
      }

      if (key === 'a') {
        onCreate({ type: 'account' })
        return
      }

      if (key === 'p') {
        // Account optional — CreateDialog picks one when not in context.
        onCreate({
          type: 'project',
          accountId: resolveAccountId(selection) ?? undefined,
        })
        return
      }

      if (key === 'k') {
        const projectId = resolveProjectId(selection)
        if (!projectId) {
          onFlash?.('Open a project to create a tema (Alt+K).')
          return
        }
        onCreate({ type: 'tema', projectId })
        return
      }

      if (key === 'i') {
        const projectId = resolveProjectId(selection)
        if (!projectId) {
          onFlash?.('Open a project or tema to create an item (Alt+I).')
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
  }, [
    enabled,
    selection,
    dialogOpen,
    onCreate,
    onFlash,
    onSal,
    onLessons,
    onQuickNote,
    onCalendar,
    onQuickSwitcher,
  ])
}
