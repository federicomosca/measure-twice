import { useEffect, useMemo, useState, type DragEvent } from 'react'
import type { NavSelection, TreeAccount } from '../db/types'
import {
  IconAccount,
  IconBook,
  IconBrand,
  IconItem,
  IconPage,
  IconPenLine,
  IconPipeline,
  IconProject,
  IconSal,
  IconSchematic,
  IconSettings,
  IconTema,
  IconTimeline,
} from './KindIcons'
import { ItemTypeTag } from './ItemTypeTag'

type Props = {
  tree: TreeAccount[]
  selection: NavSelection
  onSelect: (sel: NavSelection) => void
  onCreateAccount: () => void
  onCreateProject: (accountId: string) => void
  onCreateTema: (projectId: string) => void
  onCreateItem: (projectId: string, temaId: string | null) => void
  onMoveProject?: (projectId: string, accountId: string) => void
  onMoveTema?: (temaId: string, projectId: string) => void
  onMoveItem?: (itemId: string, projectId: string, temaId: string | null) => void
  notesCount?: number
  lessonsCount?: number
  onQuickNote?: () => void
}

type DragPayload =
  | { kind: 'project'; id: string }
  | { kind: 'tema'; id: string }
  | { kind: 'item'; id: string }

const DND_MIME = 'application/x-mtco-tree'

function itemIconClass(status: string): string {
  if (status === 'done') return 'kind-icon item-icon done'
  if (status === 'suspended') return 'kind-icon item-icon suspended'
  return 'kind-icon item-icon todo'
}

function ItemStatusIcon({
  status,
  priority,
}: {
  status: string
  priority?: boolean
}) {
  return (
    <IconItem
      className={itemIconClass(status)}
      status={status}
      priority={priority}
    />
  )
}

function Chevron({ open }: { open: boolean }) {
  return <span className={`chevron ${open ? 'open' : ''}`}>▸</span>
}

