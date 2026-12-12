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
import type { MessageKey } from '../lib/i18n'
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

/** Config table: editable labels only (ids stay stable / auto-generated). */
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

type ToggleRow = {
  key: keyof WorkspaceSettings
  label: string
  hintKey: MessageKey
  /** When set, flips feature + matching nav together. */
  pairedNav?: keyof WorkspaceSettings
}

/**
 * Settings for the active vault — features, nav, and entity config
 * (Tema / Item). Manage vaults lives at the top. No Templates / empty Project.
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

  const featureRows: ToggleRow[] = [
    {
      key: 'show_time_tracking',
      label: t('workspaces.timeTracking'),
      hintKey: 'workspaces.nav.timeHint',
      pairedNav: 'nav_time',
    },
    {
      key: 'accounts_enabled',
      label: t('workspaces.accounts'),
      hintKey: 'workspaces.nav.accountsHint',
      pairedNav: 'nav_accounts',
    },
  ]

  const additionalRows: Array<{
    key: 'nav_pipeline' | 'nav_learn' | 'nav_calendar'
    label: string
    hintKey: MessageKey
  }> = [
    {
      key: 'nav_pipeline',
      label: t('workspaces.nav.pipeline'),
      hintKey: 'workspaces.nav.pipelineHint',
    },
    {
      key: 'nav_learn',
      label: t('workspaces.nav.learn'),
      hintKey: 'workspaces.nav.learnHint',
    },
    {
      key: 'nav_calendar',
      label: t('workspaces.nav.calendar'),
      hintKey: 'workspaces.nav.calendarHint',
    },
  ]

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

        <h3 className="workspaces-settings-sub">
          {t('workspaces.navAdditional')}
        </h3>
        <p className="muted small">{t('workspaces.navAdditionalHint')}</p>

        {featureRows.map((row) => (
          <div key={String(row.key)} className="workspaces-nav-toggle-row">
            <div className="workspaces-nav-toggle-copy">
              <span className="workspaces-nav-toggle-label">{row.label}</span>
              <span className="muted small workspaces-nav-toggle-hint">
                {t(row.hintKey)}
              </span>
            </div>
            <SettingsChipGroup
              label={row.label}
              value={Boolean(settings[row.key])}
              disabled={busy}
              onChange={(on) => {
                const patch: Partial<WorkspaceSettings> = {
                  [row.key]: on,
                }
                if (row.pairedNav) {
                  ;(patch as Record<string, boolean>)[row.pairedNav] = on
                }
                onChange(patch)
              }}
              options={
                [
                  { value: true, label: t('common.on') },
                  { value: false, label: t('common.off') },
                ] as const
              }
            />
          </div>
        ))}

        {additionalRows.map((row) => (
          <div key={row.key} className="workspaces-nav-toggle-row">
            <div className="workspaces-nav-toggle-copy">
              <span className="workspaces-nav-toggle-label">{row.label}</span>
              <span className="muted small workspaces-nav-toggle-hint">
                {t(row.hintKey)}
              </span>
            </div>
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

        <h3 className="workspaces-settings-sub">{t('workspaces.entity.tema')}</h3>
        <p className="muted small">{t('workspaces.entity.temaHint')}</p>
        <SettingsChipGroup
          label={t('workspaces.entity.dueDates')}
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
          label={t('workspaces.entity.priority')}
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
          title={t('workspaces.entity.stages')}
          idPrefix="stage"
          options={entity.stages}
          disabled={busy}
          onChange={(stages) => onChangeEntityConfig({ stages })}
        />
        <OptionListEditor
          title={t('workspaces.entity.types')}
          idPrefix="type"
          options={entity.item_types}
          disabled={busy}
          onChange={(item_types) =>
            onChangeEntityConfig({
              item_types: item_types.filter((x) => x.id !== 'mixed'),
            })
          }
        />

        <h3 className="workspaces-settings-sub">{t('workspaces.entity.item')}</h3>
        <p className="muted small">{t('workspaces.entity.itemHint')}</p>
        <OptionListEditor
          title={t('workspaces.entity.statuses')}
          idPrefix="status"
          options={entity.statuses}
          disabled={busy}
          onChange={(statuses) => onChangeEntityConfig({ statuses })}
        />
        <OptionListEditor
          title={t('workspaces.entity.artifacts')}
          idPrefix="artifact"
          options={entity.artifacts}
          disabled={busy}
          onChange={(artifacts) => onChangeEntityConfig({ artifacts })}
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
      </section>
    </div>
  )
}
