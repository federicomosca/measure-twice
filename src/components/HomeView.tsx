import { formatDate } from '../lib/formatDate'
import { CHANGELOG } from '../lib/changelogData'

type Props = {
  importHint?: boolean
  onDismissImportHint?: () => void
  onOpenUpdates?: () => void
}

const FEATURES: Array<{ title: string; body: string }> = [
  {
    title: 'Accounts → Projects → Temi → Items',
    body: 'Organize client work in a tree. Temi group related items; items carry status and priority.',
  },
  {
    title: 'Pickup',
    body: 'Open to-do items across projects, grouped by Tema — Hot projects first when flagged.',
  },
  {
    title: 'Pipeline',
    body: 'Board of Temi in Think, DEV, and UAT — drag between columns to change stage.',
  },
  {
    title: 'SAL',
    body: 'Daily status for projects: Hot, online/offline, CRM phase, and notes for the day.',
  },
  {
    title: 'Time',
    body: 'Track time on items and Temi; filter by account, project, and period in grid or list.',
  },
  {
    title: 'Notes, Learn & Calendar',
    body: 'Daily and free notes (knowledge / question flags), Learn copies from knowledge notes or items, and Tema due dates.',
  },
  {
    title: 'Workspaces & vault',
    body: 'Local-only data. Manage vaults on the Workspaces page (sidebar grid); export/import a .b64 dump for USB moves. Optional encryption on Workspaces.',
  },
]

/** Aligned with prefs + PR #41 (nav/editor); Alt+P = Pickup. */
const SHORTCUTS: Array<{
  /** Modifier + first key (e.g. Alt, P). */
  keys: string[]
  /** Optional alternate final key shown as Alt+A/B (←/→, ↑/↓). */
  orKey?: string
  label: string
}> = [
  { keys: ['Alt', 'K'], label: 'New tema' },
  { keys: ['Alt', 'I'], label: 'New item' },
  { keys: ['Alt', 'P'], label: 'Pickup' },
  { keys: ['Alt', 'A'], label: 'New account' },
  { keys: ['Alt', 'S'], label: 'Today’s SAL' },
  { keys: ['Alt', 'L'], label: 'Learn' },
  { keys: ['Alt', 'N'], label: 'Notes' },
  { keys: ['Alt', 'C'], label: 'Calendar' },
  { keys: ['Alt', 'T'], label: 'Time' },
  { keys: ['Alt', 'E'], label: 'Quick switcher' },
  { keys: ['Alt', '←'], orKey: '→', label: 'Back / forward' },
  { keys: ['Alt', 'B'], label: 'Checkbox' },
  { keys: ['Alt', 'U'], label: 'Bullet list' },
  { keys: ['Alt', 'O'], label: 'Numbered list' },
  { keys: ['Alt', '↑'], orKey: '↓', label: 'Move line' },
  { keys: ['Alt', '1'], label: 'Heading H1' },
  { keys: ['Alt', '2'], label: 'Heading H2' },
  { keys: ['Alt', '3'], label: 'Heading H3' },
]

/**
 * Home — logo destination: feature overview, link to Updates, shortcuts.
 * Primary tools live in the sidebar 3×3 grid (not duplicated here).
 * Full updates history lives on the dedicated Updates page.
 */
export function HomeView({
  importHint = false,
  onDismissImportHint,
  onOpenUpdates,
}: Props) {
  const latest = CHANGELOG[0]

  return (
    <div className="pane home-pane">
      <h1>Home</h1>
      <p className="home-lead muted">
        Local work hub for accounts, projects, Temi, and items — with Pickup,
        Pipeline, SAL, time tracking, notes, and Learn.
      </p>

      {importHint ? (
        <div className="desktop-import-hint" role="status">
          <p>
            Desktop starts with a <strong>demo vault</strong>. Browser (Vite)
            data lives in a separate store and is not copied automatically.
          </p>
          <p className="muted small">
            To restore your trial data: open Vite in the same browser → Export
            (downloads <code>.b64</code>) → here use <strong>Import</strong>. Or
            paste the dump as{' '}
            <code>
              %APPDATA%\com.federicomosca.mtco\workspaces\default\mtco.sqlite.v5.b64
            </code>{' '}
            (legacy root dump still loads once) and restart.
          </p>
          {onDismissImportHint ? (
            <button
              type="button"
              className="ghost"
              onClick={onDismissImportHint}
            >
              Dismiss
            </button>
          ) : null}
        </div>
      ) : null}

      <section className="home-features" aria-labelledby="home-features-title">
        <h2 id="home-features-title">Features</h2>
        <ul className="home-features-list">
          {FEATURES.map((f) => (
            <li key={f.title}>
              <strong>{f.title}</strong>
              <span>{f.body}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="home-updates" aria-labelledby="home-updates-title">
        <h2 id="home-updates-title">Updates</h2>
        {latest ? (
          <p className="home-updates-teaser muted small">
            Latest: v{latest.version}
            {latest.date ? ` · ${formatDate(latest.date)}` : ''}
            {latest.summary ? ` — ${latest.summary}` : ''}
          </p>
        ) : null}
        {onOpenUpdates ? (
          <button
            type="button"
            className="home-updates-open"
            onClick={onOpenUpdates}
          >
            Open updates history
          </button>
        ) : null}
      </section>

      <div className="shortcuts-card">
        <h2>Shortcuts</h2>
        <ul>
          {SHORTCUTS.map((s) => (
            <li key={s.keys.join('+') + (s.orKey ?? '') + s.label}>
              {s.keys.map((k, i) => (
                <span key={`${k}-${i}`}>
                  {i > 0 ? '+' : null}
                  <kbd>{k}</kbd>
                </span>
              ))}
              {s.orKey ? (
                <>
                  /<kbd>{s.orKey}</kbd>
                </>
              ) : null}{' '}
              {s.label}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