/** Obsidian-style collapse — chevrons converging (Lucide chevrons-down-up). */
function IconCollapse() {
  return (
    <svg className="toolbar-icon" viewBox="0 0 16 16" aria-hidden>
      <path
        d="M4.5 10.75 8 7.25l3.5 3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4.5 5.25 8 8.75l3.5-3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** Obsidian-style expand — chevrons diverging (Lucide chevrons-up-down). */
function IconExpand() {
  return (
    <svg className="toolbar-icon" viewBox="0 0 16 16" aria-hidden>
      <path
        d="M4.5 6.75 8 3.25l3.5 3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4.5 9.25 8 12.75l3.5-3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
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

function readPayload(e: DragEvent): DragPayload | null {
  try {
    const raw = e.dataTransfer.getData(DND_MIME) || e.dataTransfer.getData('text/plain')
    if (!raw) return null
    const data = JSON.parse(raw) as DragPayload
    if (data?.kind === 'project' || data?.kind === 'tema' || data?.kind === 'item') {
      return data
    }
  } catch {
    /* ignore */
  }
  return null
}

function setPayload(e: DragEvent, payload: DragPayload) {
  const raw = JSON.stringify(payload)
  e.dataTransfer.setData(DND_MIME, raw)
  e.dataTransfer.setData('text/plain', raw)
  e.dataTransfer.effectAllowed = 'move'
}

export function Sidebar({
  tree,
  selection,
  onSelect,
  onCreateAccount,
  onCreateProject,
  onCreateTema,
  onCreateItem,
  onMoveProject,
  onMoveTema,
  onMoveItem,
  notesCount = 0,
  lessonsCount = 0,
  onQuickNote,
}: Props) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  const [dropTarget, setDropTarget] = useState<string | null>(null)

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
      for (const id of ids) delete next[id]
      return next
    })
  }

  const allIds = useMemo(() => collectTreeIds(tree), [tree])

  useEffect(() => {
    // Expand ancestors so the selection stays visible — do not force-open the
    // selected Account/Project/Tema itself (name click toggles that).
    if (selection.kind === 'project') {
      const acc = tree.find((a) => a.projects.some((p) => p.id === selection.id))
      if (acc) expandIds([acc.id])
    }
    if (selection.kind === 'tema') {
      for (const a of tree) {
        for (const p of a.projects) {
          if (p.temi.some((t) => t.id === selection.id)) {
            expandIds([a.id, p.id])
            return
          }
        }
      }
    }
    if (selection.kind === 'item') {
      for (const a of tree) {
        for (const p of a.projects) {
          if (p.looseItems.some((i) => i.id === selection.id)) {
            expandIds([a.id, p.id])
            return
          }
          for (const t of p.temi) {
            if (t.items.some((i) => i.id === selection.id)) {
              expandIds([a.id, p.id, t.id])
              return
            }
          }
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selection, tree])

  const collapseAll = () => collapseIds(allIds)
  const expandAll = () => expandIds(allIds)
  const collapseAccount = (account: TreeAccount) =>
    collapseIds(collectAccountSubtreeIds(account))

  const isSel = (kind: NavSelection['kind'], id?: string) => {
    if (selection.kind !== kind) return false
    if (kind === 'home' || kind === 'schematic' || kind === 'pipeline' || kind === 'timeline' || kind === 'settings' || kind === 'notes' || kind === 'scratch' || kind === 'lessons' || kind === 'sals') {
      return true
    }
    return 'id' in selection && selection.id === id
  }

  /** Name click: select + toggle expand for folders. */
  const selectAndToggle = (
    kind: 'account' | 'project' | 'tema',
    id: string,
  ) => {
    onSelect({ kind, id })
    toggle(id)
  }

  const allowDrop = (
    e: DragEvent,
    accepts: Array<DragPayload['kind']>,
  ) => {
    const types = Array.from(e.dataTransfer.types)
    if (types.includes(DND_MIME) || types.includes('text/plain')) {
      e.preventDefault()
      e.dataTransfer.dropEffect = 'move'
    }
    // refine with payload when available (some browsers only expose on drop)
    void accepts
  }

  const onDropAccount = (e: DragEvent, accountId: string) => {
    e.preventDefault()
    e.stopPropagation()
    setDropTarget(null)
    const payload = readPayload(e)
    if (!payload || payload.kind !== 'project') return
    onMoveProject?.(payload.id, accountId)
  }

  const onDropProject = (e: DragEvent, projectId: string) => {
    e.preventDefault()
    e.stopPropagation()
    setDropTarget(null)
    const payload = readPayload(e)
    if (!payload) return
    if (payload.kind === 'tema') onMoveTema?.(payload.id, projectId)
    if (payload.kind === 'item') onMoveItem?.(payload.id, projectId, null)
  }

  const onDropTema = (e: DragEvent, projectId: string, temaId: string) => {
    e.preventDefault()
    e.stopPropagation()
    setDropTarget(null)
    const payload = readPayload(e)
    if (!payload || payload.kind !== 'item') return
    onMoveItem?.(payload.id, projectId, temaId)
  }

  return (
    <aside className="sidebar">
      <div className="brand">
        <button
          type="button"
          className={`ghost brand-home ${isSel('home') ? 'active' : ''}`}
          onClick={() => onSelect({ kind: 'home' })}
        >
          <IconBrand className="brand-logo" title="MTCO — measure twice, cut once" />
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
        </div>
      </div>

      <div className="sidebar-section-icons" role="group" aria-label="Notes and lessons">
        <button
          type="button"
          className={`side-icon-btn ${selection.kind === 'lessons' || selection.kind === 'lesson' ? 'active' : ''}`}
          onClick={() => onSelect({ kind: 'lessons' })}
          title={lessonsCount ? `Lessons · ${lessonsCount}` : 'Lessons'}
          aria-label={lessonsCount ? `Lessons, ${lessonsCount}` : 'Lessons'}
        >
          <IconBook />
        </button>
        <button
          type="button"
          className={`side-icon-btn ${selection.kind === 'notes' || selection.kind === 'note' ? 'active' : ''}`}
          onClick={() => onSelect({ kind: 'notes' })}
          title={notesCount ? `Notes · ${notesCount}` : 'Notes'}
          aria-label={notesCount ? `Notes, ${notesCount}` : 'Notes'}
        >
          <IconPage />
        </button>
        <button
          type="button"
          className={`side-icon-btn ${selection.kind === 'scratch' ? 'active' : ''}`}
          onClick={() => onQuickNote?.()}
          disabled={!onQuickNote}
          title="Today’s Quick Note"
          aria-label="Today’s Quick Note"
        >
          <IconPenLine />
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
          const accountDrop = dropTarget === `account:${account.id}`
          return (
            <div key={account.id} className="tree-account">
              <div
                className={`tree-row ${accountDrop ? 'drop-target' : ''}`}
                onDragOver={(e) => {
                  allowDrop(e, ['project'])
                  setDropTarget(`account:${account.id}`)
                }}
                onDragLeave={() => setDropTarget(null)}
                onDrop={(e) => onDropAccount(e, account.id)}
              >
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
                  onClick={() => selectAndToggle('account', account.id)}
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
                    const projectDrop = dropTarget === `project:${project.id}`
                    return (
                      <div key={project.id} className="tree-project">
                        <div
                          className={`tree-row ${projectDrop ? 'drop-target' : ''}`}
                          onDragOver={(e) => {
                            allowDrop(e, ['tema', 'item'])
                            setDropTarget(`project:${project.id}`)
                          }}
                          onDragLeave={() => setDropTarget(null)}
                          onDrop={(e) => onDropProject(e, project.id)}
                        >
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
                            draggable
                            onDragStart={(e) => {
                              setPayload(e, { kind: 'project', id: project.id })
                            }}
                            onClick={() => selectAndToggle('project', project.id)}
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
                              const temaDrop = dropTarget === `tema:${tema.id}`
                              return (
                                <div key={tema.id} className="tree-cluster">
                                  <div
                                    className={`tree-row ${temaDrop ? 'drop-target' : ''}`}
                                    onDragOver={(e) => {
                                      allowDrop(e, ['item'])
                                      setDropTarget(`tema:${tema.id}`)
                                    }}
                                    onDragLeave={() => setDropTarget(null)}
                                    onDrop={(e) => onDropTema(e, project.id, tema.id)}
                                  >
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
                                      draggable
                                      onDragStart={(e) => {
                                        setPayload(e, { kind: 'tema', id: tema.id })
                                      }}
                                      onClick={() => selectAndToggle('tema', tema.id)}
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
                                          draggable
                                          onDragStart={(e) => {
                                            setPayload(e, { kind: 'item', id: item.id })
                                          }}
                                          onClick={() => onSelect({ kind: 'item', id: item.id })}
                                        >
                                          <ItemStatusIcon
                                            status={item.status}
                                            priority={item.top_priority}
                                          />
                                          <ItemTypeTag type={item.item_type} />
                                          <span className="item-title">{item.title}</span>
                                        </button>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )
                            })}

                            <div
                              className={`tree-cluster ${dropTarget === `quick:${project.id}` ? 'drop-target' : ''}`}
                              onDragOver={(e) => {
                                allowDrop(e, ['item'])
                                setDropTarget(`quick:${project.id}`)
                              }}
                              onDragLeave={() => setDropTarget(null)}
                              onDrop={(e) => onDropProject(e, project.id)}
                            >
                              {project.looseItems.length > 0 ? (
                                <>
                                  <div className="tree-loose-label">Quick Items</div>
                                  <div className="tree-children level-3">
                                    {project.looseItems.map((item) => (
                                      <button
                                        key={item.id}
                                        type="button"
                                        className={`tree-btn item ${isSel('item', item.id) ? 'active' : ''}`}
                                        draggable
                                        onDragStart={(e) => {
                                          setPayload(e, { kind: 'item', id: item.id })
                                        }}
                                        onClick={() => onSelect({ kind: 'item', id: item.id })}
                                      >
                                        <ItemStatusIcon
                                          status={item.status}
                                          priority={item.top_priority}
                                        />
                                        <ItemTypeTag type={item.item_type} />
                                        <span className="item-title">{item.title}</span>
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
                                </>
                              ) : (
                                <button
                                  type="button"
                                  className="tree-btn add-inline"
                                  onClick={() => onCreateItem(project.id, null)}
                                >
                                  + Quick Item
                                </button>
                              )}
                            </div>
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
