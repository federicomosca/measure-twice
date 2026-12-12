import { useMemo, useState } from 'react'
import type { ProjectTemplate } from '../db/types'
import {
  optionLabel,
  parseProjectConfig,
  serializeProjectConfig,
  type LabeledOption,
  type ProjectConfig,
  type ProjectDimensions,
} from '../lib/projectConfig'
import { projectTypeLabel, type ProjectTypeDef } from '../lib/projectTypes'
import { IconPlus, IconTrash } from './KindIcons'
import { TEMPLATE_PICK_NEW } from './ProjectConfigPanel'

type Props = {
  templates: ProjectTemplate[]
  typeDefs: ProjectTypeDef[]
  /** Currently selected default template id (workspace settings). */
  selectedId?: string | null
  busy?: boolean
  /** Start with the editor body open (Templates page). */
  openByDefault?: boolean
  /** Called when “New template” is created (e.g. set as workspace default). */
  onCreatedTemplate?: (templateId: string) => void
  onCreateTemplate: () => ProjectTemplate
  onUpdateTemplate: (
    id: string,
    patch: Partial<Pick<ProjectTemplate, 'name' | 'project_type' | 'config_json'>>,
  ) => void
  /** Delete any template (including standards). */
  onDeleteTemplate: (id: string) => void
}

const DIM_KEYS: { key: keyof ProjectDimensions; label: string }[] = [
  { key: 'status', label: 'Status' },
  { key: 'type', label: 'Type' },
  { key: 'artifact', label: 'Artifact' },
  { key: 'priority', label: 'Priority' },
]

