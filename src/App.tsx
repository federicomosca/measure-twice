import { useCallback, useEffect, useMemo, useState } from 'react'
import { ConfirmDialog } from './components/ConfirmDialog'
import { CreateDialog } from './components/CreateDialog'
import { ItemEditor } from './components/ItemEditor'
import {
  IconAccount,
  IconPipeline,
  IconProject,
  IconSal,
  IconSchematic,
  IconSettings,
  IconTema,
  IconTimeline,
} from './components/KindIcons'
import { LessonEditorView, LessonsListView } from './components/LessonsView'
import { NotesEditor } from './components/NotesEditor'
import { NoteEditorView, NotesListView } from './components/NotesView'
import { PaneBackNav } from './components/PaneBackNav'
import { PipelineView } from './components/PipelineView'
import { ProjectView } from './components/ProjectView'
import { QuickSwitcher } from './components/QuickSwitcher'
import { SalEditorView, SalListView } from './components/SalView'
import { SchematicView } from './components/SchematicView'
import { SettingsView } from './components/SettingsView'
import { Sidebar } from './components/Sidebar'
import { ItemTypeTag } from './components/ItemTypeTag'
import { StatusMark } from './components/StatusMark'
import { TimelineView } from './components/TimelineView'
import { TitleInput } from './components/TitleInput'
import { LifecycleFollowUpDialog } from './components/LifecycleFollowUpDialog'
import { openDatabase, resetDatabase } from './db/client'
import { downloadJsonFile, exportWorkspaceAsJson } from './db/exportJson'
import { downloadTextFile, exportProjectAsMarkdown } from './db/exportMarkdown'
import {
  formatTrackedDuration,
  logActivity,
  sumTrackedMsForAccount,
  sumTrackedMsForProject,
  sumTrackedMsForTema,
} from './db/timeAndActivity'
import {
  countAccountChildren,
  countProjectChildren,
  countTemaChildren,
  createAccount,
  createItem,
  createNote,
  createProject,
  createTema,
  deleteAccount,
  deleteItem,
  deleteLesson,
  deleteNote,
  deleteProject,
  deleteTema,
  migrateLeftoverSalProjects,
  getAccount,
  getItem,
  getLesson,
  getNote,
  getOrCreateTodayQuickNote,
  getOrCreateTodaySal,
  getProject,
  getSal,
  getTema,
  listLessons,
  listNotes,
  listTemiForProject,
  listTree,
  markItemAsLesson,
  promoteItemToTema,
  moveItem,
  moveProject,
  moveTema,
  repairImportedAccounts,
  updateAccount,
  updateItem,
  updateLesson,
  updateNote,
  updateProject,
  updateTema,
} from './db/queries'
import type { Item, NavSelection, TreeAccount } from './db/types'
import {
  useAppShortcuts,
  type ShortcutCreate,
} from './hooks/useAppShortcuts'
import { useTheme } from './hooks/useTheme'
import {
  formatDateTime,
  formatNoteTitleNow,
} from './lib/formatDate'
import {
  applyLifecycleFollowUpPref,
  createLifecycleFollowUp,
  handleDoneLifecycleFollowUp,
  type LifecycleFollowUpPlan,
} from './lib/lifecycleFollowUp'
import type { UatFollowUpPref } from './lib/uatFollowUpPref'

type DialogState = ShortcutCreate | null

type LifecyclePrompt = { source: Item; plan: LifecycleFollowUpPlan }

