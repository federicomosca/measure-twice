import type { ProjectTemplate, WorkspaceSettings } from '../db/types'
import { useI18n } from '../hooks/useI18n'
import type { ProjectTypeDef } from '../lib/projectTypes'
import { IconTemplates } from './KindIcons'
import { PaneBackNav } from './PaneBackNav'
import { TEMPLATE_PICK_NEW } from './ProjectConfigPanel'
import { TemplateEditorPanel } from './TemplateEditorPanel'

type Props = {
  workspaceName: string
  settings: WorkspaceSettings
  projectTemplates: ProjectTemplate[]
  typeDefs: ProjectTypeDef[]
  busy?: boolean
  onChangeSettings: (patch: Partial<WorkspaceSettings>) => void
  onCreateTemplate: () => ProjectTemplate
  onUpdateTemplate: (
    id: string,
    patch: Partial<Pick<ProjectTemplate, 'name' | 'project_type' | 'config_json'>>,
  ) => void
  onDeleteTemplate: (id: string) => void
  onBack: () => void
  backLabel?: string
  onOpenWorkspaceSettings?: () => void
}

/**
 * Dedicated Templates page — edit / add / delete project templates
 * (including standards). Opened from the brand Templates button.
 */
export function TemplatesView({
  workspaceName,
  settings,
  projectTemplates,
  typeDefs,
  busy = false,
  onChangeSettings,
  onCreateTemplate,
  onUpdateTemplate,
  onDeleteTemplate,
  onBack,
  backLabel = 'Home',
  onOpenWorkspaceSettings,
}: Props) {
  const { t } = useI18n()

  const onDefaultTemplatePick = (value: string) => {
    if (value === TEMPLATE_PICK_NEW) {
      const created = onCreateTemplate()
      onChangeSettings({ default_project_template_id: created.id })
      return
    }
    onChangeSettings({
      default_project_template_id: value || null,
    })
  }

  return (
    <div className="pane templates-pane">
      <header className="pane-header">
        <div>
          <PaneBackNav
            kind={t('nav.templates')}
            kindIcon={<IconTemplates className="kind-icon" />}
            backLabel={backLabel}
            onBack={onBack}
          />
          <h1>{t('nav.templates')}</h1>
        </div>
        {onOpenWorkspaceSettings ? (
          <div className="pane-actions">
            <button
              type="button"
              className="ghost"
              onClick={onOpenWorkspaceSettings}
            >
              {t('workspaces.settings')}
            </button>
          </div>
        ) : null}
      </header>

      <p className="muted small workspaces-lead">
        {t('workspaces.active')}:{' '}
        <strong>{workspaceName || t('nav.workspace')}</strong>.{' '}
        {t('templates.lead')}
      </p>

      <section className="moc-section" aria-label={t('nav.templates')}>
        <h3 className="workspaces-settings-sub">
          {t('workspaces.defaultTemplate')}
        </h3>
        <p className="muted small">{t('workspaces.defaultTemplateHint')}</p>
        <div className="settings-select-field">
          <select
            aria-label={t('workspaces.defaultTemplate')}
            disabled={busy}
            value={settings.default_project_template_id ?? ''}
            onChange={(e) => onDefaultTemplatePick(e.target.value)}
          >
            <option value="">{t('workspaces.defaultTemplate.none')}</option>
            <option value={TEMPLATE_PICK_NEW}>
              {t('workspaces.defaultTemplate.new')}
            </option>
            {[...projectTemplates]
              .sort((a, b) =>
                a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
              )
              .map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  {tpl.name}
                  {tpl.builtin ? ' (standard)' : ''}
                </option>
              ))}
          </select>
        </div>

        <TemplateEditorPanel
          templates={projectTemplates}
          typeDefs={typeDefs}
          selectedId={settings.default_project_template_id}
          busy={busy}
          openByDefault
          onCreatedTemplate={(id) =>
            onChangeSettings({ default_project_template_id: id })
          }
          onCreateTemplate={onCreateTemplate}
          onUpdateTemplate={onUpdateTemplate}
          onDeleteTemplate={onDeleteTemplate}
        />
      </section>
    </div>
  )
}
