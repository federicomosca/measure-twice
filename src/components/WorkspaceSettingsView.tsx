import { useMemo } from 'react'
import type { WorkspaceSettings } from '../db/types'
import type { WorkspaceMode } from '../lib/workspaceModePref'
import {
  optionLabel,
  type LabeledOption,
  type PriorityOption,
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
import { VaultEncryptSection } from './VaultEncryptSection'

type Props = {
  workspaceName: string
  settings: WorkspaceSettings
  busy?: boolean
  workspaceMode?: WorkspaceMode
  onChange: (patch: Partial<WorkspaceSettings>) => void
  onChangeEntityConfig: (patch: Partial<WorkspaceEntityConfig>) => void
  onBack: () => void
  backLabel?: string
  onExport?: () => void
  onImport?: () => void
  onOpenWorkspaces?: () => void
  onEncryptionChange?: (encrypted: boolean) => void
}

function newOptionId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}`
}

type EntityRow = {
  logicalName: string
  label: string
  group?: string
}

/**
 * Vault settings table: logical name (read-only) + label (editable).
 * Add/remove only when the list is user-managed (stages, artifacts).
 */
function EntityOptionTable({
  title,
  rows,
  onChange,
  disabled,
  allowAdd = false,
  allowRemove = false,
  idPrefix,
  addLabel = 'Add',
  categories,
}: {
  title: string
  rows: EntityRow[]
  onChange: (next: EntityRow[]) => void
  disabled?: boolean
  allowAdd?: boolean
  allowRemove?: boolean
  idPrefix?: string
  addLabel?: string
  categories?: LabeledOption[]
}) {
  const { t } = useI18n()
  const defaultGroup = categories?.[0]?.id
  return (
    <div className="project-config-list entity-config-table-wrap">
      <div className="project-config-list-head">
        <strong>{title}</strong>
        {allowAdd ? (
          <button
            type="button"
            className="ghost add-action"
            disabled={disabled || (categories && categories.length === 0)}
            onClick={() =>
              onChange([
                ...rows,
                {
                  logicalName: newOptionId(idPrefix || 'opt'),
                  label: 'New',
                  group: defaultGroup,
                },
              ])
            }
          >
            <IconPlus className="kind-icon" />
            {addLabel}
          </button>
        ) : null}
      </div>
      <table className="entity-config-table">
        <thead>
          <tr>
            <th>{t('workspaces.entity.logicalName')}</th>
            <th>{t('workspaces.entity.label')}</th>
            {categories ? (
              <th>{t('workspaces.entity.artifactCategories')}</th>
            ) : null}
            {allowRemove ? <th /> : null}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={`${row.logicalName}-${index}`}>
              <td>
                <code className="project-config-id">{row.logicalName}</code>
              </td>
              <td>
                <input
                  value={row.label}
                  disabled={disabled}
                  aria-label={`${title} ${t('workspaces.entity.label')}`}
                  onChange={(e) => {
                    const label = e.target.value
                    onChange(
                      rows.map((r, i) =>
                        i === index ? { ...r, label } : r,
                      ),
                    )
                  }}
                />
              </td>
              {categories ? (
                <td>
                  <select
                    value={row.group ?? ''}
                    disabled={disabled || categories.length === 0}
                    aria-label={`${row.label} category`}
                    onChange={(e) => {
                      const group = e.target.value || undefined
                      onChange(
                        rows.map((r, i) =>
                          i === index ? { ...r, group } : r,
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
                </td>
              ) : null}
              {allowRemove ? (
                <td>
                  <button
                    type="button"
                    className="ghost danger"
                    disabled={disabled}
                    aria-label={`Remove ${row.label}`}
                    onClick={() =>
                      onChange(rows.filter((_, i) => i !== index))
                    }
                  >
                    ×
                  </button>
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function labeledToRows(options: LabeledOption[]): EntityRow[] {
  return options.map((o) => ({
    logicalName: o.id,
    label: optionLabel(o, o.id),
    group: o.group,
  }))
}

function rowsToLabeled(rows: EntityRow[], previous: LabeledOption[]): LabeledOption[] {
  return rows.map((row) => {
    const prev = previous.find((o) => o.id === row.logicalName)
    return {
      id: row.logicalName,
      label_en: row.label,
      label_it: row.label,
      group: row.group ?? prev?.group,
    }
  })
}

function prioritiesToRows(options: PriorityOption[]): EntityRow[] {
  return options.map((o) => ({
    logicalName: String(o.value),
    label: optionLabel(o, String(o.value)),
  }))
}

function rowsToPriorities(
  rows: EntityRow[],
  previous: PriorityOption[],
): PriorityOption[] {
  const out: PriorityOption[] = []
  for (const row of rows) {
    const value = Number(row.logicalName)
    if (value !== 1 && value !== 2 && value !== 3) continue
    const prev = previous.find((p) => p.value === value)
    out.push({
      value,
      label_en: row.label || prev?.label_en || String(value),
      label_it: row.label || prev?.label_it || row.label || String(value),
    })
  }
  return out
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
 * (Project / Tema / Item). Manage vaults is multi-vault only.
 */
export function WorkspaceSettingsView({
  workspaceName,
  settings,
  busy = false,
  workspaceMode = 'single',
  onChange,
  onChangeEntityConfig,
  onBack,
  backLabel = 'Home',
  onExport,
  onImport,
  onOpenWorkspaces,
  onEncryptionChange,
}: Props) {
  const { t } = useI18n()
  const entity = useMemo(
    () => parseWorkspaceEntityConfig(settings.entity_config_json),
    [settings.entity_config_json],
  )
  const multi = workspaceMode === 'multi'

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

  const renderTypesTable = () => (
    <EntityOptionTable
      title={t('workspaces.entity.types')}
      rows={labeledToRows(entity.item_types)}
      disabled={busy}
      onChange={(rows) =>
        onChangeEntityConfig({
          item_types: rowsToLabeled(rows, entity.item_types),
        })
      }
    />
  )

  const renderPriorityTable = () => (
    <EntityOptionTable
      title={t('workspaces.entity.priority')}
      rows={prioritiesToRows(entity.priorities)}
      disabled={busy}
      onChange={(rows) =>
        onChangeEntityConfig({
          priorities: rowsToPriorities(rows, entity.priorities),
        })
      }
    />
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

      {multi && onOpenWorkspaces ? (
        <section
          className="workspaces-settings-card"
          aria-label={t('workspaces.manageVaults')}
        >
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
        </section>
      ) : null}

      <section
        className="workspaces-settings-card"
        aria-label={t('workspaces.navAdditional')}
      >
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
      </section>

      <section
        className="workspaces-settings-card"
        aria-label={t('workspaces.entity.project')}
      >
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
      </section>

      <section
        className="workspaces-settings-card"
        aria-label={t('workspaces.entity.tema')}
      >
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
        <EntityOptionTable
          title={t('workspaces.entity.stages')}
          idPrefix="stage"
          rows={labeledToRows(entity.stages)}
          disabled={busy}
          allowAdd
          allowRemove
          addLabel="Add"
          onChange={(rows) =>
            onChangeEntityConfig({
              stages: rowsToLabeled(rows, entity.stages),
            })
          }
        />
        {renderTypesTable()}
        {renderPriorityTable()}
      </section>

      <section
        className="workspaces-settings-card"
        aria-label={t('workspaces.entity.item')}
      >
        <h3 className="workspaces-settings-sub">{t('workspaces.entity.item')}</h3>
        <p className="muted small">{t('workspaces.entity.itemHint')}</p>
        <EntityOptionTable
          title={t('workspaces.entity.statuses')}
          rows={labeledToRows(entity.statuses)}
          disabled={busy}
          onChange={(rows) =>
            onChangeEntityConfig({
              statuses: rowsToLabeled(rows, entity.statuses),
            })
          }
        />
        {renderTypesTable()}
        {renderPriorityTable()}
        <EntityOptionTable
          title={t('workspaces.entity.artifactCategories')}
          idPrefix="artifact_cat"
          rows={labeledToRows(entity.artifact_categories)}
          disabled={busy}
          allowAdd
          allowRemove
          onChange={(rows) =>
            onCategoriesChange(
              rowsToLabeled(rows, entity.artifact_categories),
            )
          }
        />
        <EntityOptionTable
          title={t('workspaces.entity.artifacts')}
          idPrefix="artifact"
          rows={labeledToRows(entity.artifacts)}
          categories={entity.artifact_categories}
          disabled={busy}
          allowAdd
          allowRemove
          onChange={(rows) =>
            onChangeEntityConfig({
              artifacts: rowsToLabeled(rows, entity.artifacts),
            })
          }
        />
      </section>

      <section
        className="workspaces-settings-card"
        aria-labelledby="vault-encrypt-title"
      >
        <VaultEncryptSection
          workspaceName={workspaceName}
          busy={busy}
          onEncryptionChange={onEncryptionChange}
        />
      </section>

      <section
        className="workspaces-settings-card"
        aria-label={t('nav.importExport')}
      >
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
