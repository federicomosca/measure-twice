import { useMemo } from 'react'
import {
  listSchematicOpenTasks,
  setProjectHot,
  type SchematicGroup,
  type SchematicTemaSection,
} from '../db/queries'
import { IconPlus } from './KindIcons'
import { ItemTypeTag } from './ItemTypeTag'
import { StatusMark } from './StatusMark'

type Props = {
  /** Bump to refresh after mutations. */
  tick: number
  onBack: () => void
  onOpenProject: (id: string) => void
  onOpenItem: (id: string) => void
  /** Create item already bound to project + Tema (temaId null = Quick Items). */
  onCreateItem: (projectId: string, temaId: string | null) => void
  onChanged: () => void
}

export function SchematicView({
  tick,
  onBack,
  onOpenProject,
  onOpenItem,
  onCreateItem,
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
          <h1>Pickup</h1>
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
                  onCreateItem={onCreateItem}
                  onToggleHot={() => {
                    setProjectHot(g.project.id, false)
                    onChanged()
                  }}
                />
              ))}
            </section>
          )}
          <section className="schematic-block">
            {rest.map((g) => (
              <SchematicProject
                key={g.project.id}
                group={g}
                onOpenProject={onOpenProject}
                onOpenItem={onOpenItem}
                onCreateItem={onCreateItem}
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
  onCreateItem,
  onToggleHot,
}: {
  group: SchematicGroup
  onOpenProject: (id: string) => void
  onOpenItem: (id: string) => void
  onCreateItem: (projectId: string, temaId: string | null) => void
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
      {group.sections.length === 0 ? (
        <p className="muted small">No open items</p>
      ) : (
        <div className="schematic-tema-list">
          {group.sections.map((section) => (
            <SchematicTemaBlock
              key={section.temaId ?? 'quick-items'}
              projectId={group.project.id}
              section={section}
              onOpenItem={onOpenItem}
              onCreateItem={onCreateItem}
            />
          ))}
        </div>
      )}
    </article>
  )
}

function SchematicTemaBlock({
  projectId,
  section,
  onOpenItem,
  onCreateItem,
}: {
  projectId: string
  section: SchematicTemaSection
  onOpenItem: (id: string) => void
  onCreateItem: (projectId: string, temaId: string | null) => void
}) {
  const isTema = section.temaId != null
  return (
    <div className="schematic-tema">
      <h3 className="schematic-tema-heading">{section.temaTitle}</h3>
      <ul className="moc-items flat schematic-items">
        {section.openItems.map((item) => (
          <li key={item.id}>
            <button type="button" onClick={() => onOpenItem(item.id)}>
              <StatusMark status={item.status} priority={item.top_priority} />
              <ItemTypeTag type={item.item_type} />
              {item.title}
            </button>
          </li>
        ))}
        {isTema ? (
          <li>
            <button
              type="button"
              className="add-inline add-action"
              onClick={() => onCreateItem(projectId, section.temaId)}
            >
              <IconPlus className="kind-icon" />
              New item
            </button>
          </li>
        ) : null}
      </ul>
    </div>
  )
}