function newOptionId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}`
}

function OptionListEditor({
  title,
  options,
  onChange,
  idPrefix,
  disabled,
}: {
  title: string
  options: LabeledOption[]
  onChange: (next: LabeledOption[]) => void
  idPrefix: string
  disabled?: boolean
}) {
  return (
    <div className="project-config-list">
      <div className="project-config-list-head">
        <strong>{title}</strong>
        <button
          type="button"
          className="ghost add-action"
          disabled={disabled}
          onClick={() =>
            onChange([
              ...options,
              {
                id: newOptionId(idPrefix),
                label_en: 'New',
                label_it: 'Nuovo',
              },
            ])
          }
        >
          <IconPlus className="kind-icon" />
          Add
        </button>
      </div>
      <ul className="project-config-options">
        {options.map((opt, index) => (
          <li key={`${opt.id}-${index}`}>
            <input
              className="project-config-id"
              value={opt.id}
              disabled={disabled}
              aria-label={`${title} id`}
              onChange={(e) => {
                const id = e.target.value.trim().replace(/\s+/g, '_')
                onChange(
                  options.map((o, i) =>
                    i === index ? { ...o, id: id || o.id } : o,
                  ),
                )
              }}
            />
            <input
              value={optionLabel(opt)}
              disabled={disabled}
              aria-label={`${title} label`}
              onChange={(e) => {
                const label = e.target.value
                onChange(
                  options.map((o, i) =>
                    i === index
                      ? { ...o, label_it: label, label_en: label }
                      : o,
                  ),
                )
              }}
            />
            <button
              type="button"
              className="ghost danger"
              disabled={disabled}
              aria-label={`Remove ${optionLabel(opt)}`}
              onClick={() =>
                onChange(options.filter((_, i) => i !== index))
              }
            >
              ×
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

/**
 * Template editor: picklist (+ New template); edits selected template
 * including standards. Used on the Templates page.
 */
export function TemplateEditorPanel({
  templates,
  typeDefs,
  selectedId = null,
  busy = false,
  openByDefault = false,
  onCreatedTemplate,
  onCreateTemplate,
  onUpdateTemplate,
  onDeleteTemplate,
}: Props) {
  const [open, setOpen] = useState(openByDefault)
  /** undefined = follow workspace default selection. */
  const [pickedId, setPickedId] = useState<string | null | undefined>(undefined)
  const editingId = pickedId !== undefined ? pickedId : (selectedId ?? null)

  const templatesSorted = useMemo(
    () =>
      [...templates].sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
      ),
    [templates],
  )

  const editing = useMemo(
    () => templatesSorted.find((t) => t.id === editingId) ?? null,
    [templatesSorted, editingId],
  )

  const config: ProjectConfig | null = useMemo(() => {
    if (!editing) return null
    return parseProjectConfig(editing.config_json, editing.project_type)
  }, [editing])

  const commitConfig = (next: ProjectConfig) => {
    if (!editing) return
    onUpdateTemplate(editing.id, {
      config_json: serializeProjectConfig(next),
    })
  }

  const patchConfig = (partial: Partial<ProjectConfig>) => {
    if (!config) return
    commitConfig({ ...config, ...partial })
  }

  const patchDim = (key: keyof ProjectDimensions, value: boolean) => {
    if (!config) return
    patchConfig({
      dimensions: { ...config.dimensions, [key]: value },
    })
  }

  const onPick = (value: string) => {
    if (value === TEMPLATE_PICK_NEW) {
      const created = onCreateTemplate()
      setPickedId(created.id)
      onCreatedTemplate?.(created.id)
      setOpen(true)
      return
    }
    setPickedId(value || null)
  }

  return (
    <section
      className="project-config-panel workspace-template-editor"
      aria-label="Template editor"
    >
      <div className="section-head project-config-head">
        <h2>Template editor</h2>
        <div className="project-config-head-actions">
          <button
            type="button"
            className="ghost"
            aria-expanded={open}
            disabled={busy}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? 'Hide editor' : 'Open editor'}
          </button>
        </div>
      </div>

      <div className="meta-row meta-row-edit project-type-row">
        <label className="inline-field">
          <span>Template</span>
          <select
            aria-label="Template"
            disabled={busy}
            value={editingId ?? ''}
            onChange={(e) => onPick(e.target.value)}
          >
            <option value="">—</option>
            <option value={TEMPLATE_PICK_NEW}>New template</option>
            {templatesSorted.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
                {t.builtin ? ' (standard)' : ''}
              </option>
            ))}
          </select>
        </label>
        {editing ? (
          <button
            type="button"
            className="ghost danger icon-action"
            title={`Delete template “${editing.name}”`}
            aria-label={`Delete template ${editing.name}`}
            disabled={busy}
            onClick={() => {
              const id = editing.id
              onDeleteTemplate(id)
              setPickedId(null)
            }}
          >
            <IconTrash className="kind-icon" />
          </button>
        ) : null}
      </div>

      {open && editing && config ? (
        <div className="project-config-body">
          <p className="muted small">
            Edit stages and dimensions for this template
            {editing.builtin ? ' (standard)' : ''}. Changes save immediately.
          </p>

          <div className="meta-row meta-row-edit project-type-row">
            <label className="inline-field">
              <span>Name</span>
              <input
                value={editing.name}
                disabled={busy}
                aria-label="Template name"
                onChange={(e) =>
                  onUpdateTemplate(editing.id, { name: e.target.value })
                }
              />
            </label>
            <label className="inline-field">
              <span>Type</span>
              <select
                value={editing.project_type}
                disabled={busy}
                aria-label="Template project type"
                onChange={(e) =>
                  onUpdateTemplate(editing.id, {
                    project_type: e.target.value,
                  })
                }
              >
                {typeDefs.map((t) => (
                  <option key={t.id} value={t.id}>
                    {projectTypeLabel(t, t.id)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div
            className="project-config-dims"
            role="group"
            aria-label="Dimensions"
          >
            <span className="prop-key">Dimensions</span>
            {DIM_KEYS.map((d) => (
              <label key={d.key} className="check">
                <input
                  type="checkbox"
                  disabled={busy}
                  checked={config.dimensions[d.key]}
                  onChange={(e) => patchDim(d.key, e.target.checked)}
                />
                {d.label}
              </label>
            ))}
            <label className="check">
              <input
                type="checkbox"
                disabled={busy}
                checked={config.sal_phases}
                onChange={(e) => patchConfig({ sal_phases: e.target.checked })}
              />
              SAL phases
            </label>
            <label className="check">
              <input
                type="checkbox"
                disabled={busy}
                checked={config.show_repository}
                onChange={(e) =>
                  patchConfig({ show_repository: e.target.checked })
                }
              />
              Repository
            </label>
          </div>

          <OptionListEditor
            title="Stages"
            idPrefix="stage"
            options={config.stages}
            disabled={busy}
            onChange={(stages) => patchConfig({ stages })}
          />
          {config.dimensions.type ? (
            <OptionListEditor
              title="Item / Tema types"
              idPrefix="type"
              options={config.item_types}
              disabled={busy}
              onChange={(item_types) => patchConfig({ item_types })}
            />
          ) : null}
          {config.dimensions.status ? (
            <OptionListEditor
              title="Statuses"
              idPrefix="status"
              options={config.statuses}
              disabled={busy}
              onChange={(statuses) => patchConfig({ statuses })}
            />
          ) : null}
          {config.dimensions.artifact ? (
            <OptionListEditor
              title="Artifacts"
              idPrefix="artifact"
              options={config.artifacts}
              disabled={busy}
              onChange={(artifacts) => patchConfig({ artifacts })}
            />
          ) : null}
        </div>
      ) : null}
    </section>
  )
}
