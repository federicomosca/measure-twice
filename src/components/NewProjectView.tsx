import { useEffect, useRef, useState } from 'react'
import type { Account } from '../db/types'
import { useI18n } from '../hooks/useI18n'
import {
  projectTypeLabel,
  type ProjectTypeDef,
} from '../lib/projectTypes'
import { IconPlus, IconProject } from './KindIcons'
import { PaneBackNav } from './PaneBackNav'

type Props = {
  accounts: Account[]
  typeDefs: ProjectTypeDef[]
  /** Prefill when opened from an Account page. */
  initialAccountId?: string
  /** When false, hide Account picker (workspace accounts off). */
  accountsEnabled?: boolean
  onBack: () => void
  backLabel?: string
  onCreate: (input: {
    name: string
    accountId: string | null
    projectType: string
  }) => void
}

/**
 * Dedicated create-project page — name, optional Account, type, Create.
 * Account is optional (solo / no-accounts workspaces).
 */
export function NewProjectView({
  accounts,
  typeDefs,
  initialAccountId = '',
  accountsEnabled = true,
  onBack,
  backLabel = 'Home',
  onCreate,
}: Props) {
  const { t } = useI18n()
  const [name, setName] = useState('')
  const [accountId, setAccountId] = useState(
    accountsEnabled ? initialAccountId : '',
  )
  const [projectType, setProjectType] = useState(
    () => typeDefs[0]?.id ?? 'software_dev',
  )
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const canSubmit = Boolean(name.trim())

  const submit = () => {
    if (!canSubmit) return
    onCreate({
      name: name.trim(),
      accountId:
        accountsEnabled && accountId.trim() ? accountId.trim() : null,
      projectType,
    })
  }

  return (
    <div className="pane new-project-pane">
      <header className="pane-header">
        <div>
          <PaneBackNav
            kind={t('project.new')}
            kindIcon={<IconProject className="kind-icon" />}
            backLabel={backLabel}
            onBack={onBack}
          />
          <h1>{t('project.new')}</h1>
        </div>
      </header>

      <p className="muted small new-project-lead">
        {accountsEnabled ? t('project.newLead') : t('project.newLeadNoAccount')}
      </p>

      <form
        className="new-project-form"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        {accountsEnabled ? (
          <label className="summary-field">
            <span>{t('project.accountOptional')}</span>
            <select
              value={accountId}
              aria-label={t('project.accountOptional')}
              onChange={(e) => setAccountId(e.target.value)}
            >
              <option value="">{t('project.accountNone')}</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
        ) : null}

        <label className="summary-field">
          <span>{t('project.name')}</span>
          <input
            ref={inputRef}
            value={name}
            placeholder={t('project.namePlaceholder')}
            aria-label={t('project.name')}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onBack()
            }}
          />
        </label>

        <label className="summary-field">
          <span>{t('project.type')}</span>
          <select
            value={projectType}
            aria-label={t('project.type')}
            onChange={(e) => setProjectType(e.target.value)}
          >
            {typeDefs.map((def) => (
              <option key={def.id} value={def.id}>
                {projectTypeLabel(def, def.id)}
              </option>
            ))}
          </select>
        </label>

        <div className="new-project-actions">
          <button type="button" className="ghost" onClick={onBack}>
            {t('common.cancel')}
          </button>
          <button
            type="submit"
            className="add-action"
            disabled={!canSubmit}
          >
            <IconPlus className="kind-icon" />
            {t('project.create')}
          </button>
        </div>
      </form>
    </div>
  )
}
