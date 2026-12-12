import { CHANGELOG, type ChangelogKind } from '../lib/changelogData'
import { formatDate } from '../lib/formatDate'
import { PaneBackNav } from './PaneBackNav'

type Props = {
  onBack: () => void
  backLabel?: string
}

function kindLabel(kind: ChangelogKind): string {
  switch (kind) {
    case 'feature':
      return 'New'
    case 'fix':
      return 'Fix'
    case 'improvement':
      return 'Improved'
  }
}

/**
 * Full product updates history (CHANGELOG). Reachable from Home —
 * not the transient What’s new overlay, and not Settings auto-updater.
 */
export function UpdatesView({ onBack, backLabel = 'Home' }: Props) {
  return (
    <div className="pane updates-pane">
      <header className="pane-header">
        <div>
          <PaneBackNav kind="Updates" backLabel={backLabel} onBack={onBack} />
          <h1>Updates</h1>
          <p className="muted small">
            Version history for Measure Twice — newest first.
          </p>
        </div>
      </header>

      <ol className="home-updates-list updates-page-list">
        {CHANGELOG.map((entry) => (
          <li key={entry.version} className="home-updates-entry">
            <header className="home-updates-head">
              <h2 className="updates-version-title">
                Version {entry.version}
              </h2>
              <time className="muted small" dateTime={entry.date}>
                {formatDate(entry.date)}
              </time>
            </header>
            <p className="home-updates-summary">{entry.summary}</p>
            <ul className="home-updates-items">
              {entry.items.map((item) => (
                <li key={`${entry.version}-${item.kind}-${item.text}`}>
                  <span className={`home-updates-kind kind-${item.kind}`}>
                    {kindLabel(item.kind)}
                  </span>
                  <span>{item.text}</span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </div>
  )
}
