import type { ArchivedProjectRow } from '../db/queries'
import { formatTrackedDuration, sumTrackedMsForProject } from '../db/timeAndActivity'
import { IconProject, IconTimeline } from './KindIcons'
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
            <li key={project.id} className="archive-list-card">
              <button
                type="button"
                className="project-list-btn archive-tile-btn"
                onClick={() => onOpen(project.id)}
              >
                <IconProject className="kind-icon account-tile-icon" />
                <strong className="account-tile-name">{project.name}</strong>
                <span className="account-tile-stats">
                  <span className="muted small account-tile-projects">
                    {project.account_name}
                  </span>
                  <span className="muted small account-tile-tracked">
                    <IconTimeline className="kind-icon account-tile-clock" />
                    {formatTrackedDuration(sumTrackedMsForProject(project.id))}
                  </span>
                </span>
              </button>
              <button
                type="button"
                className="ghost archive-restore-btn"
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
