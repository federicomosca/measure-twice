# Changelog

All notable changes to MTCO are documented here. The in-app **What’s new** screen reads the structured copy in `src/lib/changelogData.ts` — keep both in sync when cutting a release.

Format: newest first. Versions are semver without a leading `v`.

## Unreleased

- **New** First open of the day: office arrival prompt (default now−5 minutes); Calendar markers for arrival and expected leave (+9h). Markers only — no automatic time-track entries. Arrival show/edit from Calendar.

## 0.1.9 — 2026-12-05

Workspaces, Calendar, priority diamonds, What’s new, and optional vault encryption.

- **New** Post-update **What’s new** screen from the in-repo changelog.
- **New** Tema due dates and **Calendar** view (SVG Repo calendar icon).
- **New** Workspace rename/delete; sidebar **Workspace** as a 9th 3×3 grid button (Calendar in the grid).
- **New** Item priority levels **1|2|3** with diamond SVG icons (default 2); lists sort priority → stage → time → name.
- **New** Settings **Encrypt data** — local vault PBKDF2 + AES-GCM (password required for unlock/export/import).
- **Improved** Item CRM Artifact is a picklist (not radio) on CRM projects.
- **Fix** Time Month grid weekday header column alignment.
- **Improved** Top-left brand logo is decorative only (no longer navigates to Workspace).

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
