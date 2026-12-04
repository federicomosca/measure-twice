import {
  getAccount,
  getItem,
  getLesson,
  getNote,
  getProject,
  getSal,
  getTema,
} from '../db/queries'
import type { NavSelection } from '../db/types'

/** Stable key for equality / history dedupe. */
export function navKey(sel: NavSelection): string {
  if ('id' in sel) return `${sel.kind}:${sel.id}`
  return sel.kind
}

/** Short English label for Back / chrome (not internal kind ids). */
export function navTitle(sel: NavSelection): string {
  switch (sel.kind) {
    case 'home':
      return 'Workspace'
    case 'schematic':
      return 'Next steps'
    case 'pipeline':
      return 'Pipeline'
    case 'timeline':
      return 'Timeline'
    case 'settings':
      return 'Settings'
    case 'notes':
      return 'Notes'
    case 'scratch':
      return 'Quick Note'
    case 'note':
      return getNote(sel.id)?.title || 'Note'
    case 'lessons':
      return 'Lessons'
    case 'lesson':
      return getLesson(sel.id)?.title || 'Lesson'
    case 'sals':
      return 'SAL'
    case 'sal': {
      const sal = getSal(sel.id)
      return sal ? `SAL ${sal.day}` : 'SAL'
    }
    case 'accounts':
      return 'Accounts'
    case 'account':
      return getAccount(sel.id)?.name || 'Account'
    case 'archive':
      return 'Archive'
    case 'project':
      return getProject(sel.id)?.name || 'Project'
    case 'tema':
      return getTema(sel.id)?.title || 'Tema'
    case 'item':
      return getItem(sel.id)?.title || 'Item'
  }
}
