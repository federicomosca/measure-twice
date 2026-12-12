import { useMemo, useState } from 'react'
import type { Project, ProjectTemplate } from '../db/types'
import {
  optionLabel,
  type LabeledOption,
  type ProjectConfig,
  type ProjectDimensions,
} from '../lib/projectConfig'
import { projectTypeLabel, type ProjectTypeDef } from '../lib/projectTypes'
import { IconPlus, IconTrash } from './KindIcons'

/** Sentinel for “New template” in the apply/picklist. */
export const TEMPLATE_PICK_NEW = '__new_template__'

type Props = {
  project: Project
  config: ProjectConfig
  typeDefs: ProjectTypeDef[]
  templates: ProjectTemplate[]
  onConfigChange: (config: ProjectConfig) => void
  onTypeChange: (projectType: string) => void
  onTypeLabelChange: (
    id: string,
    patch: Partial<Pick<ProjectTypeDef, 'label_en' | 'label_it'>>,
  ) => void
  onSaveAsTemplate: (name: string) => void
  onApplyTemplate: (templateId: string) => void
  /** Create a blank/new template from this project and open the editor. */
  onNewTemplate: () => void
  /** Delete a custom (non-builtin) template. */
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
}: {
  title: string
  options: LabeledOption[]
  onChange: (next: LabeledOption[]) => void
  idPrefix: string
}) {
  return (
    <div className="project-config-list">
      <div className="project-config-list-head">
        <strong>{title}</strong>
        <button
          type="button"
          className="ghost add-action"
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

export function ProjectConfigPanel({
  project,
  config,
  typeDefs,
  templates,
  onConfigChange,
  onTypeChange,
  onTypeLabelChange,
  onSaveAsTemplate,
  onApplyTemplate,
  onNewTemplate,
  onDeleteTemplate,
}: Props) {
  /** Collapsed by default; open via “Customize stages & types”. */
  const [open, setOpen] = useState(false)
  const [labelsOpen, setLabelsOpen] = useState(false)
  const [templateName, setTemplateName] = useState('')
  const typeDef = useMemo(
    () => typeDefs.find((t) => t.id === project.project_type),
    [typeDefs, project.project_type],
  )

  /** Type IS the template — one picklist. Prefer exact config match, else builtin type. */
  const selectedTemplateId = useMemo(() => {
    const exact = templates.find(
      (t) =>
        t.project_type === project.project_type &&
        t.config_json === project.config_json,
    )
    if (exact) return exact.id
    const builtin = templates.find(
      (t) => t.project_type === project.project_type && t.builtin,
    )
    if (builtin) return builtin.id
    return (
      templates.find((t) => t.project_type === project.project_type)?.id ?? ''
    )
  }, [templates, project.project_type, project.config_json])

  const selectedTemplate = useMemo(
    () => templates.find((t) => t.id === selectedTemplateId) ?? null,
    [templates, selectedTemplateId],
  )

  const patchConfig = (partial: Partial<ProjectConfig>) => {
    onConfigChange({ ...config, ...partial })
  }

  const patchDim = (key: keyof ProjectDimensions, value: boolean) => {
    patchConfig({
      dimensions: { ...config.dimensions, [key]: value },
    })
  }

  const onTemplatePick = (value: string) => {
    if (value === TEMPLATE_PICK_NEW) {
      setOpen(true)
      onNewTemplate()
      return
    }
    if (value) onApplyTemplate(value)
  }

  return (
    <section className="project-config-panel" aria-label="Project type and template">
      <div className="section-head project-config-head">
        <h2>Type &amp; config</h2>
        <div className="project-config-head-actions">
          <button
            type="button"
            className="ghost"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? 'Hide editor' : 'Customize stages & types'}
          </button>
          <button
            type="button"
            className="ghost"
            aria-expanded={labelsOpen}
            onClick={() => setLabelsOpen((v) => !v)}
          >
            Type labels
          </button>
        </div>
      </div>

      <div className="meta-row meta-row-edit project-type-row">
        <label className="inline-field">
          <span>Type</span>
          <select
            value={selectedTemplateId}
            aria-label="Project type (template)"
            onChange={(e) => onTemplatePick(e.target.value)}
          >
            <option value={TEMPLATE_PICK_NEW}>New template</option>
            {templates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
                {t.builtin ? ' (builtin)' : ''}
              </option>
            ))}
          </select>
        </label>
        {selectedTemplate && !selectedTemplate.builtin ? (
          <button
            type="button"
            className="ghost danger icon-action"
            title={`Delete template “${selectedTemplate.name}”`}
            aria-label={`Delete template ${selectedTemplate.name}`}
            onClick={() => {
              const id = selectedTemplate.id
              const fallback =
                templates.find(
                  (t) =>
                    t.id !== id &&
                    t.builtin &&
                    t.project_type === project.project_type,
                ) ??
                templates.find((t) => t.id !== id && t.builtin) ??
                null
              onDeleteTemplate(id)
              if (fallback) onApplyTemplate(fallback.id)
              else onTypeChange(project.project_type)
            }}
          >
            <IconTrash className="kind-icon" />
          </button>
        ) : null}
      </div>

      {labelsOpen ? (
        <div className="project-type-labels">
          <p className="muted small">
            Customize picklist labels (ids stay stable). English UI uses the EN
            label.
          </p>
          <ul className="project-config-options">
            {typeDefs.map((t) => (
              <li key={t.id}>
                <code className="project-config-id">{t.id}</code>
                <input
                  value={t.label_en}
                  aria-label={`${t.id} English label`}
                  placeholder="EN label"
                  onChange={(e) =>
                    onTypeLabelChange(t.id, { label_en: e.target.value })
                  }
                />
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {open ? (
        <div className="project-config-body">
          <p className="muted small">
            Template for{' '}
            <strong>{projectTypeLabel(typeDef, project.project_type)}</strong>.
            Edit stages / dimensions on this project, then save as a new
            template if you want to reuse them.
          </p>

          <div className="project-config-dims" role="group" aria-label="Dimensions">
            <span className="prop-key">Dimensions</span>
            {DIM_KEYS.map((d) => (
              <label key={d.key} className="check">
                <input
                  type="checkbox"
                  checked={config.dimensions[d.key]}
                  onChange={(e) => patchDim(d.key, e.target.checked)}
                />
                {d.label}
              </label>
            ))}
            <label className="check">
              <input
                type="checkbox"
                checked={config.sal_phases}
                onChange={(e) => patchConfig({ sal_phases: e.target.checked })}
              />
              SAL phases
            </label>
            <label className="check">
              <input
                type="checkbox"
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
            onChange={(stages) => patchConfig({ stages })}
          />
          {config.dimensions.type ? (
            <OptionListEditor
              title="Item / Tema types"
              idPrefix="type"
              options={config.item_types}
              onChange={(item_types) => patchConfig({ item_types })}
            />
          ) : null}
          {config.dimensions.status ? (
            <OptionListEditor
              title="Statuses"
              idPrefix="status"
              options={config.statuses}
              onChange={(statuses) => patchConfig({ statuses })}
            />
          ) : null}
          {config.dimensions.artifact ? (
            <OptionListEditor
              title="Artifacts"
              idPrefix="artifact"
              options={config.artifacts}
              onChange={(artifacts) => patchConfig({ artifacts })}
            />
          ) : null}

          <div className="project-config-templates">
            <div className="project-config-save-as">
              <input
                value={templateName}
                placeholder="New template name"
                aria-label="New template name"
                onChange={(e) => setTemplateName(e.target.value)}
              />
              <button
                type="button"
                className="ghost"
                onClick={() => {
                  onSaveAsTemplate(templateName)
                  setTemplateName('')
                }}
              >
                Save as template
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}
