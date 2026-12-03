import { useEffect, useMemo, useState } from 'react'
import type { NavSelection, TreeAccount } from '../db/types'
import {
  IconAccount,
  IconItem,
  IconMoon,
  IconPipeline,
  IconProject,
  IconSal,
  IconSchematic,
  IconSettings,
  IconSun,
  IconTema,
  IconTimeline,
} from './KindIcons'
import { PriorityMark } from './PriorityMark'

type Props = {
  tree: TreeAccount[]
  selection: NavSelection
  onSelect: (sel: NavSelection) => void
  onCreateAccount: () => void
  onCreateProject: (accountId: string) => void
  onCreateTema: (projectId: string) => void
  onCreateItem: (projectId: string, temaId: string | null) => void
  theme: 'light' | 'dark'
  onToggleTheme: () => void
  notesCount?: number
  lessonsCount?: number
}

function itemIconClass(status: string): string {
  if (status === 'done') return 'kind-icon item-icon done'
  if (status === 'suspended') return 'kind-icon item-icon suspended'
  return 'kind-icon item-icon todo'
}

function ItemStatusIcon({ status }: { status: string }) {
  return <IconItem className={itemIconClass(status)} status={status} />
}

function Chevron({ open }: { open: boolean }) {
  return <span className={`chevron ${open ? 'open' : ''}`}>▸</span>
}

function IconCollapse() {
  return (
    <svg className="toolbar-icon" viewBox="0 0 16 16" aria-hidden>
      <rect x="2.5" y="2.5" width="11" height="11" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.25" />
      <path d="M5 8h6" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
    </svg>
  )
}

function IconExpand() {
  return (
    <svg className="toolbar-icon" viewBox="0 0 16 16" aria-hidden>
      <rect x="2.5" y="2.5" width="11" height="11" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.25" />
      <path d="M5 8h6M8 5v6" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
    </svg>
  )
}

function collectTreeIds(tree: TreeAccount[]): string[] {
  const ids: string[] = []
  for (const account of tree) {
    ids.push(account.id)
    for (const project of account.projects) {
      ids.push(project.id)
      for (const tema of project.temi) ids.push(tema.id)
    }
  }
  return ids
}

function collectAccountSubtreeIds(account: TreeAccount): string[] {
  const ids = [account.id]
  for (const project of account.projects) {
    ids.push(project.id)
    for (const tema of project.temi) ids.push(tema.id)
  }
  return ids
}

