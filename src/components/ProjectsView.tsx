import type { CSSProperties } from 'react'
import { formatTrackedDuration, sumTrackedMsForProject } from '../db/timeAndActivity'
import { useI18n } from '../hooks/useI18n'
import {
  IconHotFlame,
  IconPlus,
  IconProject,
  IconProjects,
  IconTimeline,
} from './KindIcons'
import { PaneBackNav } from './PaneBackNav'

export type ProjectListRow = {
  id: string
  name: string
  hot: boolean
  accountName: string | null
  accountColor: string | null
}

type ListProps = {
  projects: ProjectListRow[]
  onBack: () => void
  backLabel?: string
  onOpen: (projectId: string) => void
  onCreate: () => void
  /** When Accounts are enabled, show account name under each project. */
  showAccounts?: boolean
  showTimeTrackingUi?: boolean
}

/**
 * Browse-all Projects list — analogous to AccountsListView.
 * Always reachable from core nav (independent of Accounts on/off).
 */
export function ProjectsListView({
  projects,
  onBack,
  backLabel = 'Pickup',
  onOpen,
  onCreate,
  showAccounts = true,
  showTimeTrackingUi = true,
}: ListProps) {
  const { t } = useI18n()

  return (
    <div className="pane">
      <header className="pane-header">
        <div>
          <PaneBackNav
            kind={t('nav.projects')}
            kindIcon={<IconProjects className="kind-icon" />}
            backLabel={backLabel}
            onBack={onBack}
          />
          <h1>{t('nav.projects')}</h1>
        </div>
        <div className="pane-actions">
          <button type="button" className="add-action" onClick={onCreate}>
            <IconPlus className="kind-icon" />
            {t('project.add')}
          </button>
        </div>
      </header>

      {projects.length === 0 ? (
        <p className="empty-hint">{t('projects.empty')}</p>
      ) : (
        <ul className="moc-items flat project-list projects-browse-list">
          {projects.map((project) => (
            <li
              key={project.id}
              className="projects-list-row"
              style={
                project.accountColor
                  ? ({
                      ['--account-color']: project.accountColor,
                    } as CSSProperties)
                  : undefined
              }
            >
              <button
                type="button"
                className="project-list-btn projects-tile-btn"
                onClick={() => onOpen(project.id)}
              >
                {project.hot ? (
                  <span className="projects-tile-hot" title="Hot">
                    <IconHotFlame
                      className="kind-icon projects-tile-hot-icon"
                      title="Hot"
                    />
                  </span>
                ) : (
                  <IconProject className="kind-icon" />
                )}
                <span className="projects-tile-name">{project.name}</span>
                <span className="projects-tile-meta">
                  {showAccounts ? (
                    <span className="muted small">
                      {project.accountName || t('projects.noAccount')}
                    </span>
                  ) : null}
                  {showTimeTrackingUi ? (
                    <span className="muted small projects-tile-time">
                      <IconTimeline className="kind-icon projects-tile-clock" />
                      {formatTrackedDuration(
                        sumTrackedMsForProject(project.id),
                      )}
                    </span>
                  ) : null}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
