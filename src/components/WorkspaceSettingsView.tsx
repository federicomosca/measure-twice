import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react'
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

function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function sameJson(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}

function useSectionDraft<T>(saved: T): {
  draft: T
  setDraft: Dispatch<SetStateAction<T>>
  dirty: boolean
  save: (persist: (draft: T) => void) => void
  cancel: () => void
} {
  const savedJson = JSON.stringify(saved)
  const [draft, setDraft] = useState(() => cloneJson(saved))
  const dirty = !sameJson(draft, saved)
  const justSaved = useRef(false)

  useEffect(() => {
    if (justSaved.current) {
      setDraft(cloneJson(saved))
      justSaved.current = false
      return
    }
    if (!dirty) setDraft(cloneJson(saved))
    // Intentionally ignore `dirty` as a dep — only follow external `saved`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedJson])

  return {
    draft,
    setDraft,
    dirty,
    save: (persist) => {
      persist(draft)
      justSaved.current = true
    },
    cancel: () => setDraft(cloneJson(saved)),
  }
}

function SettingsSectionCard({
  title,
  hint,
  dirty,
  busy,
  onSave,
  onCancel,
  showActions = true,
  hideHeading = false,
  children,
}: {
  title: string
  hint?: string
  dirty?: boolean
  busy?: boolean
  onSave?: () => void
  onCancel?: () => void
  showActions?: boolean
  hideHeading?: boolean
  children: ReactNode
}) {
  const { t } = useI18n()
  return (
    <section className="workspaces-settings-card" aria-label={title}>
      {hideHeading ? null : (
        <h3 className="workspaces-settings-sub">{title}</h3>
      )}
      {hint ? <p className="muted small">{hint}</p> : null}
      {children}
      {showActions ? (
        <div className="settings-section-actions">
          <button
            type="button"
            className="ghost"
            disabled={!dirty || busy}
            onClick={onCancel}
          >
            {t('common.cancel')}
          </button>
          <button
            type="button"
            disabled={!dirty || busy}
            onClick={onSave}
          >
            {t('common.save')}
          </button>
        </div>
      ) : null}
    </section>
  )
}

type NavDraft = {
  show_time_tracking: boolean
  nav_time: boolean
  nav_pipeline: boolean
  nav_learn: boolean
  accounts_enabled: boolean
  nav_accounts: boolean
  nav_calendar: boolean
}

type ProjectDraft = {
  project_urls: boolean
  project_local_paths: boolean
  project_documents: boolean
}

type TemaDraft = {
  tema_due_dates: boolean
  tema_priority: boolean
  stages: LabeledOption[]
  item_types: LabeledOption[]
  priorities: PriorityOption[]
}

type ItemDraft = {
  statuses: LabeledOption[]
  item_types: LabeledOption[]
  priorities: PriorityOption[]
  artifact_categories: LabeledOption[]
  artifacts: LabeledOption[]
}

type FeatureRow =
  | {
      kind: 'paired'
      key: 'show_time_tracking' | 'accounts_enabled'
      pairedNav: 'nav_time' | 'nav_accounts'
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

  const savedNav: NavDraft = {
    show_time_tracking: settings.show_time_tracking,
    nav_time: settings.nav_time,
    nav_pipeline: settings.nav_pipeline,
    nav_learn: settings.nav_learn,
    accounts_enabled: settings.accounts_enabled,
    nav_accounts: settings.nav_accounts,
    nav_calendar: settings.nav_calendar,
  }
  const savedProject: ProjectDraft = {
    project_urls: entity.project_urls,
    project_local_paths: entity.project_local_paths,
    project_documents: entity.project_documents,
  }
  const savedTema: TemaDraft = {
    tema_due_dates: entity.tema_due_dates,
    tema_priority: entity.tema_priority,
    stages: entity.stages,
    item_types: entity.item_types,
    priorities: entity.priorities,
  }
  const savedItem: ItemDraft = {
    statuses: entity.statuses,
    item_types: entity.item_types,
    priorities: entity.priorities,
    artifact_categories: entity.artifact_categories,
    artifacts: entity.artifacts,
  }

  const nav = useSectionDraft(savedNav)
  const project = useSectionDraft(savedProject)
  const tema = useSectionDraft(savedTema)
  const item = useSectionDraft(savedItem)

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

  const onItemCategoriesChange = (next: LabeledOption[]) => {
    const ids = new Set(next.map((c) => c.id))
    const fallback = next[0]?.id
    const artifacts = item.draft.artifacts.map((a) => {
      if (a.group && ids.has(a.group)) return a
      return { ...a, group: fallback }
    })
    item.setDraft({
      ...item.draft,
      artifact_categories: next,
      artifacts,
    })
  }

  const renderTypesTable = (
    types: LabeledOption[],
    onTypes: (next: LabeledOption[]) => void,
  ) => (
    <EntityOptionTable
      title={t('workspaces.entity.types')}
      rows={labeledToRows(types)}
      disabled={busy}
      onChange={(rows) => onTypes(rowsToLabeled(rows, types))}
    />
  )

  const renderPriorityTable = (
    priorities: PriorityOption[],
    onPriorities: (next: PriorityOption[]) => void,
  ) => (
    <EntityOptionTable
      title={t('workspaces.entity.priority')}
      rows={prioritiesToRows(priorities)}
      disabled={busy}
      onChange={(rows) => onPriorities(rowsToPriorities(rows, priorities))}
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
        <SettingsSectionCard
          title={t('workspaces.manageVaults')}
          hint={t('workspaces.manageVaultsHint')}
          showActions={false}
        >
          <button
            type="button"
            className="ghost"
            disabled={busy}
            onClick={onOpenWorkspaces}
          >
            {t('workspaces.manageVaults')}
          </button>
        </SettingsSectionCard>
      ) : null}

      <SettingsSectionCard
        title={t('workspaces.navAdditional')}
        hint={t('workspaces.navAdditionalHint')}
        dirty={nav.dirty}
        busy={busy}
        onSave={() => nav.save((d) => onChange(d))}
        onCancel={nav.cancel}
      >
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
              value={Boolean(nav.draft[row.key])}
              disabled={busy}
              onChange={(on) => {
                if (row.kind === 'paired') {
                  nav.setDraft({
                    ...nav.draft,
                    [row.key]: on,
                    [row.pairedNav]: on,
                  })
                  return
                }
                nav.setDraft({ ...nav.draft, [row.key]: on })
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
      </SettingsSectionCard>

      <SettingsSectionCard
        title={t('workspaces.entity.project')}
        hint={t('workspaces.entity.projectHint')}
        dirty={project.dirty}
        busy={busy}
        onSave={() => project.save((d) => onChangeEntityConfig(d))}
        onCancel={project.cancel}
      >
        {projectToggles.map((row) => (
          <div key={row.key} className="workspaces-nav-toggle-row">
            <div className="workspaces-nav-toggle-copy">
              <span className="workspaces-nav-toggle-label">{row.label}</span>
            </div>
            <SettingsChipGroup
              label={row.label}
              value={Boolean(project.draft[row.key])}
              disabled={busy}
              onChange={(on) =>
                project.setDraft({ ...project.draft, [row.key]: on })
              }
              options={
                [
                  { value: true, label: t('common.on') },
                  { value: false, label: t('common.off') },
                ] as const
              }
            />
          </div>
        ))}
      </SettingsSectionCard>

      <SettingsSectionCard
        title={t('workspaces.entity.tema')}
        hint={t('workspaces.entity.temaHint')}
        dirty={tema.dirty}
        busy={busy}
        onSave={() => tema.save((d) => onChangeEntityConfig(d))}
        onCancel={tema.cancel}
      >
        <div className="workspaces-nav-toggle-row">
          <div className="workspaces-nav-toggle-copy">
            <span className="workspaces-nav-toggle-label">
              {t('workspaces.entity.dueDates')}
            </span>
          </div>
          <SettingsChipGroup
            label={t('workspaces.entity.dueDates')}
            value={tema.draft.tema_due_dates}
            disabled={busy}
            onChange={(on) =>
              tema.setDraft({ ...tema.draft, tema_due_dates: on })
            }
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
            value={tema.draft.tema_priority}
            disabled={busy}
            onChange={(on) =>
              tema.setDraft({ ...tema.draft, tema_priority: on })
            }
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
          rows={labeledToRows(tema.draft.stages)}
          disabled={busy}
          allowAdd
          allowRemove
          addLabel="Add"
          onChange={(rows) =>
            tema.setDraft({
              ...tema.draft,
              stages: rowsToLabeled(rows, tema.draft.stages),
            })
          }
        />
        {renderTypesTable(tema.draft.item_types, (item_types) =>
          tema.setDraft({ ...tema.draft, item_types }),
        )}
        {renderPriorityTable(tema.draft.priorities, (priorities) =>
          tema.setDraft({ ...tema.draft, priorities }),
        )}
      </SettingsSectionCard>

      <SettingsSectionCard
        title={t('workspaces.entity.item')}
        hint={t('workspaces.entity.itemHint')}
        dirty={item.dirty}
        busy={busy}
        onSave={() => item.save((d) => onChangeEntityConfig(d))}
        onCancel={item.cancel}
      >
        <EntityOptionTable
          title={t('workspaces.entity.statuses')}
          rows={labeledToRows(item.draft.statuses)}
          disabled={busy}
          onChange={(rows) =>
            item.setDraft({
              ...item.draft,
              statuses: rowsToLabeled(rows, item.draft.statuses),
            })
          }
        />
        {renderTypesTable(item.draft.item_types, (item_types) =>
          item.setDraft({ ...item.draft, item_types }),
        )}
        {renderPriorityTable(item.draft.priorities, (priorities) =>
          item.setDraft({ ...item.draft, priorities }),
        )}
        <EntityOptionTable
          title={t('workspaces.entity.artifactCategories')}
          idPrefix="artifact_cat"
          rows={labeledToRows(item.draft.artifact_categories)}
          disabled={busy}
          allowAdd
          allowRemove
          onChange={(rows) =>
            onItemCategoriesChange(
              rowsToLabeled(rows, item.draft.artifact_categories),
            )
          }
        />
        <EntityOptionTable
          title={t('workspaces.entity.artifacts')}
          idPrefix="artifact"
          rows={labeledToRows(item.draft.artifacts)}
          categories={item.draft.artifact_categories}
          disabled={busy}
          allowAdd
          allowRemove
          onChange={(rows) =>
            item.setDraft({
              ...item.draft,
              artifacts: rowsToLabeled(rows, item.draft.artifacts),
            })
          }
        />
      </SettingsSectionCard>

      <SettingsSectionCard
        title={t('settings.encrypt')}
        showActions={false}
        hideHeading
      >
        <VaultEncryptSection
          workspaceName={workspaceName}
          busy={busy}
          onEncryptionChange={onEncryptionChange}
        />
      </SettingsSectionCard>

      <SettingsSectionCard
        title={t('nav.importExport')}
        hint={t('workspaces.importExportHint')}
        showActions={false}
      >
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
      </SettingsSectionCard>
    </div>
  )
}
