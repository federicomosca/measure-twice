import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent,
} from 'react'
import type { NavSelection, TreeAccount } from '../db/types'
import mtcoLogo from '../assets/mtco-logo-temp.png'
import {
  IconAccount,
  IconBook,
  IconItem,
  IconPage,
  IconPenLine,
  IconPipeline,
  IconProject,
  IconQuickItems,
  IconSal,
  IconCollapse,
  IconExpand,
  IconHotFlame,
  IconSchematic,
  IconSettings,
  IconTema,
  IconTimeline,
} from './KindIcons'
import { ItemTypeTag } from './ItemTypeTag'

type FlatProject = TreeAccount['projects'][number] & {
  accountId: string
  accountColor: string
}

type AccountProjectGroup = {
  id: string
  name: string
  color: string
  projects: FlatProject[]
}

type Props = {
  tree: TreeAccount[]
  selection: NavSelection
  onSelect: (sel: NavSelection) => void
  /** Opens new-project dialog (account chosen in dialog or from account page). */
  onCreateProject: (accountId?: string) => void
  onCreateTema: (projectId: string) => void
  onCreateItem: (projectId: string, temaId: string | null) => void
  onMoveTema?: (temaId: string, projectId: string) => void
  onMoveItem?: (itemId: string, projectId: string, temaId: string | null) => void
  notesCount?: number
  lessonsCount?: number
  onQuickNote?: () => void
  /** Opens today’s SAL directly (sidebar SAL icon). */
  onOpenTodaySal?: () => void
}

type DragPayload =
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

/** Visual Account groups with projects A–Z inside each (Account stays an attribute). */
function groupProjectsByAccount(tree: TreeAccount[]): AccountProjectGroup[] {
  return tree
    .map((account) => ({
      id: account.id,
      name: account.name,
      color: account.color,
      projects: [...account.projects]
        .map((project) => ({
          ...project,
          accountId: account.id,
          accountColor: account.color,
        }))
        .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })),
    }))
    .filter((group) => group.projects.length > 0)
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
}

function collectProjectTreeIds(projects: FlatProject[]): string[] {
  const ids: string[] = []
  for (const project of projects) {
    ids.push(project.id)
    for (const tema of project.temi) ids.push(tema.id)
  }
  return ids
}

