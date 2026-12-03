import { useCallback, useEffect, useMemo, useState } from 'react'
import { CreateDialog } from './components/CreateDialog'
import { GraphView } from './components/GraphView'
import { ImportView } from './components/ImportView'
import { ItemEditor } from './components/ItemEditor'
import {
  IconGraph,
  IconPipeline,
  IconProject,
  IconTimeline,
} from './components/KindIcons'
import { NotesEditor } from './components/NotesEditor'
import { PipelineView } from './components/PipelineView'
import { ProjectView } from './components/ProjectView'
import { Sidebar } from './components/Sidebar'
import { StatusMark } from './components/StatusMark'
import { TimelineView } from './components/TimelineView'
import { openDatabase, resetDatabase } from './db/client'
import { downloadJsonFile, exportWorkspaceAsJson } from './db/exportJson'
import { downloadTextFile, exportProjectAsMarkdown } from './db/exportMarkdown'
import { logActivity } from './db/timeAndActivity'
import {
  createAccount,
  createItem,
  createProject,
  createTema,
  getAccount,
  getItem,
  getProject,
  getTema,
  listTemiForProject,
  listTree,
  updateAccount,
  updateItem,
  updateProject,
  updateTema,
} from './db/queries'
import type { NavSelection, TreeAccount } from './db/types'
import {
  useAppShortcuts,
  type ShortcutCreate,
} from './hooks/useAppShortcuts'
import { useTheme } from './hooks/useTheme'
import { formatDateTime } from './lib/formatDate'
import { PriorityMark } from './components/PriorityMark'

type DialogState = ShortcutCreate | null

