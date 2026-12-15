import { formatDateTime } from '../lib/formatDate'
import type { Account, Item, ItemStatus, Project, Tema } from '../db/types'
import { isActivePriorityStatus } from '../lib/itemStatus'
import { parseCrmArtifact } from '../lib/crmArtifact'
import {
  ITEM_PRIORITIES,
  nextPriority,
  priorityLabel,
} from '../lib/itemPriority'
import { getProjectConfig, getWorkspaceEntityConfig } from '../db/queries'
import { optionLabel } from '../lib/projectConfig'
import { projectConfigFromEntity } from '../lib/workspaceEntityConfig'
import { EntityLinksSection } from './EntityLinksSection'
import { IconItem, IconTrash } from './KindIcons'
import { ItemTypeIcon } from './ItemTypeTag'
import { NotesEditor } from './NotesEditor'
import { PaneBackNav } from './PaneBackNav'
import { PriorityMark } from './PriorityMark'
import { TimeTracker } from './TimeTracker'
import { TitleInput } from './TitleInput'
import { CalendarDateFields } from './CalendarDateFields'

type Props = {
  item: Item
  project: Project | null
  account?: Account | null
  temi: Tema[]
  sourceItem?: Item | null
  onChange: (patch: Partial<Item>) => void
  /** History Back (previous view); falls back to tree parent if omitted. */
  onBack?: () => void
  backLabel?: string
  /** Breadcrumb: open project (tree ascent). */
  onBackToProject: () => void
  /** Breadcrumb: open tema (tree ascent). */
  onBackToTema?: (temaId: string) => void
  onOpenAccount?: (accountId: string) => void
  onDelete?: () => void
  onPromoteToTema?: () => void
  onMarkAsLesson?: () => void
  onOpenSourceItem?: (id: string) => void
  /** Called after timer start/stop/edit/delete so rollups refresh. */
  onTimeChanged?: () => void
  /** When false, hide the Time tracker section. */
  showTimeTrackingUi?: boolean
  linksTick?: number
  onLinksChanged?: () => void
  onFlash?: (message: string) => void
}

const FALLBACK_STATUSES: { value: ItemStatus; label: string }[] = [
  { value: 'todo', label: 'To do' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'done', label: 'Done' },
]

