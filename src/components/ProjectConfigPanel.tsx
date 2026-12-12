import { useMemo, useState } from 'react'
import type { Project, ProjectTemplate } from '../db/types'
import {
  optionLabel,
  type LabeledOption,
  type ProjectConfig,
  type ProjectDimensions,
} from '../lib/projectConfig'
import { projectTypeLabel, type ProjectTypeDef } from '../lib/projectTypes'
import { IconPlus } from './KindIcons'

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
          className="ghost tiny add-action"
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
              className="ghost tiny danger"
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
}: Props) {
  /** Expanded by default — stages/types/templates were too easy to miss. */
  const [open, setOpen] = useState(true)
  const [labelsOpen, setLabelsOpen] = useState(false)
  const [templateName, setTemplateName] = useState('')
  const typeDef = useMemo(
    () => typeDefs.find((t) => t.id === project.project_type),
    [typeDefs, project.project_type],
  )

  const patchConfig = (partial: Partial<ProjectConfig>) => {
    onConfigChange({ ...config, ...partial })
  }

  const patchDim = (key: keyof ProjectDimensions, value: boolean) => {
    patchConfig({
      dimensions: { ...config.dimensions, [key]: value },
    })
  }

  return (
    <section className="project-config-panel" aria-label="Project type and template">
      <div className="section-head project-config-head">
        <h2>Template &amp; config</h2>
        <div className="project-config-head-actions">
          <button
            type="button"
            className="ghost tiny"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? 'Hide editor' : 'Customize stages & types'}
          </button>
          <button
            type="button"
            className="ghost tiny"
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
            value={project.project_type}
            aria-label="Project type"
            onChange={(e) => onTypeChange(e.target.value)}
          >
            {typeDefs.map((t) => (
              <option key={t.id} value={t.id}>
                {projectTypeLabel(t, t.id)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {labelsOpen ? (
        <div className="project-type-labels">
          <p className="muted small">
            Customize picklist labels (ids stay stable).
          </p>
          <ul className="project-config-options">
            {typeDefs.map((t) => (
              <li key={t.id}>
                <code className="project-config-id">{t.id}</code>
                <input
                  value={t.label_it}
                  aria-label={`${t.id} Italian label`}
                  placeholder="IT label"
                  onChange={(e) =>
                    onTypeLabelChange(t.id, { label_it: e.target.value })
                  }
                />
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
            <label className="inline-field">
              <span>Apply template</span>
              <select
                aria-label="Apply template"
                defaultValue=""
                onChange={(e) => {
                  const id = e.target.value
                  e.target.value = ''
                  if (id) onApplyTemplate(id)
                }}
              >
                <option value="">—</option>
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                    {t.builtin ? ' (builtin)' : ''}
                  </option>
                ))}
              </select>
            </label>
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
