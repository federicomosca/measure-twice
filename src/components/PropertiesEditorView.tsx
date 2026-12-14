import { useMemo } from 'react'
import type { WorkspaceSettings } from '../db/types'
import {
  optionLabel,
  type LabeledOption,
  type PriorityOption,
} from '../lib/projectConfig'
import { parseWorkspaceEntityConfig } from '../lib/workspaceEntityConfig'
import { useI18n } from '../hooks/useI18n'
import { IconPlus, IconPropertiesEditor } from './KindIcons'
import { PaneBackNav } from './PaneBackNav'
import { SettingsSectionCard, useSectionDraft } from './settingsSection'

type EntityRow = {
  logicalName: string
  label: string
  group?: string
}

function newOptionId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}`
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

function rowsToLabeled(
  rows: EntityRow[],
  previous: LabeledOption[],
): LabeledOption[] {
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

type PropsDraft = {
  stages: LabeledOption[]
  item_types: LabeledOption[]
  statuses: LabeledOption[]
  priorities: PriorityOption[]
  artifact_categories: LabeledOption[]
  artifacts: LabeledOption[]
}

type Props = {
  settings: WorkspaceSettings
  busy?: boolean
  onChangeEntityConfig: (patch: PropsDraft) => void
  onBack: () => void
  backLabel?: string
}

/**
 * Dedicated page for vault entity labels (stages, types, statuses,
 * priorities, artifacts). Opened from Vault settings.
 */
export function PropertiesEditorView({
  settings,
  busy = false,
  onChangeEntityConfig,
  onBack,
  backLabel = 'Vault settings',
}: Props) {
  const { t } = useI18n()
  const entity = useMemo(
    () => parseWorkspaceEntityConfig(settings.entity_config_json),
    [settings.entity_config_json],
  )

  const saved: PropsDraft = {
    stages: entity.stages,
    item_types: entity.item_types,
    statuses: entity.statuses,
    priorities: entity.priorities,
    artifact_categories: entity.artifact_categories,
    artifacts: entity.artifacts,
  }
  const props = useSectionDraft(saved)

  const onCategoriesChange = (next: LabeledOption[]) => {
    const ids = new Set(next.map((c) => c.id))
    const fallback = next[0]?.id
    const artifacts = props.draft.artifacts.map((a) => {
      if (a.group && ids.has(a.group)) return a
      return { ...a, group: fallback }
    })
    props.setDraft({
      ...props.draft,
      artifact_categories: next,
      artifacts,
    })
  }

  return (
    <div className="pane workspaces-pane workspace-settings-pane">
      <header className="pane-header">
        <div>
          <PaneBackNav
            kind={t('workspaces.entity.propertiesEditor')}
            kindIcon={<IconPropertiesEditor className="kind-icon" />}
            backLabel={backLabel}
            onBack={onBack}
          />
          <h1>{t('workspaces.entity.propertiesEditor')}</h1>
        </div>
      </header>

      <p className="muted small workspaces-lead">
        {t('workspaces.entity.propertiesEditorHint')}
      </p>

      <SettingsSectionCard
        title={t('workspaces.entity.propertiesEditor')}
        dirty={props.dirty}
        busy={busy}
        hideHeading
        onSave={() => props.save((d) => onChangeEntityConfig(d))}
        onCancel={props.cancel}
      >
        <EntityOptionTable
          title={t('workspaces.entity.stages')}
          idPrefix="stage"
          rows={labeledToRows(props.draft.stages)}
          disabled={busy}
          allowAdd
          allowRemove
          addLabel="Add"
          onChange={(rows) =>
            props.setDraft({
              ...props.draft,
              stages: rowsToLabeled(rows, props.draft.stages),
            })
          }
        />
        <EntityOptionTable
          title={t('workspaces.entity.types')}
          rows={labeledToRows(props.draft.item_types)}
          disabled={busy}
          onChange={(rows) =>
            props.setDraft({
              ...props.draft,
              item_types: rowsToLabeled(rows, props.draft.item_types),
            })
          }
        />
        <EntityOptionTable
          title={t('workspaces.entity.statuses')}
          rows={labeledToRows(props.draft.statuses)}
          disabled={busy}
          onChange={(rows) =>
            props.setDraft({
              ...props.draft,
              statuses: rowsToLabeled(rows, props.draft.statuses),
            })
          }
        />
        <EntityOptionTable
          title={t('workspaces.entity.priority')}
          rows={prioritiesToRows(props.draft.priorities)}
          disabled={busy}
          onChange={(rows) =>
            props.setDraft({
              ...props.draft,
              priorities: rowsToPriorities(rows, props.draft.priorities),
            })
          }
        />
        <EntityOptionTable
          title={t('workspaces.entity.artifactCategories')}
          idPrefix="artifact_cat"
          rows={labeledToRows(props.draft.artifact_categories)}
          disabled={busy}
          allowAdd
          allowRemove
          onChange={(rows) =>
            onCategoriesChange(
              rowsToLabeled(rows, props.draft.artifact_categories),
            )
          }
        />
        <EntityOptionTable
          title={t('workspaces.entity.artifacts')}
          idPrefix="artifact"
          rows={labeledToRows(props.draft.artifacts)}
          categories={props.draft.artifact_categories}
          disabled={busy}
          allowAdd
          allowRemove
          onChange={(rows) =>
            props.setDraft({
              ...props.draft,
              artifacts: rowsToLabeled(rows, props.draft.artifacts),
            })
          }
        />
      </SettingsSectionCard>
    </div>
  )
}
