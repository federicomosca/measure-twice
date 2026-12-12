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
  showTimeTrackingUi?: boolean
}

export function ArchiveView({
  projects,
  onBack,
  backLabel = 'Workspace',
  onOpen,
  onRestore,
  showTimeTrackingUi = true,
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
            <li key={project.id} className="archive-list-row">
              <button
                type="button"
                className="project-list-btn archive-tile-btn"
                onClick={() => onOpen(project.id)}
              >
                <IconProject className="kind-icon" />
                <span className="archive-tile-name">{project.name}</span>
                <span className="archive-tile-meta">
                  <span className="muted small">
                    {project.account_name || 'No account'}
                  </span>
                  {showTimeTrackingUi ? (
                    <span className="muted small archive-tile-time">
                      <IconTimeline className="kind-icon archive-tile-clock" />
                      {formatTrackedDuration(
                        sumTrackedMsForProject(project.id),
                      )}
                    </span>
                  ) : null}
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