export function ItemEditor({
  item,
  project,
  account = null,
  temi,
  sourceItem = null,
  onChange,
  onBack: onNavigateBack,
  backLabel: navigateBackLabel,
  onBackToProject,
  onBackToTema,
  onOpenAccount,
  onDelete,
  onPromoteToTema,
  onMarkAsLesson,
  onOpenSourceItem,
  onTimeChanged,
  showTimeTrackingUi = true,
  linksTick,
  onLinksChanged,
  onFlash,
}: Props) {
  const config = project
    ? getProjectConfig(project)
    : projectConfigFromEntity(getWorkspaceEntityConfig())
  const showPriorityDim = config.dimensions.priority
  const showPriority = isActivePriorityStatus(item.status) && showPriorityDim
  const showStatus = config.dimensions.status
  const showType = config.dimensions.type
  const showArtifact = config.dimensions.artifact
  const statusOptions =
    config.statuses.length > 0
      ? config.statuses.map((s) => ({
          value: s.id as ItemStatus,
          label: optionLabel(s, s.id),
        }))
      : FALLBACK_STATUSES
  const typeOptions = config.item_types
  const artifactOptions = config.artifacts
  const parentTema = item.tema_id
    ? temi.find((t) => t.id === item.tema_id) ?? null
    : null
  const treeBackLabel = parentTema?.title ?? project?.name ?? 'Project'
  const backLabel = navigateBackLabel ?? treeBackLabel
  const onBack = () => {
    if (onNavigateBack) {
      onNavigateBack()
      return
    }
    if (parentTema && onBackToTema) onBackToTema(parentTema.id)
    else onBackToProject()
  }

  const artifactGroups = (() => {
    const categories = getWorkspaceEntityConfig().artifact_categories
    const catLabel = (gid: string) => {
      const cat = categories.find((c) => c.id === gid)
      const raw = cat ? optionLabel(cat, gid) : gid
      return raw.toUpperCase()
    }
    const groups = new Map<
      string,
      { id: string; label: string; items: typeof artifactOptions }
    >()
    for (const a of artifactOptions) {
      const gid = a.group || 'other'
      const g = groups.get(gid) ?? {
        id: gid,
        label: catLabel(gid),
        items: [],
      }
      g.items.push(a)
      groups.set(gid, g)
    }
    // Preserve category order from vault settings when present.
    const ordered: Array<{
      id: string
      label: string
      items: typeof artifactOptions
    }> = []
    for (const c of categories) {
      const g = groups.get(c.id)
      if (g) {
        ordered.push(g)
        groups.delete(c.id)
      }
    }
    for (const g of groups.values()) ordered.push(g)
    return ordered
  })()

  return (
    <div className="pane item-pane">
      <header className="pane-header">
        <div>
          <PaneBackNav
            kind="Item"
            kindIcon={
              <IconItem
                className="kind-icon"
                status={item.status}
                priority={item.priority}
              />
            }
            backLabel={backLabel}
            onBack={onBack}
            crumbs={[
              ...(account
                ? [
                    {
                      label: account.name,
                      onClick: onOpenAccount
                        ? () => onOpenAccount(account.id)
                        : undefined,
                    },
                  ]
                : []),
              ...(project
                ? [
                    {
                      label: project.name,
                      onClick: onBackToProject,
                    },
                  ]
                : []),
              ...(parentTema
                ? [
                    {
                      label: parentTema.title,
                      onClick: onBackToTema
                        ? () => onBackToTema(parentTema.id)
                        : undefined,
                    },
                  ]
                : []),
            ]}
          />

          <div className="title-row">
            {showPriority ? (
              <button
                type="button"
                className={`priority-btn level-${item.priority} on`}
                title={`Priority ${priorityLabel(item.priority)} (click to cycle)`}
                aria-label={`Priority ${priorityLabel(item.priority)}`}
                onClick={() =>
                  onChange({ priority: nextPriority(item.priority) })
                }
              >
                <PriorityMark size={16} level={item.priority} />
              </button>
            ) : null}
            <TitleInput
              value={item.title}
              onChange={(title) => onChange({ title })}
              aria-label="Item title"
            />
          </div>
        </div>
        {onPromoteToTema || onMarkAsLesson || onDelete ? (
          <div className="pane-actions">
            {onPromoteToTema ? (
              <button
                type="button"
                className="ghost"
                title="Turn this item into a Tema (same title and notes); the item is removed"
                onClick={onPromoteToTema}
              >
                Make it a Tema
              </button>
            ) : null}
            {onMarkAsLesson ? (
              <button type="button" className="ghost" onClick={onMarkAsLesson}>
                Mark as lesson
              </button>
            ) : null}
            {onDelete ? (
              <button
                type="button"
                className="ghost danger icon-action"
                title="Delete"
                aria-label="Delete"
                onClick={onDelete}
              >
                <IconTrash className="kind-icon" />
              </button>
            ) : null}
          </div>
        ) : null}
      </header>

      {item.source_item_id ? (
        <p className="lesson-source">
          {sourceItem && onOpenSourceItem ? (
            <button
              type="button"
              className="linkish"
              onClick={() => onOpenSourceItem(item.source_item_id!)}
            >
              Source item: {sourceItem.title}
            </button>
          ) : (
            <span className="muted small">Source item linked</span>
          )}
        </p>
      ) : null}

      <section className="props" aria-label="Properties">
        <div className="props-head">
          <span>Properties</span>
        </div>

        {showStatus ? (
          <div className="prop-row" role="radiogroup" aria-label="Status">
            <div className="prop-key">status</div>
            <div className="prop-val">
              {statusOptions.map((s) => (
                <label key={s.value} className="check">
                  <input
                    type="radio"
                    name={`item-status-${item.id}`}
                    checked={item.status === s.value}
                    onChange={() => onChange({ status: s.value })}
                  />
                  {s.label}
                </label>
              ))}
            </div>
          </div>
        ) : null}

        {showType ? (
          <div className="prop-row" role="radiogroup" aria-label="Type">
            <div className="prop-key">type</div>
            <div className="prop-val">
              {typeOptions.map((t) => (
                <label key={t.id} className="check item-type-option">
                  <input
                    type="radio"
                    name={`item-type-${item.id}`}
                    checked={item.item_type === t.id}
                    onChange={() => onChange({ item_type: t.id })}
                    onClick={(e) => {
                      if (item.item_type === t.id) {
                        e.preventDefault()
                        onChange({ item_type: null })
                      }
                    }}
                  />
                  <ItemTypeIcon type={t.id} />
                  {optionLabel(t, t.id)}
                </label>
              ))}
            </div>
          </div>
        ) : null}

        {showArtifact ? (
          <div className="prop-row item-crm-artifact-row">
            <label className="prop-key" htmlFor={`item-crm-artifact-${item.id}`}>
              artifact
            </label>
            <div className="prop-val">
              <select
                id={`item-crm-artifact-${item.id}`}
                aria-label="Artifact"
                value={item.crm_artifact ?? ''}
                onChange={(e) =>
                  onChange({ crm_artifact: parseCrmArtifact(e.target.value) })
                }
              >
                <option value="">—</option>
                {artifactGroups.map((group) => (
                  <optgroup key={group.id} label={group.label}>
                    {group.items.map((a) => (
                      <option key={a.id} value={a.id}>
                        {optionLabel(a, a.id)}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
          </div>
        ) : null}

        <div className="prop-row">
          <div className="prop-key">tema</div>
          <div className="prop-val">
            <select
              value={item.tema_id ?? ''}
              onChange={(e) =>
                onChange({ tema_id: e.target.value ? e.target.value : null })
              }
            >
              <option value="">— Quick Item —</option>
              {temi.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        {showPriority ? (
          <div
            className="prop-row"
            role="radiogroup"
            aria-label="Priority"
          >
            <div className="prop-key">priority</div>
            <div className="prop-val">
              {(config.priorities.length > 0
                ? config.priorities
                : ITEM_PRIORITIES.map((p) => ({
                    value: p.value,
                    label_en: p.label,
                    label_it: p.label,
                  }))
              ).map((p) => (
                <label key={p.value} className="check item-priority-option">
                  <input
                    type="radio"
                    name={`item-priority-${item.id}`}
                    checked={item.priority === p.value}
                    onChange={() => onChange({ priority: p.value })}
                  />
                  <PriorityMark
                    className="priority-mark inline"
                    size={14}
                    level={p.value}
                  />
                  {optionLabel(p, String(p.value))}
                </label>
              ))}
            </div>
          </div>
        ) : null}

        <div className="prop-row">
          <div className="prop-key">start</div>
          <div className="prop-val">
            <span className="muted">{formatDateTime(item.start_at) || '—'}</span>
          </div>
        </div>

        <div className="prop-row">
          <div className="prop-key">end</div>
          <div className="prop-val">
            <span className="muted">{formatDateTime(item.end_at) || '—'}</span>
          </div>
        </div>

        <CalendarDateFields
          startDate={item.start_date}
          dueAt={item.due_at}
          onChange={onChange}
        />
      </section>

      {showTimeTrackingUi ? (
        <TimeTracker
          subject={{ kind: 'item', id: item.id }}
          onTimeChanged={onTimeChanged}
        />
      ) : null}

      <EntityLinksSection
        ownerKind="item"
        ownerId={item.id}
        tick={linksTick}
        onChanged={onLinksChanged}
        onFlash={onFlash}
      />

      <label className="body-field">
        <span>Notes</span>
        <NotesEditor
          value={item.body}
          rows={14}
          placeholder="Free text… Use - for lists, Tab to indent"
          aria-label="Item notes"
          onChange={(body) => onChange({ body })}
        />
      </label>

      <footer className="editor-meta">
        <span>created {formatDateTime(item.created_at)}</span>
        <span>updated {formatDateTime(item.updated_at)}</span>
      </footer>
    </div>
  )
}
