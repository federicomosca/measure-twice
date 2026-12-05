# Changelog

All notable changes to MTCO are documented here. The in-app **What’s new** screen reads the structured copy in `src/lib/changelogData.ts` — keep both in sync when cutting a release.

Format: newest first. Versions are semver without a leading `v`.

## 0.1.8 — 2026-12-04

CRM Artifact on items; Temi with open work float to the top.

- **New** Item CRM Artifact radio (Plugin, Form, View, and related Dynamics kinds) on CRM projects.
- **Improved** Sidebar Temi under a project list those with open todos first.
- **Improved** Removed automatic lifecycle follow-up tasks when marking an item Done.

## 0.1.7 — 2026-12-04

In-app updater download fix for private GitHub Releases.

- **Fix** Updater sends Authorization only (no Accept override) so signed installers download correctly with a PAT.

## 0.1.6 — 2026-12-04

Discreet update badge in the sidebar.

- **New** When an update is available, a download badge appears next to Settings.
- **Improved** Quiet re-check on window focus when “Check on startup” is enabled.

## 0.1.5 — 2026-12-04

Signed in-app updates from GitHub Releases.

- **New** Settings → Updates: check, download & install, optional startup check and GitHub token.
- **Improved** Archive project tiles align with Accounts / project list layout.
