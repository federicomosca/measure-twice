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
  addLabel = 'Add',
}: {
  title: string
  options: LabeledOption[]
  onChange: (next: LabeledOption[]) => void
  idPrefix: string
  disabled?: boolean
  addLabel?: string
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
          {addLabel}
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

/** Artifacts with category assignment (group id). */
function ArtifactListEditor({
  title,
  options,
  categories,
  onChange,
  disabled,
}: {
  title: string
  options: LabeledOption[]
  categories: LabeledOption[]
  onChange: (next: LabeledOption[]) => void
  disabled?: boolean
}) {
  const defaultGroup = categories[0]?.id
  return (
    <div className="project-config-list">
      <div className="project-config-list-head">
        <strong>{title}</strong>
        <button
          type="button"
          className="ghost add-action"
          disabled={disabled || categories.length === 0}
          onClick={() =>
            onChange([
              ...options,
              {
                id: newOptionId('artifact'),
                label_en: 'New',
                label_it: 'New',
                group: defaultGroup,
              },
            ])
          }
        >
          <IconPlus className="kind-icon" />
          Add
        </button>
      </div>
      <ul className="project-config-options project-config-artifacts">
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
            <select
              value={opt.group ?? ''}
              disabled={disabled || categories.length === 0}
              aria-label={`${optionLabel(opt)} category`}
              onChange={(e) => {
                const group = e.target.value || undefined
                onChange(
                  options.map((o, i) =>
                    i === index ? { ...o, group } : o,
                  ),
                )
              }}
            >
              {categories.length === 0 ? (
                <option value="">—</option>
              ) : null}
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {optionLabel(c)}
                </option>
              ))}
            </select>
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

type FeatureRow =
  | {
      kind: 'paired'
      key: keyof WorkspaceSettings
      pairedNav: keyof WorkspaceSettings
      label: string
      hintKey: MessageKey
    }
  | {
      kind: 'nav'
      key: 'nav_pipeline' | 'nav_learn' | 'nav_calendar'
      label: string
      hintKey: MessageKey
    }

/**
 * Settings for the active vault — features, nav, and entity config
 * (Project / Tema / Item). Manage vaults lives at the top.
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

  /** Order: Time tracking, Pipeline, Learn, Accounts, Calendar. */
  const featureRows: FeatureRow[] = [
    {
      kind: 'paired',
      key: 'show_time_tracking',
      pairedNav: 'nav_time',
      label: t('workspaces.timeTracking'),
      hintKey: 'workspaces.nav.timeHint',
    },
    {
      kind: 'nav',
      key: 'nav_pipeline',
      label: t('workspaces.nav.pipeline'),
      hintKey: 'workspaces.nav.pipelineHint',
    },
    {
      kind: 'nav',
      key: 'nav_learn',
      label: t('workspaces.nav.learn'),
      hintKey: 'workspaces.nav.learnHint',
    },
    {
      kind: 'paired',
      key: 'accounts_enabled',
      pairedNav: 'nav_accounts',
      label: t('workspaces.accounts'),
      hintKey: 'workspaces.nav.accountsHint',
    },
    {
      kind: 'nav',
      key: 'nav_calendar',
      label: t('workspaces.nav.calendar'),
      hintKey: 'workspaces.nav.calendarHint',
    },
  ]

  const projectToggles: Array<{
    key: 'project_urls' | 'project_local_paths' | 'project_documents'
    label: string
  }> = [
    { key: 'project_urls', label: t('workspaces.entity.projectUrls') },
    {
      key: 'project_local_paths',
      label: t('workspaces.entity.projectLocalPaths'),
    },
    {
      key: 'project_documents',
      label: t('workspaces.entity.projectDocuments'),
    },
  ]

  const onCategoriesChange = (next: LabeledOption[]) => {
    const ids = new Set(next.map((c) => c.id))
    const fallback = next[0]?.id
    const artifacts = entity.artifacts.map((a) => {
      if (a.group && ids.has(a.group)) return a
      return { ...a, group: fallback }
    })
    onChangeEntityConfig({
      artifact_categories: next,
      artifacts,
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
                if (row.kind === 'paired') {
                  const patch: Partial<WorkspaceSettings> = {
                    [row.key]: on,
                    [row.pairedNav]: on,
                  }
                  onChange(patch)
                  return
                }
                onChange({ [row.key]: on })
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

        <h3 className="workspaces-settings-sub">
          {t('workspaces.entity.project')}
        </h3>
        <p className="muted small">{t('workspaces.entity.projectHint')}</p>
        {projectToggles.map((row) => (
          <div key={row.key} className="workspaces-nav-toggle-row">
            <div className="workspaces-nav-toggle-copy">
              <span className="workspaces-nav-toggle-label">{row.label}</span>
            </div>
            <SettingsChipGroup
              label={row.label}
              value={Boolean(entity[row.key])}
              disabled={busy}
              onChange={(on) => onChangeEntityConfig({ [row.key]: on })}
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
        <div className="workspaces-nav-toggle-row">
          <div className="workspaces-nav-toggle-copy">
            <span className="workspaces-nav-toggle-label">
              {t('workspaces.entity.dueDates')}
            </span>
          </div>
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
        </div>
        <div className="workspaces-nav-toggle-row">
          <div className="workspaces-nav-toggle-copy">
            <span className="workspaces-nav-toggle-label">
              {t('workspaces.entity.priority')}
            </span>
          </div>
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
        </div>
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
          title={t('workspaces.entity.artifactCategories')}
          idPrefix="artifact_cat"
          options={entity.artifact_categories}
          disabled={busy}
          onChange={onCategoriesChange}
        />
        <ArtifactListEditor
          title={t('workspaces.entity.artifacts')}
          options={entity.artifacts}
          categories={entity.artifact_categories}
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