export default function App() {
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [tree, setTree] = useState<TreeAccount[]>([])
  const [selection, setSelection] = useState<NavSelection>({ kind: 'graph' })
  const [dialog, setDialog] = useState<DialogState>(null)
  const [flash, setFlash] = useState<string | null>(null)
  const [tick, setTick] = useState(0)
  const { theme, toggle: toggleTheme } = useTheme()

  const refresh = useCallback(() => {
    setTree(listTree())
    setTick((t) => t + 1)
  }, [])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        await openDatabase()
        if (cancelled) return
        setTree(listTree())
        setReady(true)
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load database')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const selectedProjectId = useMemo(() => {
    if (selection.kind === 'project') return selection.id
    if (selection.kind === 'tema') return getTema(selection.id)?.project_id ?? null
    if (selection.kind === 'item') return getItem(selection.id)?.project_id ?? null
    return null
  }, [selection, tick])

  const projectBundle = useMemo(() => {
    if (!selectedProjectId) return null
    const project = getProject(selectedProjectId)
    if (!project) return null
    const account = getAccount(project.account_id)
    const accountNode = tree.find((a) => a.id === project.account_id)
    const projectNode = accountNode?.projects.find((p) => p.id === project.id)
    return {
      project,
      account,
      temi: projectNode?.temi ?? [],
      looseItems: projectNode?.looseItems ?? [],
      allTemi: listTemiForProject(project.id),
    }
  }, [selectedProjectId, tree, tick])

  const selectedItem = selection.kind === 'item' ? getItem(selection.id) : null
  const selectedAccount = selection.kind === 'account' ? getAccount(selection.id) : null
  const selectedTema = selection.kind === 'tema' ? getTema(selection.id) : null

  const showFlash = useCallback((message: string) => {
    setFlash(message)
    window.setTimeout(() => setFlash(null), 3200)
  }, [])

  useAppShortcuts({
    enabled: ready && !error,
    selection,
    dialogOpen: dialog != null,
    onCreate: setDialog,
    onFlash: showFlash,
  })

  function handleCreateConfirm(value: string) {
    if (!dialog) return
    if (dialog.type === 'account') {
      const acc = createAccount(value)
      refresh()
      setSelection({ kind: 'account', id: acc.id })
    } else if (dialog.type === 'project') {
      const prj = createProject({ account_id: dialog.accountId, name: value })
      refresh()
      setSelection({ kind: 'project', id: prj.id })
    } else if (dialog.type === 'tema') {
      const tema = createTema(dialog.projectId, value)
      refresh()
      setSelection({ kind: 'tema', id: tema.id })
    } else if (dialog.type === 'item') {
      const itm = createItem({
        project_id: dialog.projectId,
        tema_id: dialog.temaId,
        title: value,
      })
      refresh()
      setSelection({ kind: 'item', id: itm.id })
    }
    setDialog(null)
  }

  if (error) {
    return (
      <div className="boot-error">
        <h1>MTCO</h1>
        <p>{error}</p>
      </div>
    )
  }

  if (!ready) {
    return (
      <div className="boot">
        <div className="boot-brand">MTCO</div>
        <p>Opening workspace…</p>
      </div>
    )
  }

  return (
    <div className="app-shell">
      <Sidebar
        tree={tree}
        selection={selection}
        onSelect={setSelection}
        onCreateAccount={() => setDialog({ type: 'account' })}
        onCreateProject={(accountId) => setDialog({ type: 'project', accountId })}
        onCreateTema={(projectId) => setDialog({ type: 'tema', projectId })}
        onCreateItem={(projectId, temaId) =>
          setDialog({ type: 'item', projectId, temaId })
        }
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <main className="main">
        {selection.kind === 'home' && (
          <div className="pane home-pane">
            <p className="eyebrow">Workspace</p>
            <h1>MTCO</h1>
            <p className="lede">
              Account → Project → Tema → Item. Local-only data. Essential UI,
              Obsidian-like.
            </p>
            <div className="home-stats">
              <div>
                <strong>{tree.length}</strong>
                <span>accounts</span>
              </div>
              <div>
                <strong>{tree.reduce((n, a) => n + a.projects.length, 0)}</strong>
                <span>projects</span>
              </div>
              <div>
                <strong>
                  {tree.reduce(
                    (n, a) =>
                      n +
                      a.projects.reduce(
                        (m, p) =>
                          m +
                          p.looseItems.length +
                          p.temi.reduce((k, t) => k + t.items.length, 0),
                        0,
                      ),
                    0,
                  )}
                </strong>
                <span>items</span>
              </div>
            </div>
            <div className="home-actions">
              <button type="button" onClick={() => setDialog({ type: 'account' })}>
                New account
              </button>
              <button
                type="button"
                className="ghost nav-icon-btn home-nav-icon"
                onClick={() => setSelection({ kind: 'graph' })}
                title="Graph"
                aria-label="Graph"
              >
                <IconGraph />
              </button>
              <button
                type="button"
                className="ghost nav-icon-btn home-nav-icon"
                onClick={() => setSelection({ kind: 'pipeline' })}
                title="Pipeline"
                aria-label="Pipeline"
              >
                <IconPipeline />
              </button>
              <button
                type="button"
                className="ghost nav-icon-btn home-nav-icon"
                onClick={() => setSelection({ kind: 'timeline' })}
                title="Timeline"
                aria-label="Timeline"
              >
                <IconTimeline />
              </button>
              <button
                type="button"
                className="ghost"
                onClick={() => setSelection({ kind: 'import' })}
              >
                Import Obsidian
              </button>
              <button
                type="button"
                className="ghost"
                onClick={() => {
                  const { filename, content } = exportWorkspaceAsJson()
                  downloadJsonFile(filename, content)
                }}
              >
                Export JSON
              </button>
              <button
                type="button"
                className="ghost"
                onClick={() => {
                  if (
                    confirm(
                      'Reset demo data? Local changes will be lost.',
                    )
                  ) {
                    resetDatabase()
                    refresh()
                    setSelection({ kind: 'graph' })
                  }
                }}
              >
                Reset demo seed
              </button>
            </div>
            <div className="shortcuts-card">
              <h2>Shortcuts</h2>
              <ul>
                <li>
                  <kbd>Alt</kbd>+<kbd>K</kbd> new tema
                </li>
                <li>
                  <kbd>Alt</kbd>+<kbd>I</kbd> new item
                </li>
                <li>
                  <kbd>Alt</kbd>+<kbd>P</kbd> new project
                </li>
                <li>
                  <kbd>Alt</kbd>+<kbd>A</kbd> new account
                </li>
              </ul>
              <p className="muted small">
                Like Obsidian: K/I/P use the open context. Alt+S (SAL) and Alt+L
                (Lessons) come after core V1.
              </p>
            </div>
            <p className="muted small">
              Local-only workspace. Graph, Obsidian import, JSON/MD export, 7-day
              timeline + timers, and pipeline view. No cloud sync.
            </p>
          </div>
        )}

        {selection.kind === 'graph' && (
          <GraphView
            tree={tree}
            onBack={() => setSelection({ kind: 'home' })}
            onOpenAccount={(id) => setSelection({ kind: 'account', id })}
            onOpenProject={(id) => setSelection({ kind: 'project', id })}
            onOpenTema={(id) => setSelection({ kind: 'tema', id })}
            onOpenItem={(id) => setSelection({ kind: 'item', id })}
          />
        )}

        {selection.kind === 'pipeline' && (
          <PipelineView
            tree={tree}
            onBack={() => setSelection({ kind: 'home' })}
            onOpenItem={(id) => setSelection({ kind: 'item', id })}
          />
        )}

        {selection.kind === 'timeline' && (
          <TimelineView
            tree={tree}
            onBack={() => setSelection({ kind: 'home' })}
            onOpenItem={(id) => setSelection({ kind: 'item', id })}
          />
        )}

        {selection.kind === 'import' && (
          <ImportView
            onBack={() => setSelection({ kind: 'home' })}
            onImported={refresh}
          />
        )}

        {selection.kind === 'account' && selectedAccount && (
          <div className="pane account-pane">
            <header className="pane-header">
              <div>
                <p className="eyebrow">Account</p>
                <h1>{selectedAccount.name}</h1>
              </div>
              <button
                type="button"
                onClick={() => setDialog({ type: 'project', accountId: selectedAccount.id })}
              >
                + Project
              </button>
            </header>

            <label className="summary-field">
              <span>NOTES</span>
              <NotesEditor
                value={selectedAccount.notes}
                rows={5}
                placeholder="Account notes…"
                aria-label="Account notes"
                onChange={(notes) => {
                  updateAccount(selectedAccount.id, { notes })
                  refresh()
                }}
              />
            </label>

            <section className="moc-section">
              <div className="section-head">
                <h2>Progetti</h2>
                <button
                  type="button"
                  className="ghost"
                  onClick={() =>
                    setDialog({ type: 'project', accountId: selectedAccount.id })
                  }
                >
                  + Project
                </button>
              </div>
              {(tree.find((a) => a.id === selectedAccount.id)?.projects.length ?? 0) ===
              0 ? (
                <p className="empty-hint">No projects linked yet.</p>
              ) : (
                <ul className="moc-items flat project-list">
                  {tree
                    .find((a) => a.id === selectedAccount.id)
                    ?.projects.map((p) => (
                      <li key={p.id}>
                        <button
                          type="button"
                          className="project-list-btn"
                          onClick={() => setSelection({ kind: 'project', id: p.id })}
                        >
                          <IconProject className="kind-icon" />
                          <span>{p.name}</span>
                        </button>
                      </li>
                    ))}
                </ul>
              )}
            </section>
          </div>
        )}

        {selection.kind === 'project' && projectBundle && (
          <ProjectView
            project={projectBundle.project}
            account={projectBundle.account}
            temi={projectBundle.temi}
            looseItems={projectBundle.looseItems}
            onOpenItem={(id) => setSelection({ kind: 'item', id })}
            onOpenTema={(id) => setSelection({ kind: 'tema', id })}
            onCreateTema={() =>
              setDialog({ type: 'tema', projectId: projectBundle.project.id })
            }
            onCreateItem={(temaId) =>
              setDialog({
                type: 'item',
                projectId: projectBundle.project.id,
                temaId,
              })
            }
            onExport={() => {
              const file = exportProjectAsMarkdown(projectBundle.project.id)
              downloadTextFile(file.filename, file.content)
            }}
            onNotesChange={(summary) => {
              updateProject(projectBundle.project.id, { summary })
              refresh()
            }}
            onStartDateChange={(start_date) => {
              updateProject(projectBundle.project.id, {
                start_date: start_date || null,
              })
              refresh()
            }}
          />
        )}

        {selection.kind === 'tema' && selectedTema && projectBundle && (
          <div className="pane">
            <header className="pane-header">
              <div>
                <button
                  type="button"
                  className="linkish"
                  onClick={() =>
                    setSelection({ kind: 'project', id: selectedTema.project_id })
                  }
                >
                  ← {projectBundle.project.name}
                </button>
                <input
                  className="title-input"
                  value={selectedTema.title}
                  aria-label="Tema title"
                  onChange={(e) => {
                    updateTema(selectedTema.id, { title: e.target.value })
                    refresh()
                  }}
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  setDialog({
                    type: 'item',
                    projectId: selectedTema.project_id,
                    temaId: selectedTema.id,
                  })
                }
              >
                + Item
              </button>
            </header>
            <p className="muted">created {formatDateTime(selectedTema.created_at)}</p>
            <label className="body-field">
              <span>Notes</span>
              <NotesEditor
                value={selectedTema.notes}
                rows={8}
                placeholder="Tema notes…"
                aria-label="Tema notes"
                onChange={(notes) => {
                  updateTema(selectedTema.id, { notes })
                  refresh()
                }}
              />
            </label>
            <ul className="moc-items flat">
              {projectBundle.temi
                .find((t) => t.id === selectedTema.id)
                ?.items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => setSelection({ kind: 'item', id: item.id })}
                    >
                      <StatusMark status={item.status} />
                      {item.top_priority ? (
                        <PriorityMark className="priority-mark inline" size={11} />
                      ) : null}
                      {item.title}
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        )}

        {selection.kind === 'item' && selectedItem && (
          <ItemEditor
            item={selectedItem}
            project={getProject(selectedItem.project_id)}
            temi={listTemiForProject(selectedItem.project_id)}
            onBackToProject={() =>
              setSelection({ kind: 'project', id: selectedItem.project_id })
            }
            onChange={(patch) => {
              if (patch.status && patch.status !== selectedItem.status) {
                logActivity(
                  'status_changed',
                  selectedItem.id,
                  `${selectedItem.status} → ${patch.status}`,
                )
              }
              updateItem(selectedItem.id, patch)
              refresh()
            }}
          />
        )}
      </main>

      {flash && <div className="flash-toast">{flash}</div>}

      {dialog && (
        <CreateDialog
          title={
            dialog.type === 'account'
              ? 'New account'
              : dialog.type === 'project'
                ? 'New project'
                : dialog.type === 'tema'
                  ? 'New tema'
                  : 'New item'
          }
          label={
            dialog.type === 'account'
              ? 'Account name'
              : dialog.type === 'project'
                ? 'Project name'
                : dialog.type === 'tema'
                  ? 'Tema title'
                  : 'Item title'
          }
          placeholder={
            dialog.type === 'item' ? 'e.g. prepare customer demo' : undefined
          }
          onCancel={() => setDialog(null)}
          onConfirm={handleCreateConfirm}
        />
      )}
    </div>
  )
}
