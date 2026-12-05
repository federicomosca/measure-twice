/** In-app release notes. Keep in sync with root CHANGELOG.md when shipping. */

export type ChangelogKind = 'feature' | 'fix' | 'improvement'

export type ChangelogItem = {
  kind: ChangelogKind
  text: string
}

export type ChangelogEntry = {
  /** Semver without leading v */
  version: string
  /** ISO date (YYYY-MM-DD) when the release shipped */
  date: string
  /** Short English summary line */
  summary: string
  items: ChangelogItem[]
}

/**
 * Newest first. Entries for versions the user already saw are filtered out
 * at display time (see `notesSince`).
 */
export const CHANGELOG: ChangelogEntry[] = [
  {
    version: '0.1.8',
    date: '2026-12-04',
    summary: 'CRM Artifact on items; Temi with open work float to the top.',
    items: [
      {
        kind: 'feature',
        text: 'Item CRM Artifact radio (Plugin, Form, View, and related Dynamics kinds) on CRM projects.',
      },
      {
        kind: 'improvement',
        text: 'Sidebar Temi under a project list those with open todos first.',
      },
      {
        kind: 'improvement',
        text: 'Removed automatic lifecycle follow-up tasks when marking an item Done.',
      },
    ],
  },
  {
    version: '0.1.7',
    date: '2026-12-04',
    summary: 'In-app updater download fix for private GitHub Releases.',
    items: [
      {
        kind: 'fix',
        text: 'Updater sends Authorization only (no Accept override) so signed installers download correctly with a PAT.',
      },
    ],
  },
  {
    version: '0.1.6',
    date: '2026-12-04',
    summary: 'Discreet update badge in the sidebar.',
    items: [
      {
        kind: 'feature',
        text: 'When an update is available, a download badge appears next to Settings.',
      },
      {
        kind: 'improvement',
        text: 'Quiet re-check on window focus when “Check on startup” is enabled.',
      },
    ],
  },
  {
    version: '0.1.5',
    date: '2026-12-04',
    summary: 'Signed in-app updates from GitHub Releases.',
    items: [
      {
        kind: 'feature',
        text: 'Settings → Updates: check, download & install, optional startup check and GitHub token.',
      },
      {
        kind: 'improvement',
        text: 'Archive project tiles align with Accounts / project list layout.',
      },
    ],
  },
]
