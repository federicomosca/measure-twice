import { useEffect, useRef, useState } from 'react'
import type { WorkspaceSettings } from '../db/types'
import { useI18n } from '../hooks/useI18n'
import type { MessageKey } from '../lib/i18n'
import { IconImport } from './KindIcons'
import { SettingsChipGroup } from './SettingsChips'

export type NewWorkspaceNavChoices = Pick<
  WorkspaceSettings,
  | 'nav_pipeline'
  | 'nav_time'
  | 'nav_learn'
  | 'nav_accounts'
  | 'nav_calendar'
>

export const DEFAULT_NEW_WORKSPACE_NAV: NewWorkspaceNavChoices = {
  nav_pipeline: false,
  nav_time: false,
  nav_learn: false,
  nav_accounts: false,
  nav_calendar: false,
}

type Props = {
  busy?: boolean
  onCancel: () => void
  onCreate: (name: string, nav: NewWorkspaceNavChoices) => void
  onImport: (name: string, nav: NewWorkspaceNavChoices) => void
}

/** New workspace — name, feature/nav toggles (default off), create or import. */
export function CreateWorkspaceDialog({
  busy = false,
  onCancel,
  onCreate,
  onImport,
}: Props) {
  const { t } = useI18n()
  const [value, setValue] = useState('')
  const [nav, setNav] = useState<NewWorkspaceNavChoices>({
    ...DEFAULT_NEW_WORKSPACE_NAV,
  })
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [])

  const nameOk = Boolean(value.trim())
  const canSubmit = nameOk && !busy

  const rows: Array<{
    key: keyof NewWorkspaceNavChoices
    label: string
    hintKey: MessageKey
  }> = [
    {
      key: 'nav_pipeline',
      label: t('workspaces.nav.pipeline'),
      hintKey: 'workspaces.nav.pipelineHint',
    },
    {
      key: 'nav_time',
      label: t('workspaces.nav.time'),
      hintKey: 'workspaces.nav.timeHint',
    },
    {
      key: 'nav_learn',
      label: t('workspaces.nav.learn'),
      hintKey: 'workspaces.nav.learnHint',
    },
    {
      key: 'nav_accounts',
      label: t('workspaces.nav.accounts'),
      hintKey: 'workspaces.nav.accountsHint',
    },
    {
      key: 'nav_calendar',
      label: t('workspaces.nav.calendar'),
      hintKey: 'workspaces.nav.calendarHint',
    },
  ]

  return (
    <div className="modal-backdrop" role="presentation" onClick={onCancel}>
      <form
        className="modal create-workspace-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-workspace-title"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault()
          if (!canSubmit) return
          onCreate(value.trim(), nav)
        }}
      >
        <h2 id="create-workspace-title">{t('workspaces.createTitle')}</h2>
        <label>
          <span>{t('workspaces.createName')}</span>
          <input
            ref={inputRef}
            value={value}
            placeholder={t('workspaces.createPlaceholder')}
            disabled={busy}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onCancel()
            }}
          />
        </label>

        <fieldset className="create-workspace-nav" disabled={busy}>
          <legend>{t('workspaces.navAdditional')}</legend>
          <p className="muted small">{t('workspaces.createNavHint')}</p>
          {rows.map((row) => (
            <div key={row.key} className="workspaces-nav-toggle-row">
              <div className="workspaces-nav-toggle-copy">
                <span className="workspaces-nav-toggle-label">{row.label}</span>
                <span className="muted small workspaces-nav-toggle-hint">
                  {t(row.hintKey)}
                </span>
              </div>
              <SettingsChipGroup
                label={row.label}
                value={nav[row.key]}
                disabled={busy}
                onChange={(on) => setNav((prev) => ({ ...prev, [row.key]: on }))}
                options={
                  [
                    { value: true, label: t('common.on') },
                    { value: false, label: t('common.off') },
                  ] as const
                }
              />
            </div>
          ))}
        </fieldset>

        <div className="modal-actions create-workspace-actions">
          <button type="button" className="ghost" disabled={busy} onClick={onCancel}>
            {t('common.cancel')}
          </button>
          <button
            type="button"
            className="ghost"
            disabled={!canSubmit}
            title={t('workspaces.createImport')}
            onClick={() => {
              if (!canSubmit) return
              onImport(value.trim(), nav)
            }}
          >
            <IconImport className="kind-icon" />
            <span>{t('workspaces.createImport')}</span>
          </button>
          <button type="submit" disabled={!canSubmit}>
            {t('workspaces.createConfirm')}
          </button>
        </div>
      </form>
    </div>
  )
}
