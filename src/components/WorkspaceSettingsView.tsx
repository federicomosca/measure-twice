import { useMemo } from 'react'
import type { ProjectTemplate, WorkspaceSettings } from '../db/types'
import { useI18n } from '../hooks/useI18n'
import type { ProjectTypeDef } from '../lib/projectTypes'
import {
  IconExport,
  IconImport,
  IconWorkspace,
} from './KindIcons'
import { PaneBackNav } from './PaneBackNav'
import { TEMPLATE_PICK_NEW } from './ProjectConfigPanel'
import { SettingsChipGroup } from './SettingsChips'
import { TemplateEditorPanel } from './TemplateEditorPanel'

type Props = {
  workspaceName: string
  settings: WorkspaceSettings
  projectTemplates?: ProjectTemplate[]
  typeDefs?: ProjectTypeDef[]
  busy?: boolean
  onChange: (patch: Partial<WorkspaceSettings>) => void
  onCreateTemplate: () => ProjectTemplate
  onUpdateTemplate: (
    id: string,
    patch: Partial<Pick<ProjectTemplate, 'name' | 'project_type' | 'config_json'>>,
  ) => void
  onBack: () => void
  backLabel?: string
  onExport?: () => void
  onImport?: () => void
  onOpenWorkspaces?: () => void
}

/**
 * Settings for the active vault only (template, time track, accounts, nav,
 * export/import). Opened from the brand-nav button next to app Settings.
 */
export function WorkspaceSettingsView({
  workspaceName,
  settings,
  projectTemplates = [],
  typeDefs = [],
  busy = false,
  onChange,
  onCreateTemplate,
  onUpdateTemplate,
  onBack,
  backLabel = 'Home',
  onExport,
  onImport,
  onOpenWorkspaces,
}: Props) {
  const { t } = useI18n()
  const templatesSorted = useMemo(
    () =>
      [...projectTemplates].sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
      ),
    [projectTemplates],
  )

  const onDefaultTemplatePick = (value: string) => {
    if (value === TEMPLATE_PICK_NEW) {
      const created = onCreateTemplate()
      onChange({ default_project_template_id: created.id })
      return
    }
    onChange({
      default_project_template_id: value || null,
    })
  }

  return (
    <div className="pane workspaces-pane workspace-settings-pane">
      <header className="pane-header">
        <div>
          <PaneBackNav
            kind={t('workspaces.settings')}
            kindIcon={<IconWorkspace className="kind-icon" />}
            backLabel={backLabel}
            onBack={onBack}
          />
          <h1>{t('workspaces.settings')}</h1>
        </div>
      </header>

      <p className="muted small workspaces-lead">
        {t('workspaces.active')}:{' '}
        <strong>{workspaceName || t('nav.workspace')}</strong>
        . {t('workspaces.settingsHint')}
      </p>

      <section
        className="moc-section workspaces-settings-section"
        aria-label={t('workspaces.settings')}
      >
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
            {templatesSorted.map((tpl) => (
              <option key={tpl.id} value={tpl.id}>
                {tpl.name}
              </option>
            ))}
          </select>
        </div>

        <TemplateEditorPanel
          templates={projectTemplates}
          typeDefs={typeDefs}
          selectedId={settings.default_project_template_id}
          busy={busy}
          onCreatedTemplate={(id) =>
            onChange({ default_project_template_id: id })
          }
          onCreateTemplate={onCreateTemplate}
          onUpdateTemplate={onUpdateTemplate}
        />

        <h3 className="workspaces-settings-sub">
          {t('workspaces.timeTracking')}
        </h3>
        <p className="muted small">{t('workspaces.timeTrackingHint')}</p>
        <SettingsChipGroup
          label={t('workspaces.timeTracking')}
          value={settings.show_time_tracking}
          disabled={busy}
          onChange={(on) =>
            onChange({
              show_time_tracking: on,
              nav_time: on ? true : false,
            })
          }
          options={
            [
              { value: true, label: t('common.on') },
              { value: false, label: t('common.off') },
            ] as const
          }
        />

        <h3 className="workspaces-settings-sub">{t('workspaces.accounts')}</h3>
        <p className="muted small">{t('workspaces.accountsHint')}</p>
        <SettingsChipGroup
          label={t('workspaces.accounts')}
          value={settings.accounts_enabled}
          disabled={busy}
          onChange={(on) =>
            onChange({
              accounts_enabled: on,
              nav_accounts: on ? true : false,
            })
          }
          options={
            [
              { value: true, label: t('common.on') },
              { value: false, label: t('common.off') },
            ] as const
          }
        />

        <h3 className="workspaces-settings-sub">
          {t('workspaces.navAdditional')}
        </h3>
        <p className="muted small">{t('workspaces.navAdditionalHint')}</p>
        {(
          [
            {
              key: 'nav_pipeline' as const,
              label: t('workspaces.nav.pipeline'),
              disabled: false,
            },
            {
              key: 'nav_time' as const,
              label: t('workspaces.nav.time'),
              disabled: !settings.show_time_tracking,
            },
            {
              key: 'nav_learn' as const,
              label: t('workspaces.nav.learn'),
              disabled: false,
            },
            {
              key: 'nav_accounts' as const,
              label: t('workspaces.nav.accounts'),
              disabled: !settings.accounts_enabled,
            },
            {
              key: 'nav_calendar' as const,
              label: t('workspaces.nav.calendar'),
              disabled: false,
            },
          ] as const
        ).map((row) => (
          <div key={row.key} className="workspaces-nav-toggle-row">
            <span className="workspaces-nav-toggle-label">{row.label}</span>
            <SettingsChipGroup
              label={row.label}
              value={row.disabled ? false : Boolean(settings[row.key])}
              disabled={busy || row.disabled}
              onChange={(on) => onChange({ [row.key]: on })}
              options={
                [
                  { value: true, label: t('common.on') },
                  { value: false, label: t('common.off') },
                ] as const
              }
            />
          </div>
        ))}

        <h3 className="workspaces-settings-sub">{t('nav.importExport')}</h3>
        <p className="muted small">{t('workspaces.importExportHint')}</p>
        <div className="workspaces-io-actions">
          <button
            type="button"
            disabled={busy || !onExport}
            onClick={() => onExport?.()}
          >
            <IconExport className="kind-icon" />
            <span>{t('workspaces.export')}</span>
          </button>
          <button
            type="button"
            disabled={busy || !onImport}
            onClick={() => onImport?.()}
          >
            <IconImport className="kind-icon" />
            <span>{t('workspaces.import')}</span>
          </button>
        </div>

        {onOpenWorkspaces ? (
          <>
            <h3 className="workspaces-settings-sub">{t('nav.workspaces')}</h3>
            <p className="muted small">{t('workspaces.manageVaultsHint')}</p>
            <div className="workspaces-io-actions">
              <button type="button" disabled={busy} onClick={onOpenWorkspaces}>
                {t('workspaces.manageVaults')}
              </button>
            </div>
          </>
        ) : null}
      </section>
    </div>
  )
}
