import { useMemo } from 'react'
import {
  listSchematicOpenTasks,
  setProjectHot,
  type SchematicGroup,
} from '../db/queries'
import { PriorityMark } from './PriorityMark'
import { StatusMark } from './StatusMark'

type Props = {
  /** Bump to refresh after mutations. */
  tick: number
  onBack: () => void
  onOpenProject: (id: string) => void
  onOpenItem: (id: string) => void
  onChanged: () => void
}

export function SchematicView({
  tick,
  onBack,
  onOpenProject,
  onOpenItem,
  onChanged,
}: Props) {
  const groups = useMemo(() => listSchematicOpenTasks(), [tick])
  const hot = groups.filter((g) => g.project.hot)
  const rest = groups.filter((g) => !g.project.hot)

  return (
    <div className="pane schematic-pane">
      <header className="pane-header">
        <div>
          <button type="button" className="linkish" onClick={onBack}>
            ← Workspace
          </button>
          <h1>Schematic</h1>
          <p className="muted small">Open tasks by project. Mark projects Hot to pin them.</p>
        </div>
      </header>

      {groups.length === 0 ? (
        <p className="empty-hint">No open tasks.</p>
      ) : (
        <>
          {hot.length > 0 && (
            <section className="schematic-block">
              <h2 className="schematic-heading hot">Hot</h2>
              {hot.map((g) => (
                <SchematicProject
                  key={g.project.id}
                  group={g}
                  onOpenProject={onOpenProject}
                  onOpenItem={onOpenItem}
                  onToggleHot={() => {
                    setProjectHot(g.project.id, false)
                    onChanged()
                  }}
                />
              ))}
            </section>
          )}
          <section className="schematic-block">
            {hot.length > 0 ? <h2 className="schematic-heading">Other</h2> : null}
            {rest.map((g) => (
              <SchematicProject
                key={g.project.id}
                group={g}
                onOpenProject={onOpenProject}
                onOpenItem={onOpenItem}
                onToggleHot={() => {
                  setProjectHot(g.project.id, !g.project.hot)
                  onChanged()
                }}
              />
            ))}
            {rest.length === 0 && hot.length > 0 ? (
              <p className="empty-hint">No other open projects.</p>
            ) : null}
          </section>
        </>
      )}
    </div>
  )
}

function SchematicProject({
  group,
  onOpenProject,
  onOpenItem,
  onToggleHot,
}: {
  group: SchematicGroup
  onOpenProject: (id: string) => void
  onOpenItem: (id: string) => void
  onToggleHot: () => void
}) {
  return (
    <article className={`schematic-project ${group.project.hot ? 'is-hot' : ''}`}>
      <header className="schematic-project-head">
        <div>
          <p className="eyebrow">{group.accountName}</p>
          <button
            type="button"
            className="schematic-project-name"
            onClick={() => onOpenProject(group.project.id)}
          >
            {group.project.name}
          </button>
        </div>
        <button
          type="button"
          className={`ghost hot-toggle ${group.project.hot ? 'on' : ''}`}
          onClick={onToggleHot}
          title={group.project.hot ? 'Unmark Hot' : 'Mark Hot'}
          aria-pressed={group.project.hot}
        >
          Hot
        </button>
      </header>
      {group.openItems.length === 0 ? (
        <p className="muted small">No open items</p>
      ) : (
        <ul className="moc-items flat schematic-items">
          {group.openItems.map((item) => (
            <li key={item.id}>
              <button type="button" onClick={() => onOpenItem(item.id)}>
                <StatusMark status={item.status} />
                {item.top_priority ? (
                  <PriorityMark className="priority-mark inline" size={11} />
                ) : null}
                {item.title}
              </button>
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}
