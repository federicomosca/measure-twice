import type { WorkspaceSettings } from '../db/types'
import { useI18n } from '../hooks/useI18n'
import {
  IconExport,
  IconImport,
  IconWorkspace,
} from './KindIcons'
import { PaneBackNav } from './PaneBackNav'
import { SettingsChipGroup } from './SettingsChips'

type Props = {
  workspaceName: string
  settings: WorkspaceSettings
  busy?: boolean
  onChange: (patch: Partial<WorkspaceSettings>) => void
  onBack: () => void
  backLabel?: string
  onExport?: () => void
  onImport?: () => void
  onOpenWorkspaces?: () => void
  onOpenTemplates?: () => void
}

/**
 * Settings for the active vault only (time track, accounts, nav, export/import).
 * Templates live on the dedicated Templates page.
 */
export function WorkspaceSettingsView({
  workspaceName,
  settings,
  busy = false,
  onChange,
  onBack,
  backLabel = 'Home',
  onExport,
  onImport,
  onOpenWorkspaces,
  onOpenTemplates,
}: Props) {
  const { t } = useI18n()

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
        {onOpenTemplates ? (
          <div className="pane-actions">
            <button type="button" className="ghost" onClick={onOpenTemplates}>
              {t('nav.templates')}
            </button>
          </div>
        ) : null}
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
              nav_time: on,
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
              nav_accounts: on,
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
            },
            {
              key: 'nav_learn' as const,
              label: t('workspaces.nav.learn'),
            },
            {
              key: 'nav_calendar' as const,
              label: t('workspaces.nav.calendar'),
            },
          ] as const
        ).map((row) => (
          <div key={row.key} className="workspaces-nav-toggle-row">
            <span className="workspaces-nav-toggle-label">{row.label}</span>
            <SettingsChipGroup
              label={row.label}
              value={Boolean(settings[row.key])}
              disabled={busy}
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
          {onExport ? (
            <button
              type="button"
              className="ghost"
              disabled={busy}
              onClick={onExport}
            >
              <IconExport className="kind-icon" />
              {t('workspaces.export')}
            </button>
          ) : null}
          {onImport ? (
            <button
              type="button"
              className="ghost"
              disabled={busy}
              onClick={onImport}
            >
              <IconImport className="kind-icon" />
              {t('workspaces.import')}
            </button>
          ) : null}
        </div>

        {onOpenWorkspaces ? (
          <>
            <h3 className="workspaces-settings-sub">
              {t('workspaces.manageVaults')}
            </h3>
            <p className="muted small">{t('workspaces.manageVaultsHint')}</p>
            <button
              type="button"
              className="ghost"
              disabled={busy}
              onClick={onOpenWorkspaces}
            >
              {t('workspaces.manageVaults')}
            </button>
          </>
        ) : null}
      </section>
    </div>
  )
}
