import { useMemo } from 'react'
import type { Project, ProjectTemplate } from '../db/types'

/** Sentinel for “New template” in picklists (Templates page / workspace default). */
export const TEMPLATE_PICK_NEW = '__new_template__'

type Props = {
  project: Project
  templates: ProjectTemplate[]
  onApplyTemplate: (templateId: string) => void
}

/**
 * Project page type control — pick/apply a template only.
 * Full edit / delete lives on the Templates page.
 */
export function ProjectConfigPanel({
  project,
  templates,
  onApplyTemplate,
}: Props) {
  /** Prefer exact config match, else builtin for project_type. */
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

  return (
    <section className="project-config-panel" aria-label="Project type">
      <div className="section-head project-config-head">
        <h2>Type</h2>
      </div>
      <p className="muted small">
        Type is the template. Edit or create templates on the Templates page.
      </p>
      <div className="meta-row meta-row-edit project-type-row">
        <label className="inline-field">
          <span>Type</span>
          <select
            value={selectedTemplateId}
            aria-label="Project type (template)"
            onChange={(e) => {
              const id = e.target.value
              if (id) onApplyTemplate(id)
            }}
          >
            {templates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
                {t.builtin ? ' (standard)' : ''}
              </option>
            ))}
          </select>
        </label>
      </div>
    </section>
  )
}
