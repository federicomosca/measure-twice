import { useMemo } from 'react'
import type { WorkspaceSettings } from '../db/types'
import {
  optionLabel,
  type LabeledOption,
} from '../lib/projectConfig'
import {
  parseWorkspaceEntityConfig,
  type WorkspaceEntityConfig,
} from '../lib/workspaceEntityConfig'
import { useI18n } from '../hooks/useI18n'
import {
  IconExport,
  IconImport,
  IconPlus,
  IconWorkspace,
} from './KindIcons'
import { PaneBackNav } from './PaneBackNav'
import { SettingsChipGroup } from './SettingsChips'

type Props = {
  workspaceName: string
  settings: WorkspaceSettings
  busy?: boolean
  onChange: (patch: Partial<WorkspaceSettings>) => void
  onChangeEntityConfig: (patch: Partial<WorkspaceEntityConfig>) => void
  onBack: () => void
  backLabel?: string
  onExport?: () => void
  onImport?: () => void
  onOpenWorkspaces?: () => void
}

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
                label_it: 'New',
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
 * Settings for the active vault — features, nav, and entity config
 * (Project / Tema / Item). No Templates model.
 */
export function WorkspaceSettingsView({
  workspaceName,
  settings,
  busy = false,
  onChange,
  onChangeEntityConfig,
  onBack,
  backLabel = 'Home',
  onExport,
  onImport,
  onOpenWorkspaces,
}: Props) {
  const { t } = useI18n()
  const entity = useMemo(
    () => parseWorkspaceEntityConfig(settings.entity_config_json),
    [settings.entity_config_json],
  )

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

        <h3 className="workspaces-settings-sub">Project</h3>
        <p className="muted small">
          Projects have no Type / Templates section. Stages and types are
          configured under Tema; statuses under Item.
        </p>

        <h3 className="workspaces-settings-sub">Tema</h3>
        <p className="muted small">
          Stages, types, due dates, and priority for Temi. Mixed type is not
          offered.
        </p>
        <SettingsChipGroup
          label="Due dates"
          value={entity.tema_due_dates}
          disabled={busy}
          onChange={(on) => onChangeEntityConfig({ tema_due_dates: on })}
          options={
            [
              { value: true, label: t('common.on') },
              { value: false, label: t('common.off') },
            ] as const
          }
        />
        <SettingsChipGroup
          label="Priority"
          value={entity.tema_priority}
          disabled={busy}
          onChange={(on) => onChangeEntityConfig({ tema_priority: on })}
          options={
            [
              { value: true, label: t('common.on') },
              { value: false, label: t('common.off') },
            ] as const
          }
        />
        <OptionListEditor
          title="Stages"
          idPrefix="stage"
          options={entity.stages}
          disabled={busy}
          onChange={(stages) => onChangeEntityConfig({ stages })}
        />
        <OptionListEditor
          title="Types"
          idPrefix="type"
          options={entity.item_types}
          disabled={busy}
          onChange={(item_types) =>
            onChangeEntityConfig({
              item_types: item_types.filter((x) => x.id !== 'mixed'),
            })
          }
        />

        <h3 className="workspaces-settings-sub">Item</h3>
        <p className="muted small">
          Status list for items. Type is inherited from Tema; priority is
          inherited from Tema when Tema priority is on, and stays editable.
        </p>
        <OptionListEditor
          title="Statuses"
          idPrefix="status"
          options={entity.statuses}
          disabled={busy}
          onChange={(statuses) => onChangeEntityConfig({ statuses })}
        />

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