function readPayload(e: DragEvent): DragPayload | null {
  try {
    const raw =
      e.dataTransfer.getData(DND_MIME) || e.dataTransfer.getData('text/plain')
    if (!raw) return null
    const data = JSON.parse(raw) as DragPayload
    if (data?.kind === 'tema' || data?.kind === 'item') return data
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
  onCreateProject,
  onCreateTema,
  onCreateItem,
  onMoveTema,
  onMoveItem,
  notesCount = 0,
  lessonsCount = 0,
  onQuickNote,
  onOpenTodaySal,
}: Props) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  const [dropTarget, setDropTarget] = useState<string | null>(null)
  /** Todo-only expand defaults applied once per app open. */
  const [defaultsReady, setDefaultsReady] = useState(false)
  const defaultsAppliedRef = useRef(false)

  const accountGroups = useMemo(() => groupProjectsByAccount(tree), [tree])
  const projects = useMemo(
    () => accountGroups.flatMap((group) => group.projects),
    [accountGroups],
  )
  const hotProjects = useMemo(
    () =>
      projects
        .filter((project) => project.hot)
        .sort((a, b) =>
          a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
        ),
    [projects],
  )
  const allIds = useMemo(() => collectProjectTreeIds(projects), [projects])

  // Until defaults land, keep everything collapsed (avoids expand-all flash).
  const expanded = (id: string) =>
    defaultsReady ? collapsed[id] !== true : false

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

  useEffect(() => {
    if (defaultsAppliedRef.current || projects.length === 0) return
    defaultsAppliedRef.current = true
    const next: Record<string, boolean> = {}
    for (const project of projects) {
      const projectHasTodo =
        project.looseItems.some((i) => i.status === 'todo') ||
        project.temi.some((t) => t.items.some((i) => i.status === 'todo'))
      if (!projectHasTodo) next[project.id] = true
      for (const tema of project.temi) {
        const temaHasTodo = tema.items.some((i) => i.status === 'todo')
        if (!temaHasTodo) next[tema.id] = true
      }
    }
    setCollapsed(next)
    setDefaultsReady(true)
  }, [projects])

  useEffect(() => {
    if (selection.kind === 'tema') {
      for (const p of projects) {
        if (p.temi.some((t) => t.id === selection.id)) {
          expandIds([p.id])
          return
        }
      }
    }
    if (selection.kind === 'item') {
      for (const p of projects) {
        if (p.looseItems.some((i) => i.id === selection.id)) {
          expandIds([p.id])
          return
        }
        for (const t of p.temi) {
          if (t.items.some((i) => i.id === selection.id)) {
            expandIds([p.id, t.id])
            return
          }
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selection, projects])

  const collapseAll = () => collapseIds(allIds)
  const expandAll = () => expandIds(allIds)

  const isSel = (kind: NavSelection['kind'], id?: string) => {
    if (selection.kind !== kind) return false
    if (
      kind === 'home' ||
      kind === 'schematic' ||
      kind === 'pipeline' ||
      kind === 'timeline' ||
      kind === 'settings' ||
      kind === 'notes' ||
      kind === 'scratch' ||
      kind === 'lessons' ||
      kind === 'sals' ||
      kind === 'accounts' ||
      kind === 'archive'
    ) {
      return true
    }
    return 'id' in selection && selection.id === id
  }

  const selectAndToggle = (kind: 'project' | 'tema', id: string) => {
    onSelect({ kind, id })
    toggle(id)
  }

  const allowDrop = (e: DragEvent) => {
    const types = Array.from(e.dataTransfer.types)
    if (types.includes(DND_MIME) || types.includes('text/plain')) {
      e.preventDefault()
      e.dataTransfer.dropEffect = 'move'
    }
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
          <img
            className="brand-logo"
            src={mtcoLogo}
            alt=""
            title="MTCO — measure twice, cut once"
            width={24}
            height={24}
            draggable={false}
          />
          <span className="brand-mark">MTCO</span>
        </button>
        <div className="brand-nav">
          <button
            type="button"
            className={`nav-icon-btn ${selection.kind === 'timeline' ? 'active' : ''}`}
            onClick={() => onSelect({ kind: 'timeline' })}
            title="Last 7 days"
            aria-label="Last 7 days"
          >
            <IconTimeline />
          </button>
          <button
            type="button"
            className={`nav-icon-btn ${
              selection.kind === 'accounts' || selection.kind === 'account'
                ? 'active'
                : ''
            }`}
            onClick={() => onSelect({ kind: 'accounts' })}
            title="Accounts"
            aria-label="Accounts"
          >
            <IconAccount />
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

      <div className="sidebar-nav-grid" role="navigation" aria-label="Primary">
        <button
          type="button"
          className={`side-icon-btn ${isSel('schematic') ? 'active' : ''}`}
          onClick={() => onSelect({ kind: 'schematic' })}
          title="Next steps"
          aria-label="Next steps"
        >
          <IconSchematic />
        </button>
        <button
          type="button"
          className={`side-icon-btn ${selection.kind === 'pipeline' ? 'active' : ''}`}
          onClick={() => onSelect({ kind: 'pipeline' })}
          title="Pipeline"
          aria-label="Pipeline"
        >
          <IconPipeline />
        </button>
        <button
          type="button"
          className={`side-icon-btn ${
            selection.kind === 'sals' || selection.kind === 'sal' ? 'active' : ''
          }`}
          onClick={() =>
            onOpenTodaySal ? onOpenTodaySal() : onSelect({ kind: 'sals' })
          }
          title="Today’s SAL"
          aria-label="Today’s SAL"
        >
          <IconSal />
        </button>
        <button
          type="button"
          className={`side-icon-btn ${
            selection.kind === 'notes' || selection.kind === 'note' ? 'active' : ''
          }`}
          onClick={() => onSelect({ kind: 'notes' })}
          title={notesCount ? `Notes · ${notesCount}` : 'Notes'}
          aria-label={notesCount ? `Notes, ${notesCount}` : 'Notes'}
        >
          <IconPage />
        </button>
        <button
          type="button"
          className={`side-icon-btn ${
            selection.kind === 'lessons' || selection.kind === 'lesson'
              ? 'active'
              : ''
          }`}
          onClick={() => onSelect({ kind: 'lessons' })}
          title={lessonsCount ? `Lessons · ${lessonsCount}` : 'Lessons'}
          aria-label={lessonsCount ? `Lessons, ${lessonsCount}` : 'Lessons'}
        >
          <IconBook />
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
        <span className="sidebar-label">Projects</span>
        <div className="toolbar-actions">
          <button
            type="button"
            className="ghost tiny-icon"
            onClick={collapseAll}
            title="Collapse all"
            aria-label="Collapse all"
          >
            <IconCollapse className="toolbar-icon" />
          </button>
          <button
            type="button"
            className="ghost tiny-icon"
            onClick={expandAll}
            title="Expand all"
            aria-label="Expand all"
          >
            <IconExpand className="toolbar-icon" />
          </button>
          <button
            type="button"
            className="ghost"
            onClick={() => onCreateProject()}
            title="New project"
          >
            +
          </button>
        </div>
      </div>

      <nav className="tree">
        {projects.length === 0 && (
          <p className="empty-hint">
            No projects yet. Add an account from the Accounts icon, then create a
            project.
          </p>
        )}
        {hotProjects.length > 0 && (
          <div className="tree-account-group tree-hot-group">
            <div className="tree-account-heading tree-hot-heading">
              <IconHotFlame className="kind-icon tree-account-heading-icon" />
              <span className="tree-account-heading-label">Hot</span>
            </div>
            {hotProjects.map((project) => (
              <div key={`hot-${project.id}`} className="tree-project">
                <div className="tree-row">
                  <span className="tree-hot-spacer" aria-hidden />
                  <button
                    type="button"
                    className={`tree-btn project ${isSel('project', project.id) ? 'active' : ''}`}
                    style={
                      {
                        ['--account-color']: project.accountColor,
                      } as CSSProperties
                    }
                    onClick={() => onSelect({ kind: 'project', id: project.id })}
                  >
                    <IconHotFlame className="kind-icon tree-hot-flame" />
                    <span className="tree-label">{project.name}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
        {accountGroups.map((group) => (
          <div key={group.id} className="tree-account-group">
            <div
              className="tree-account-heading"
              style={
                {
                  ['--account-color']: group.color,
                } as CSSProperties
              }
            >
              <span
                className="tree-account-dot"
                style={{ background: group.color }}
                aria-hidden
              />
              <IconAccount className="kind-icon tree-account-heading-icon" />
              <span className="tree-account-heading-label">{group.name}</span>
            </div>
            {group.projects.map((project) => {
              const projectOpen = expanded(project.id)
              const projectDrop = dropTarget === `project:${project.id}`
              return (
                <div key={project.id} className="tree-project">
                  <div
                    className={`tree-row ${projectDrop ? 'drop-target' : ''}`}
                    onDragOver={(e) => {
                      allowDrop(e)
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
                      style={
                        {
                          ['--account-color']: project.accountColor,
                        } as CSSProperties
                      }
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
                    <div className="tree-children level-1">
                      {project.temi.map((tema) => {
                        const temaOpen = expanded(tema.id)
                        const temaDrop = dropTarget === `tema:${tema.id}`
                        return (
                          <div key={tema.id} className="tree-cluster">
                            <div
                              className={`tree-row ${temaDrop ? 'drop-target' : ''}`}
                              onDragOver={(e) => {
                                allowDrop(e)
                                setDropTarget(`tema:${tema.id}`)
                              }}
                              onDragLeave={() => setDropTarget(null)}
                              onDrop={(e) =>
                                onDropTema(e, project.id, tema.id)
                              }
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
                                onClick={() =>
                                  selectAndToggle('tema', tema.id)
                                }
                              >
                                <IconTema className="kind-icon" />
                                <span className="tree-label">{tema.title}</span>
                              </button>
                              <button
                                type="button"
                                className="ghost tiny"
                                title="New item"
                                onClick={() =>
                                  onCreateItem(project.id, tema.id)
                                }
                              >
                                +
                              </button>
                            </div>
                            {temaOpen && (
                              <div className="tree-children level-2">
                                {tema.items.map((item) => (
                                  <button
                                    key={item.id}
                                    type="button"
                                    className={`tree-btn item ${isSel('item', item.id) ? 'active' : ''}`}
                                    draggable
                                    onDragStart={(e) => {
                                      setPayload(e, {
                                        kind: 'item',
                                        id: item.id,
                                      })
                                    }}
                                    onClick={() =>
                                      onSelect({ kind: 'item', id: item.id })
                                    }
                                  >
                                    <ItemStatusIcon
                                      status={item.status}
                                      priority={item.top_priority}
                                    />
                                    <ItemTypeTag type={item.item_type} />
                                    <span className="item-title">
                                      {item.title}
                                    </span>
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
                          allowDrop(e)
                          setDropTarget(`quick:${project.id}`)
                        }}
                        onDragLeave={() => setDropTarget(null)}
                        onDrop={(e) => onDropProject(e, project.id)}
                      >
                        {project.looseItems.length > 0 ? (
                          <>
                            <div className="tree-loose-label">
                              <IconQuickItems className="kind-icon" />
                              Quick Items
                            </div>
                            <div className="tree-children level-2">
                              {project.looseItems.map((item) => (
                                <button
                                  key={item.id}
                                  type="button"
                                  className={`tree-btn item ${isSel('item', item.id) ? 'active' : ''}`}
                                  draggable
                                  onDragStart={(e) => {
                                    setPayload(e, {
                                      kind: 'item',
                                      id: item.id,
                                    })
                                  }}
                                  onClick={() =>
                                    onSelect({ kind: 'item', id: item.id })
                                  }
                                >
                                  <ItemStatusIcon
                                    status={item.status}
                                    priority={item.top_priority}
                                  />
                                  <ItemTypeTag type={item.item_type} />
                                  <span className="item-title">
                                    {item.title}
                                  </span>
                                </button>
                              ))}
                              <button
                                type="button"
                                className="tree-btn add-inline"
                                onClick={() => onCreateItem(project.id, null)}
                              >
                                <IconQuickItems className="kind-icon" />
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
                            <IconQuickItems className="kind-icon" />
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
        ))}
        <button
          type="button"
          className={`tree-archive-link ${isSel('archive') ? 'active' : ''}`}
          onClick={() => onSelect({ kind: 'archive' })}
        >
          Archive
        </button>
      </nav>
    </aside>
  )
}