export function Sidebar({
  tree,
  selection,
  onSelect,
  onCreateAccount,
  onCreateProject,
  onCreateTema,
  onCreateItem,
  theme,
  onToggleTheme,
  notesCount = 0,
  lessonsCount = 0,
}: Props) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})

  const expanded = (id: string) => collapsed[id] !== true

  const toggle = (id: string) => {
    setCollapsed((prev) => ({ ...prev, [id]: prev[id] !== true }))
  }

  const collapseIds = (ids: string[]) => {
    setCollapsed((prev) => {
      const next = { ...prev }
      for (const id of ids) next[id] = true
      return next
    })
  }

  const expandIds = (ids: string[]) => {
    setCollapsed((prev) => {
      const next = { ...prev }
      for (const id of ids) next[id] = false
      return next
    })
  }

  const collapseAll = () => collapseIds(collectTreeIds(tree))
  const expandAll = () => expandIds(collectTreeIds(tree))

  const collapseAccount = (account: TreeAccount) => {
    collapseIds(collectAccountSubtreeIds(account))
  }

  const autoExpandIds = useMemo(() => {
    const ids: string[] = []
    if (
      selection.kind === 'home' ||
      selection.kind === 'schematic' ||
      selection.kind === 'pipeline' ||
      selection.kind === 'timeline' ||
      selection.kind === 'settings' ||
      selection.kind === 'notes' ||
      selection.kind === 'note' ||
      selection.kind === 'lessons' ||
      selection.kind === 'lesson' ||
      selection.kind === 'sals' ||
      selection.kind === 'sal'
    ) {
      return ids
    }
    for (const account of tree) {
      if (selection.kind === 'account' && selection.id === account.id) {
        ids.push(account.id)
      }
      for (const project of account.projects) {
        const underProject =
          (selection.kind === 'project' && selection.id === project.id) ||
          project.temi.some(
            (t) =>
              (selection.kind === 'tema' && selection.id === t.id) ||
              t.items.some((i) => selection.kind === 'item' && selection.id === i.id),
          ) ||
          project.looseItems.some(
            (i) => selection.kind === 'item' && selection.id === i.id,
          )
        if (underProject || (selection.kind === 'account' && selection.id === account.id)) {
          ids.push(account.id)
        }
        if (underProject) ids.push(project.id)
        for (const tema of project.temi) {
          if (
            (selection.kind === 'tema' && selection.id === tema.id) ||
            tema.items.some((i) => selection.kind === 'item' && selection.id === i.id)
          ) {
            ids.push(tema.id)
          }
        }
      }
    }
    return ids
  }, [selection, tree])

  useEffect(() => {
    if (!autoExpandIds.length) return
    setCollapsed((prev) => {
      const next = { ...prev }
      let changed = false
      for (const id of autoExpandIds) {
        if (next[id] === true) {
          next[id] = false
          changed = true
        }
      }
      return changed ? next : prev
    })
  }, [autoExpandIds])

  const isSel = (kind: NavSelection['kind'], id?: string) => {
    if (selection.kind !== kind) return false
    if (
      kind === 'home' ||
      kind === 'schematic' ||
      kind === 'pipeline' ||
      kind === 'timeline' ||
      kind === 'settings' ||
      kind === 'notes' ||
      kind === 'lessons' ||
      kind === 'sals'
    ) {
      return true
    }
    return 'id' in selection && selection.id === id
  }

  return (
    <aside className="sidebar">
      <div className="brand">
        <button
          type="button"
          className={`ghost ${isSel('home') ? 'active' : ''}`}
          style={{ flex: 1, justifyContent: 'flex-start', border: 0, padding: '0.1rem 0' }}
          onClick={() => onSelect({ kind: 'home' })}
        >
          <span className="brand-mark">MTCO</span>
        </button>
        <div className="brand-nav">
          <button
            type="button"
            className={`nav-icon-btn ${isSel('schematic') ? 'active' : ''}`}
            onClick={() => onSelect({ kind: 'schematic' })}
            title="Schematic"
            aria-label="Schematic"
          >
            <IconSchematic />
          </button>
          <button
            type="button"
            className={`nav-icon-btn ${selection.kind === 'pipeline' ? 'active' : ''}`}
            onClick={() => onSelect({ kind: 'pipeline' })}
            title="Pipeline"
            aria-label="Pipeline"
          >
            <IconPipeline />
          </button>
          <button
            type="button"
            className={`nav-icon-btn ${selection.kind === 'timeline' ? 'active' : ''}`}
            onClick={() => onSelect({ kind: 'timeline' })}
            title="Timeline"
            aria-label="Timeline"
          >
            <IconTimeline />
          </button>
          <button
            type="button"
            className={`nav-icon-btn ${selection.kind === 'sals' || selection.kind === 'sal' ? 'active' : ''}`}
            onClick={() => onSelect({ kind: 'sals' })}
            title="SAL"
            aria-label="SAL"
          >
            <IconSal />
          </button>
          <button
            type="button"
            className={`nav-icon-btn ${selection.kind === 'settings' ? 'active' : ''}`}
            onClick={() => onSelect({ kind: 'settings' })}
            title="Settings"
            aria-label="Settings"
          >
            <IconSettings />
          </button>
          <button
            type="button"
            className="nav-icon-btn"
            onClick={onToggleTheme}
            title={theme === 'light' ? 'Dark theme' : 'Light theme'}
            aria-label={theme === 'light' ? 'Dark theme' : 'Light theme'}
          >
            {theme === 'light' ? <IconMoon /> : <IconSun />}
          </button>
        </div>
      </div>

      <div className="sidebar-section-links">
        <button
          type="button"
          className={`side-link ${selection.kind === 'notes' || selection.kind === 'note' ? 'active' : ''}`}
          onClick={() => onSelect({ kind: 'notes' })}
        >
          Notes{notesCount ? ` · ${notesCount}` : ''}
        </button>
        <button
          type="button"
          className={`side-link ${selection.kind === 'lessons' || selection.kind === 'lesson' ? 'active' : ''}`}
          onClick={() => onSelect({ kind: 'lessons' })}
        >
          Lessons{lessonsCount ? ` · ${lessonsCount}` : ''}
        </button>
      </div>

      <div className="sidebar-toolbar">
        <span className="sidebar-label">Accounts</span>
        <div className="toolbar-actions">
          <button
            type="button"
            className="ghost tiny-icon"
            onClick={collapseAll}
            title="Collapse all"
            aria-label="Collapse all"
          >
            <IconCollapse />
          </button>
          <button
            type="button"
            className="ghost tiny-icon"
            onClick={expandAll}
            title="Expand all"
            aria-label="Expand all"
          >
            <IconExpand />
          </button>
          <button type="button" className="ghost" onClick={onCreateAccount} title="New account">
            +
          </button>
        </div>
      </div>

      <nav className="tree">
        {tree.length === 0 && (
          <p className="empty-hint">No accounts yet. Create one to get started.</p>
        )}
        {tree.map((account) => {
          const accountOpen = expanded(account.id)
          return (
            <div key={account.id} className="tree-account">
              <div className="tree-row">
                <button
                  type="button"
                  className="ghost tiny twisty"
                  title={accountOpen ? 'Collapse' : 'Expand'}
                  onClick={() => toggle(account.id)}
                >
                  <Chevron open={accountOpen} />
                </button>
                <button
                  type="button"
                  className={`tree-btn account ${isSel('account', account.id) ? 'active' : ''}`}
                  onClick={() => onSelect({ kind: 'account', id: account.id })}
                >
                  <IconAccount className="kind-icon" />
                  <span className="tree-label">{account.name}</span>
                </button>
                <button
                  type="button"
                  className="ghost tiny-icon account-collapse"
                  title="Collapse this account"
                  aria-label="Collapse this account"
                  onClick={() => collapseAccount(account)}
                >
                  <IconCollapse />
                </button>
                <button
                  type="button"
                  className="ghost tiny"
                  title="New project"
                  onClick={() => onCreateProject(account.id)}
                >
                  +
                </button>
              </div>

              {accountOpen && (
                <div className="tree-children level-1">
                  {account.projects.map((project) => {
                    const projectOpen = expanded(project.id)
                    return (
                      <div key={project.id} className="tree-project">
                        <div className="tree-row">
                          <button
                            type="button"
                            className="ghost tiny twisty"
                            title={projectOpen ? 'Collapse' : 'Expand'}
                            onClick={() => toggle(project.id)}
                          >
                            <Chevron open={projectOpen} />
                          </button>
                          <button
                            type="button"
                            className={`tree-btn project ${isSel('project', project.id) ? 'active' : ''}`}
                            onClick={() => onSelect({ kind: 'project', id: project.id })}
                          >
                            <IconProject className="kind-icon" />
                            <span className="tree-label">{project.name}</span>
                          </button>
                          <button
                            type="button"
                            className="ghost tiny"
                            title="New tema"
                            onClick={() => onCreateTema(project.id)}
                          >
                            +
                          </button>
                        </div>

                        {projectOpen && (
                          <div className="tree-children level-2">
                            {project.temi.map((tema) => {
                              const temaOpen = expanded(tema.id)
                              return (
                                <div key={tema.id} className="tree-cluster">
                                  <div className="tree-row">
                                    <button
                                      type="button"
                                      className="ghost tiny twisty"
                                      title={temaOpen ? 'Collapse' : 'Expand'}
                                      onClick={() => toggle(tema.id)}
                                    >
                                      <Chevron open={temaOpen} />
                                    </button>
                                    <button
                                      type="button"
                                      className={`tree-btn cluster ${isSel('tema', tema.id) ? 'active' : ''}`}
                                      onClick={() => onSelect({ kind: 'tema', id: tema.id })}
                                    >
                                      <IconTema className="kind-icon" />
                                      <span className="tree-label">{tema.title}</span>
                                    </button>
                                    <button
                                      type="button"
                                      className="ghost tiny"
                                      title="New item"
                                      onClick={() => onCreateItem(project.id, tema.id)}
                                    >
                                      +
                                    </button>
                                  </div>
                                  {temaOpen && (
                                    <div className="tree-children level-3">
                                      {tema.items.map((item) => (
                                        <button
                                          key={item.id}
                                          type="button"
                                          className={`tree-btn item ${isSel('item', item.id) ? 'active' : ''}`}
                                          onClick={() => onSelect({ kind: 'item', id: item.id })}
                                        >
                                          <ItemStatusIcon status={item.status} />
                                          <span className="item-title">
                                            {item.top_priority ? (
                                              <PriorityMark className="priority-mark inline" size={11} />
                                            ) : null}
                                            {item.title}
                                          </span>
                                        </button>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )
                            })}

                            {project.looseItems.length > 0 && (
                              <div className="tree-cluster">
                                <div className="tree-loose-label">Quick Items</div>
                                <div className="tree-children level-3">
                                  {project.looseItems.map((item) => (
                                    <button
                                      key={item.id}
                                      type="button"
                                      className={`tree-btn item ${isSel('item', item.id) ? 'active' : ''}`}
                                      onClick={() => onSelect({ kind: 'item', id: item.id })}
                                    >
                                      <ItemStatusIcon status={item.status} />
                                      <span className="item-title">
                                        {item.top_priority ? (
                                          <PriorityMark className="priority-mark inline" size={11} />
                                        ) : null}
                                        {item.title}
                                      </span>
                                    </button>
                                  ))}
                                  <button
                                    type="button"
                                    className="tree-btn add-inline"
                                    onClick={() => onCreateItem(project.id, null)}
                                  >
                                    + Quick Item
                                  </button>
                                </div>
                              </div>
                            )}

                            {project.temi.length === 0 && project.looseItems.length === 0 && (
                              <button
                                type="button"
                                className="tree-btn add-inline"
                                onClick={() => onCreateItem(project.id, null)}
                              >
                                + Quick Item
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </nav>
    </aside>
  )
}
