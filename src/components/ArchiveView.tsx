import type { CSSProperties } from 'react'
import type { ArchivedProjectRow } from '../db/queries'
import { formatTrackedDuration, sumTrackedMsForProject } from '../db/timeAndActivity'
import { IconProject } from './KindIcons'
import { PaneBackNav } from './PaneBackNav'

type Props = {
  projects: ArchivedProjectRow[]
  onBack: () => void
  backLabel?: string
  onOpen: (projectId: string) => void
  onRestore: (projectId: string) => void
}

export function ArchiveView({
  projects,
  onBack,
  backLabel = 'Workspace',
  onOpen,
  onRestore,
}: Props) {
  return (
    <div className="pane">
      <header className="pane-header">
        <div>
          <PaneBackNav
            kind="Archive"
            kindIcon={<IconProject className="kind-icon" />}
            backLabel={backLabel}
            onBack={onBack}
          />
          <h1>Archive</h1>
        </div>
      </header>

      {projects.length === 0 ? (
        <p className="empty-hint">No archived projects.</p>
      ) : (
        <ul className="moc-items flat project-list archive-list">
          {projects.map((project) => (
            <li
              key={project.id}
              className="archive-list-card"
              style={
                {
                  ['--account-color']: project.account_color,
                } as CSSProperties
              }
            >
              <button
                type="button"
                className="project-list-btn archive-project-btn"
                onClick={() => onOpen(project.id)}
              >
                <IconProject className="kind-icon" />
                <span className="archive-project-main">
                  <strong>{project.name}</strong>
                  <span className="muted small">{project.account_name}</span>
                </span>
                <span className="muted small">
                  {formatTrackedDuration(sumTrackedMsForProject(project.id))}
                </span>
              </button>
              <button
                type="button"
                className="ghost"
                onClick={() => onRestore(project.id)}
              >
                Restore
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
