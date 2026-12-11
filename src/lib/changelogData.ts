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
    version: '0.1.10',
    date: '2026-12-11',
    summary:
      'Office arrival prompt and Calendar in/out markers (no auto time track).',
    items: [
      {
        kind: 'feature',
        text: 'First open of the day prompts for office arrival (default now−5 min); Calendar shows arrival and expected leave (+9h) markers only — no time-track entries. Edit from Calendar.',
      },
    ],
  },
  {
    version: '0.1.9',
    date: '2026-12-05',
    summary:
      'Workspaces, Calendar, priority diamonds, What’s new, and optional vault encryption.',
    items: [
      {
        kind: 'feature',
        text: 'Post-update What’s new screen from the in-repo changelog.',
      },
      {
        kind: 'feature',
        text: 'Tema due dates and Calendar view (SVG Repo calendar icon).',
      },
      {
        kind: 'feature',
        text: 'Workspace rename/delete; sidebar Workspace as a 9th 3×3 grid button (Calendar in the grid).',
      },
      {
        kind: 'feature',
        text: 'Item priority levels 1|2|3 with diamond SVG icons (default 2); lists sort priority → stage → time → name.',
      },
      {
        kind: 'feature',
        text: 'Settings Encrypt data — local vault PBKDF2 + AES-GCM (password for unlock/export/import).',
      },
      {
        kind: 'improvement',
        text: 'Item CRM Artifact is a picklist (not radio) on CRM projects.',
      },
      {
        kind: 'fix',
        text: 'Time Month grid weekday header column alignment.',
      },
      {
        kind: 'improvement',
        text: 'Top-left brand logo is decorative only (no longer navigates to Workspace).',
      },
    ],
  },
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
