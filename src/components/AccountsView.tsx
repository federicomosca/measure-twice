import type { TreeAccount } from '../db/types'
import { ACCOUNT_COLORS } from '../db/types'
import { formatTrackedDuration, sumTrackedMsForAccount } from '../db/timeAndActivity'
import { IconAccount } from './KindIcons'
import { PaneBackNav } from './PaneBackNav'

type ListProps = {
  tree: TreeAccount[]
  onBack: () => void
  backLabel?: string
  onOpen: (accountId: string) => void
  onCreate: () => void
  onColorChange: (accountId: string, color: string) => void
}

export function AccountsListView({
  tree,
  onBack,
  backLabel = 'Workspace',
  onOpen,
  onCreate,
  onColorChange,
}: ListProps) {
  return (
    <div className="pane">
      <header className="pane-header">
        <div>
          <PaneBackNav
            kind="Accounts"
            kindIcon={<IconAccount className="kind-icon" />}
            backLabel={backLabel}
            onBack={onBack}
          />
          <h1>Accounts</h1>
          <p className="muted small">Clients — open one to manage its projects</p>
        </div>
        <div className="pane-actions">
          <button type="button" onClick={onCreate}>
            + Account
          </button>
        </div>
      </header>

      {tree.length === 0 ? (
        <p className="empty-hint">No accounts yet. Create one to get started.</p>
      ) : (
        <ul className="moc-items flat project-list account-list">
          {tree.map((account) => (
            <li key={account.id} className="account-list-card">
              <button
                type="button"
                className="project-list-btn"
                onClick={() => onOpen(account.id)}
              >
                <span
                  className="tree-account-dot"
                  style={{ background: account.color }}
                  aria-hidden
                />
                <IconAccount className="kind-icon" />
                <span className="account-list-text">
                  <strong>{account.name}</strong>
                  <span className="muted small">
                    {account.projects.length}{' '}
                    {account.projects.length === 1 ? 'project' : 'projects'}
                  </span>
                </span>
                <span className="muted small">
                  {formatTrackedDuration(sumTrackedMsForAccount(account.id))}
                </span>
              </button>
              <div
                className="account-color-swatches"
                role="listbox"
                aria-label={`${account.name} color`}
              >
                {ACCOUNT_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`account-color-swatch ${
                      account.color === c ? 'on' : ''
                    }`}
                    style={{ background: c }}
                    aria-label={c}
                    aria-selected={account.color === c}
                    title="Account color"
                    onClick={(e) => {
                      e.stopPropagation()
                      onColorChange(account.id, c)
                    }}
                  />
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