type DeletePrompt = {
  kind: 'account' | 'project' | 'tema' | 'item' | 'note' | 'lesson'
  id: string
  title: string
  message: string
  after: NavSelection
}

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`
}

export default function App() {
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [tree, setTree] = useState<TreeAccount[]>([])
  const [selection, setSelection] = useState<NavSelection>({ kind: 'schematic' })
  const [dialog, setDialog] = useState<DialogState>(null)
  const [deletePrompt, setDeletePrompt] = useState<DeletePrompt | null>(null)
  const [lifecyclePrompt, setLifecyclePrompt] = useState<LifecyclePrompt | null>(
    null,
  )
  const [flash, setFlash] = useState<string | null>(null)
  const [tick, setTick] = useState(0)
  const [noteFocusBody, setNoteFocusBody] = useState(false)
  const [quickSwitcherOpen, setQuickSwitcherOpen] = useState(false)
  const { theme, setTheme } = useTheme()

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
        repairImportedAccounts()
        migrateLeftoverSalProjects()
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

  const openTodaySal = useCallback(() => {
    const { sal, created, prefilled } = getOrCreateTodaySal()
    refresh()
    setSelection({ kind: 'sal', id: sal.id })
    showFlash(
      created
        ? prefilled
          ? 'Created today’s SAL (carried forward from previous)'
          : 'Created today’s SAL'
        : 'Opened today’s SAL',
    )
  }, [refresh, showFlash])

  const openQuickNote = useCallback(() => {
    const { note, created } = getOrCreateTodayQuickNote()
    refresh()
    setNoteFocusBody(true)
    setSelection({ kind: 'note', id: note.id })
    showFlash(
      created
        ? 'Created today’s Quick Note'
        : 'Opened today’s Quick Note',
    )
  }, [refresh, showFlash])

  useAppShortcuts({
    enabled: ready && !error,
    selection,
    dialogOpen:
      dialog != null ||
      lifecyclePrompt != null ||
      deletePrompt != null ||
      quickSwitcherOpen,
    onCreate: setDialog,
    onFlash: showFlash,
    onSal: openTodaySal,
    onLessons: () => setSelection({ kind: 'lessons' }),
    onQuickNote: openQuickNote,
    onQuickSwitcher: () => {
      if (dialog != null || lifecyclePrompt != null || deletePrompt != null) {
        return
      }
      setQuickSwitcherOpen((open) => !open)
    },
  })

  const notes = useMemo(() => (ready ? listNotes() : []), [ready, tick])
  const lessons = useMemo(() => (ready ? listLessons() : []), [ready, tick])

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
    } else if (dialog.type === 'note') {
      const n = createNote(value.trim() || formatNoteTitleNow(), '', null)
      refresh()
      setNoteFocusBody(false)
      setSelection({ kind: 'note', id: n.id })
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
        onMoveProject={(projectId, accountId) => {
          moveProject(projectId, accountId)
          refresh()
          showFlash('Project moved')
        }}
        onMoveTema={(temaId, projectId) => {
          moveTema(temaId, projectId)
          refresh()
          showFlash('Tema moved')
        }}
        onMoveItem={(itemId, projectId, temaId) => {
          moveItem(itemId, projectId, temaId)
          refresh()
          showFlash(temaId ? 'Item moved' : 'Item moved to Quick Items')
        }}
        notesCount={notes.length}
        lessonsCount={lessons.length}
        onQuickNote={openQuickNote}
      />

      <main className="main">
        {selection.kind === 'home' && (
          <div className="pane home-pane">
            <p className="eyebrow">Workspace</p>
            <h1>MTCO</h1>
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
                onClick={() => setSelection({ kind: 'schematic' })}
                title="Schematic"
                aria-label="Schematic"
              >
                <IconSchematic />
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
                className="ghost nav-icon-btn home-nav-icon"
                onClick={() => setSelection({ kind: 'sals' })}
                title="SAL"
                aria-label="SAL"
              >
                <IconSal />
              </button>
              <button
                type="button"
                className="ghost nav-icon-btn home-nav-icon"
                onClick={() => setSelection({ kind: 'settings' })}
                title="Settings"
                aria-label="Settings"
              >
                <IconSettings />
              </button>
              <button
                type="button"
                className="ghost"
                onClick={() => setSelection({ kind: 'notes' })}
              >
                Notes
              </button>
              <button type="button" className="ghost" onClick={openQuickNote}>
                Today’s Quick Note
              </button>
              <button
                type="button"
                className="ghost"
                onClick={() => setSelection({ kind: 'lessons' })}
              >
                Lessons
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
                    setSelection({ kind: 'schematic' })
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
                <li>
                  <kbd>Alt</kbd>+<kbd>S</kbd> today’s SAL
                </li>
                <li>
                  <kbd>Alt</kbd>+<kbd>L</kbd> Lessons
                </li>
                <li>
                  <kbd>Alt</kbd>+<kbd>N</kbd> Quick Note
                </li>
                <li>
                  <kbd>Alt</kbd>+<kbd>O</kbd> Quick switcher
                </li>
              </ul>
              <p className="muted small">
                Like Obsidian: K/I/P use the open context. Alt+S opens today’s SAL
                (creates only if none exists for today). Alt+N opens today’s Quick
                Note the same way — assign a project later if needed. Alt+O opens
                the quick switcher (chosen over Ctrl/Cmd+O/P so it does not fight
                browser Open/Print).
              </p>
            </div>
          </div>
        )}

        {selection.kind === 'schematic' && (
          <SchematicView
            tick={tick}
            onBack={() => setSelection({ kind: 'home' })}
            onOpenProject={(id) => setSelection({ kind: 'project', id })}
            onOpenItem={(id) => setSelection({ kind: 'item', id })}
            onChanged={refresh}
          />
        )}

        {selection.kind === 'sals' && (
          <SalListView
            tick={tick}
            onBack={() => setSelection({ kind: 'home' })}
            onOpen={(id) => setSelection({ kind: 'sal', id })}
            onOpenToday={openTodaySal}
          />
        )}

        {selection.kind === 'sal' && getSal(selection.id) && (
          <SalEditorView
            sal={getSal(selection.id)!}
            tree={tree}
            tick={tick}
            onBack={() => setSelection({ kind: 'sals' })}
            onOpenProject={(id) => setSelection({ kind: 'project', id })}
            onOpenTema={(id) => setSelection({ kind: 'tema', id })}
            onChanged={refresh}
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
            onOpenProject={(id) => setSelection({ kind: 'project', id })}
          />
        )}

        {selection.kind === 'settings' && (
          <SettingsView
            theme={theme}
            onThemeChange={setTheme}
            onBack={() => setSelection({ kind: 'home' })}
            onDataLoaded={() => {
              const fix = repairImportedAccounts()
              const sal = migrateLeftoverSalProjects()
              refresh()
              setSelection({ kind: 'schematic' })
              const bits = ['Local vault seed loaded (browser only)']
              if (fix.moved) {
                bits.push(`moved ${fix.moved} project(s) off Imported`)
              }
              if (sal.salsCreated) {
                bits.push(
                  `migrated ${sal.salsCreated} SAL · removed ${sal.projectsRemoved} fake project(s)`,
                )
              }
              showFlash(bits.join(' · '))
            }}
          />
        )}

        {selection.kind === 'notes' && (
          <NotesListView
            notes={notes}
            tree={tree}
            onBack={() => setSelection({ kind: 'home' })}
            onOpen={(id) => {
              setNoteFocusBody(false)
              setSelection({ kind: 'note', id })
            }}
            onCreate={() => setDialog({ type: 'note' })}
            onQuickNote={openQuickNote}
          />
        )}

        {selection.kind === 'note' && getNote(selection.id) && (
          <NoteEditorView
            note={getNote(selection.id)!}
            tree={tree}
            focusBody={noteFocusBody}
            onBack={() => {
              setNoteFocusBody(false)
              setSelection({ kind: 'notes' })
            }}
            onDelete={() => {
              const note = getNote(selection.id)!
              setDeletePrompt({
                kind: 'note',
                id: note.id,
                title: `Delete note “${note.title}”?`,
                message: 'This permanently removes the note.',
                after: { kind: 'notes' },
              })
            }}
            onChange={(patch) => {
              updateNote(selection.id, patch)
              refresh()
            }}
          />
        )}

        {selection.kind === 'lessons' && (
          <LessonsListView
            lessons={lessons}
            onBack={() => setSelection({ kind: 'home' })}
            onOpen={(id) => setSelection({ kind: 'lesson', id })}
          />
        )}

        {selection.kind === 'lesson' && getLesson(selection.id) && (
          <LessonEditorView
            lesson={getLesson(selection.id)!}
            sourceItem={
              getLesson(selection.id)!.source_item_id
                ? getItem(getLesson(selection.id)!.source_item_id!)
                : null
            }
            onBack={() => setSelection({ kind: 'lessons' })}
            onOpenSourceItem={(id) => setSelection({ kind: 'item', id })}
            onDelete={() => {
              const lesson = getLesson(selection.id)!
              setDeletePrompt({
                kind: 'lesson',
                id: lesson.id,
                title: `Delete lesson “${lesson.title}”?`,
                message:
                  'This permanently removes the lesson. The source item is left untouched.',
                after: { kind: 'lessons' },
              })
            }}
            onChange={(patch) => {
              updateLesson(selection.id, patch)
              refresh()
            }}
          />
        )}

        {selection.kind === 'account' && selectedAccount && (
          <div className="pane account-pane">
            <header className="pane-header">
              <div>
                <PaneBackNav
                  kind="Account"
                  kindIcon={<IconAccount className="kind-icon" />}
                  backLabel="Workspace"
                  onBack={() => setSelection({ kind: 'schematic' })}
                />
                <TitleInput
                  value={selectedAccount.name}
                  aria-label="Account name"
                  onChange={(name) => {
                    updateAccount(selectedAccount.id, { name })
                    refresh()
                  }}
                />
              </div>
              <div className="pane-actions">
                <button
                  type="button"
                  onClick={() =>
                    setDialog({ type: 'project', accountId: selectedAccount.id })
                  }
                >
                  + Project
                </button>
                <button
                  type="button"
                  className="ghost danger"
                  onClick={() => {
                    const c = countAccountChildren(selectedAccount.id)
                    setDeletePrompt({
                      kind: 'account',
                      id: selectedAccount.id,
                      title: `Delete account “${selectedAccount.name}”?`,
                      message: `This permanently removes the account and ${plural(c.projects, 'project', 'projects')}, ${plural(c.temi, 'tema', 'temi')}, and ${plural(c.items, 'item', 'items')}.`,
                      after: { kind: 'schematic' },
                    })
                  }}
                >
                  Delete
                </button>
              </div>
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

            <p className="tracked-total muted">
              tracked{' '}
              {formatTrackedDuration(sumTrackedMsForAccount(selectedAccount.id))}
            </p>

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
                          <span className="muted small">
                            {formatTrackedDuration(sumTrackedMsForProject(p.id))}
                          </span>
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
            onBackToAccount={
              projectBundle.account
                ? () =>
                    setSelection({
                      kind: 'account',
                      id: projectBundle.account!.id,
                    })
                : undefined
            }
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
            onDelete={() => {
              const c = countProjectChildren(projectBundle.project.id)
              setDeletePrompt({
                kind: 'project',
                id: projectBundle.project.id,
                title: `Delete project “${projectBundle.project.name}”?`,
                message: `This permanently removes the project and ${plural(c.temi, 'tema', 'temi')} and ${plural(c.items, 'item', 'items')}.`,
                after: projectBundle.account
                  ? { kind: 'account', id: projectBundle.account.id }
                  : { kind: 'schematic' },
              })
            }}
            onExport={() => {
              const file = exportProjectAsMarkdown(projectBundle.project.id)
              downloadTextFile(file.filename, file.content)
            }}
            onNameChange={(name) => {
              updateProject(projectBundle.project.id, { name })
              refresh()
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
                <PaneBackNav
                  kind="Tema"
                  kindIcon={<IconTema className="kind-icon" />}
                  backLabel={projectBundle.project.name}
                  onBack={() =>
                    setSelection({
                      kind: 'project',
                      id: selectedTema.project_id,
                    })
                  }
                  crumbs={[
                    ...(projectBundle.account
                      ? [
                          {
                            label: projectBundle.account.name,
                            onClick: () =>
                              setSelection({
                                kind: 'account',
                                id: projectBundle.account!.id,
                              }),
                          },
                        ]
                      : []),
                    {
                      label: projectBundle.project.name,
                      onClick: () =>
                        setSelection({
                          kind: 'project',
                          id: selectedTema.project_id,
                        }),
                    },
                  ]}
                />
                <TitleInput
                  value={selectedTema.title}
                  aria-label="Tema title"
                  onChange={(title) => {
                    updateTema(selectedTema.id, { title })
                    refresh()
                  }}
                />
              </div>
              <div className="pane-actions">
                <button
                  type="button"
                  className="ghost danger"
                  onClick={() => {
                    const c = countTemaChildren(selectedTema.id)
                    setDeletePrompt({
                      kind: 'tema',
                      id: selectedTema.id,
                      title: `Delete tema “${selectedTema.title}”?`,
                      message: `This permanently removes the tema and ${plural(c.items, 'item', 'items')} inside it.`,
                      after: {
                        kind: 'project',
                        id: selectedTema.project_id,
                      },
                    })
                  }}
                >
                  Delete
                </button>
              </div>
            </header>
            <p className="tracked-total muted">
              tracked {formatTrackedDuration(sumTrackedMsForTema(selectedTema.id))}
            </p>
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
                      <StatusMark
                        status={item.status}
                        priority={item.top_priority}
                      />
                      <ItemTypeTag type={item.item_type} />
                      {item.title}
                    </button>
                  </li>
                ))}
              <li>
                <button
                  type="button"
                  className="add-inline"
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
              </li>
            </ul>
            <footer className="editor-meta">
              <span>created {formatDateTime(selectedTema.created_at)}</span>
              <span>updated {formatDateTime(selectedTema.updated_at)}</span>
            </footer>
          </div>
        )}

        {selection.kind === 'item' && selectedItem && (
          <ItemEditor
            item={selectedItem}
            project={projectBundle?.project ?? getProject(selectedItem.project_id)}
            account={projectBundle?.account ?? null}
            temi={projectBundle?.allTemi ?? listTemiForProject(selectedItem.project_id)}
            sourceItem={
              selectedItem.source_item_id
                ? getItem(selectedItem.source_item_id)
                : null
            }
            onOpenSourceItem={(id) => setSelection({ kind: 'item', id })}
            onOpenAccount={(id) => setSelection({ kind: 'account', id })}
            onBackToProject={() =>
              setSelection({ kind: 'project', id: selectedItem.project_id })
            }
            onBackToTema={(id) => setSelection({ kind: 'tema', id })}
            onDelete={() => {
              const after: NavSelection = selectedItem.tema_id
                ? { kind: 'tema', id: selectedItem.tema_id }
                : { kind: 'project', id: selectedItem.project_id }
              setDeletePrompt({
                kind: 'item',
                id: selectedItem.id,
                title: `Delete item “${selectedItem.title}”?`,
                message: 'This permanently removes the item and its tracked time.',
                after,
              })
            }}
            onPromoteToTema={() => {
              const tema = promoteItemToTema(selectedItem)
              refresh()
              showFlash('Promoted to Tema — item kept under it')
              setSelection({ kind: 'tema', id: tema.id })
            }}
            onMarkAsLesson={() => {
              const lesson = markItemAsLesson(selectedItem)
              refresh()
              showFlash('Lesson created')
              setSelection({ kind: 'lesson', id: lesson.id })
            }}
            onChange={(patch) => {
              if (patch.status && patch.status !== selectedItem.status) {
                logActivity(
                  'status_changed',
                  selectedItem.id,
                  `${selectedItem.status} → ${patch.status}`,
                )
              }
              const { action, plan } = handleDoneLifecycleFollowUp(
                selectedItem,
                patch.status,
              )
              updateItem(selectedItem.id, patch)
              refresh()
              if (action === 'prompt' && plan) {
                setLifecyclePrompt({ source: selectedItem, plan })
              } else if (action === 'created' && plan) {
                showFlash(
                  plan.kind === 'uat'
                    ? 'UAT follow-up created'
                    : 'Production follow-up created',
                )
                refresh()
              }
            }}
            onTimeChanged={refresh}
          />
        )}
      </main>

      {flash && <div className="flash-toast">{flash}</div>}

      {deletePrompt && (
        <ConfirmDialog
          title={deletePrompt.title}
          message={deletePrompt.message}
          confirmLabel="Delete"
          onCancel={() => setDeletePrompt(null)}
          onConfirm={() => {
            const { kind, id, after } = deletePrompt
            if (kind === 'account') deleteAccount(id)
            else if (kind === 'project') deleteProject(id)
            else if (kind === 'tema') deleteTema(id)
            else if (kind === 'note') deleteNote(id)
            else if (kind === 'lesson') deleteLesson(id)
            else deleteItem(id)
            setDeletePrompt(null)
            refresh()
            setSelection(after)
            showFlash(
              kind === 'account'
                ? 'Account deleted'
                : kind === 'project'
                  ? 'Project deleted'
                  : kind === 'tema'
                    ? 'Tema deleted'
                    : kind === 'note'
                      ? 'Note deleted'
                      : kind === 'lesson'
                        ? 'Lesson deleted'
                        : 'Item deleted',
            )
          }}
        />
      )}

      {lifecyclePrompt && (
        <LifecycleFollowUpDialog
          prompt={lifecyclePrompt.plan.prompt}
          itemTitle={lifecyclePrompt.source.title}
          onYes={(pref: UatFollowUpPref) => {
            applyLifecycleFollowUpPref(pref)
            const created = createLifecycleFollowUp(
              lifecyclePrompt.source,
              lifecyclePrompt.plan,
            )
            setLifecyclePrompt(null)
            refresh()
            showFlash(
              lifecyclePrompt.plan.kind === 'uat'
                ? 'UAT follow-up created'
                : 'Production follow-up created',
            )
            setSelection({ kind: 'item', id: created.id })
          }}
          onNo={(pref: UatFollowUpPref) => {
            applyLifecycleFollowUpPref(pref)
            setLifecyclePrompt(null)
          }}
        />
      )}

      {dialog && (
        <CreateDialog
          key={dialog.type}
          title={
            dialog.type === 'account'
              ? 'New account'
              : dialog.type === 'project'
                ? 'New project'
                : dialog.type === 'tema'
                  ? 'New tema'
                  : dialog.type === 'note'
                    ? 'New note'
                    : 'New item'
          }
          label={
            dialog.type === 'account'
              ? 'Account name'
              : dialog.type === 'project'
                ? 'Project name'
                : dialog.type === 'tema'
                  ? 'Tema title'
                  : dialog.type === 'note'
                    ? 'Note title'
                    : 'Item title'
          }
          placeholder={
            dialog.type === 'item' ? 'e.g. prepare customer demo' : undefined
          }
          initialValue={
            dialog.type === 'note' ? formatNoteTitleNow() : undefined
          }
          allowEmptyUseInitial={dialog.type === 'note'}
          onCancel={() => setDialog(null)}
          onConfirm={handleCreateConfirm}
        />
      )}

      {quickSwitcherOpen && (
        <QuickSwitcher
          tree={tree}
          tick={tick}
          onOpen={setSelection}
          onClose={() => setQuickSwitcherOpen(false)}
        />
      )}
    </div>
  )
}
