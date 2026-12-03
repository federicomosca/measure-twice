import { useMemo } from 'react'
import { getLatestTemaForProject, listSals } from '../db/queries'
import type { Sal, TreeAccount } from '../db/types'
import { NotesEditor } from './NotesEditor'

type ListProps = {
  onOpen: (id: string) => void
  onOpenToday: () => void
  onBack: () => void
  tick: number
}

export function SalListView({ onOpen, onOpenToday, onBack, tick }: ListProps) {
  const sals = useMemo(() => listSals(), [tick])
  return (
    <div className="pane">
      <header className="pane-header">
        <div>
          <button type="button" className="linkish" onClick={onBack}>
            ← Workspace
          </button>
          <h1>SAL</h1>
          <p className="muted small">Status snapshots — one per day.</p>
        </div>
        <button type="button" onClick={onOpenToday}>
          Today’s SAL
        </button>
      </header>
      {sals.length === 0 ? (
        <p className="empty-hint">No SAL yet. Press Alt+S or Today’s SAL.</p>
      ) : (
        <ul className="moc-items flat">
          {sals.map((s) => (
            <li key={s.id}>
              <button type="button" onClick={() => onOpen(s.id)}>
                {s.title}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

type EditorProps = {
  sal: Sal
  tree: TreeAccount[]
  onChange: (patch: Partial<Pick<Sal, 'title' | 'body'>>) => void
  onBack: () => void
  onOpenTema: (id: string) => void
  onOpenProject: (id: string) => void
}

export function SalEditorView({
  sal,
  tree,
  onChange,
  onBack,
  onOpenTema,
  onOpenProject,
}: EditorProps) {
  const projectRefs = useMemo(() => {
    const rows: Array<{
      projectId: string
      projectName: string
      accountName: string
      temaId: string | null
      temaTitle: string | null
    }> = []
    for (const account of tree) {
      for (const project of account.projects) {
        const latest = getLatestTemaForProject(project.id)
        rows.push({
          projectId: project.id,
          projectName: project.name,
          accountName: account.name,
          temaId: latest?.id ?? null,
          temaTitle: latest?.title ?? null,
        })
      }
    }
    return rows
  }, [tree])

  return (
    <div className="pane sal-pane">
      <button type="button" className="linkish" onClick={onBack}>
        ← SAL history
      </button>
      <input
        className="title-input"
        value={sal.title}
        aria-label="SAL title"
        onChange={(e) => onChange({ title: e.target.value })}
      />
      <p className="muted small">Day {sal.day}</p>

      <label className="body-field">
        <span>SAL notes</span>
        <NotesEditor
          value={sal.body}
          rows={12}
          placeholder="Project status narrative…"
          aria-label="SAL body"
          onChange={(body) => onChange({ body })}
        />
      </label>

      <section className="moc-section">
        <h2>Latest Tema by project</h2>
        <p className="muted small">
          Jump to each project’s most recent Tema (navigable reference).
        </p>
        <ul className="sal-tema-refs">
          {projectRefs.map((row) => (
            <li key={row.projectId}>
              <button
                type="button"
                className="linkish sal-proj-link"
                onClick={() => onOpenProject(row.projectId)}
              >
                {row.accountName} · {row.projectName}
              </button>
              {row.temaId ? (
                <button
                  type="button"
                  className="ghost"
                  onClick={() => onOpenTema(row.temaId!)}
                >
                  Tema: {row.temaTitle}
                </button>
              ) : (
                <span className="muted small">No tema yet</span>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
