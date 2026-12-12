import type { AppLanguage } from '../languagePref'
import type { DefaultPageKind } from '../defaultPagePref'

export type MessageKey = keyof typeof EN

const EN = {
  // Nav / chrome
  'nav.home': 'Home',
  'nav.updates': 'Updates',
  'nav.pickup': 'Pickup',
  'nav.pipeline': 'Pipeline',
  'nav.calendar': 'Calendar',
  'nav.time': 'Time',
  'nav.settings': 'Settings',
  'nav.workspaces': 'Workspaces',
  'nav.notes': 'Notes',
  'nav.note': 'Note',
  'nav.learn': 'Learn',
  'nav.sal': 'SAL',
  'nav.accounts': 'Accounts',
  'nav.account': 'Account',
  'nav.projects': 'Projects',
  'nav.archive': 'Archive',
  'nav.project': 'Project',
  'nav.tema': 'Tema',
  'nav.item': 'Item',
  'nav.workspace': 'Workspace',
  'nav.importExport': 'Import / Export',
  'nav.brandHome': 'Measure Twice — cut once',

  // Common
  'common.on': 'On',
  'common.off': 'Off',
  'common.back': 'Back',
  'common.cancel': 'Cancel',
  'common.delete': 'Delete',
  'common.clear': 'Clear',
  'common.open': 'Open',
  'common.light': 'Light',
  'common.dark': 'Dark',
  'common.tracked': 'tracked',
  'common.created': 'created',
  'common.updated': 'updated',

  // New project page
  'project.new': 'New project',
  'project.newLead':
    'Create a project. Account is optional — leave empty for solo work.',
  'project.newLeadNoAccount': 'Create a project for this workspace.',
  'project.accountOptional': 'Account (optional)',
  'project.accountNone': '— None —',
  'project.name': 'Project name',
  'project.namePlaceholder': 'e.g. Customer portal',
  'project.type': 'Type',
  'project.create': 'Create project',
  'project.add': 'Project',
  'project.sidebarLabel': 'Projects',
  'projects.empty': 'No projects yet. Create one with + Project.',
  'projects.noAccount': 'No account',
  'project.emptyHint': 'No projects yet. Use + Project to create one.',
  'project.emptyHintNoAccount': 'No projects yet. Use + Project to create one.',

  // Settings
  'settings.title': 'Settings',
  'settings.backWorkspace': '← Workspace',
  'settings.about': 'About',
  'settings.aboutBody':
    'Local-first work app — measure twice, cut once.',
  'settings.appearance': 'Appearance',
  'settings.appearanceHint': 'Light or dark theme for this browser.',
  'settings.language': 'Language',
  'settings.languageHint': 'App UI is English only.',
  'settings.language.en': 'English',
  'settings.language.it': 'Italian',
  'settings.defaultPage': 'Default page',
  'settings.defaultPageHint':
    'Which page opens when the app starts (after What’s new, if any).',
  'settings.workspaceMode': 'Workspace mode',
  'settings.workspaceModeHint':
    'Single (mono) keeps one vault in the UI. Multi lets you create and switch vaults.',
  'settings.workspaceMode.single': 'Single',
  'settings.workspaceMode.multi': 'Multi',
  'settings.officeArrival': 'Office arrival prompt',
  'settings.officeArrivalHint':
    'Off by default. When on, first open of a weekday asks for office arrival time (Calendar markers only).',
  'settings.timeTracking': 'Time tracking UI',
  'settings.timeTrackingHint':
    'Moved to Workspaces — each vault controls Time tracking and additional nav.',
  'settings.openOnCreate': 'Open on create',
  'settings.openOnCreateHint':
    'When you create an account, project, Tema, item, or note, open its page right away — or stay on the view you were on.',
  'settings.openOnCreate.onTitle': 'Navigate to the new record',
  'settings.openOnCreate.offTitle': 'Stay on the current view',
  'settings.spellcheck': 'Spellcheck',
  'settings.spellcheckHint':
    'Browser spellcheck in note editors. Default is off.',
  'settings.spellcheck.offTitle': 'Spellcheck off',
  'settings.spellcheck.onTitle': 'Use the browser dictionary',
  'settings.closeWindow': 'Close window',
  'settings.closeWindowHint':
    'When you close the main window: keep Measure Twice in the system tray, or quit completely. First close asks if you have not chosen yet.',
  'settings.close.background': 'Background',
  'settings.close.backgroundTitle':
    'Hide to the system tray (open again from the tray)',
  'settings.close.quit': 'Quit',
  'settings.close.quitTitle': 'Exit the app when the window closes',
  'settings.updates': 'Updates',
  'settings.data': 'Data',
  'settings.encrypt': 'Encrypt data',
  'settings.exportAll': 'Export all workspaces…',
  'settings.exportAllBusy': 'Exporting…',
  'settings.exportAllHint':
    'Download a .b64 (or encrypted) dump for every vault — USB / backup. Per-workspace import/export lives in Workspace settings.',
  'settings.exportAllDone': 'Exported {n} workspace dump(s).',
  'settings.exportAllEmpty': 'No workspace dumps found to export.',

  // Office arrival
  'officeArrival.title': 'Office arrival',
  'officeArrival.lead':
    'First open today — set when you arrived. Expected leave is arrival + 9 hours (Calendar marker only; no time track).',
  'officeArrival.saved': 'Office arrival saved · leave marker +9h on Calendar',
  'officeArrival.arrival': 'Arrival',
  'officeArrival.notNow': 'Not now',
  'officeArrival.save': 'Save',

  // Home
  'home.title': 'Home',
  'home.lead':
    'Local work hub for accounts, projects, Temi, and items — with Pickup, Pipeline, SAL, time tracking, notes, and Learn.',
  'home.features': 'Features',
  'home.updates': 'Updates',
  'home.openUpdates': 'Open updates history',
  'home.shortcuts': 'Shortcuts',
  'home.feature.tree.title': 'Accounts → Projects → Temi → Items',
  'home.feature.tree.body':
    'Organize client work in a tree. Temi group related items; items carry status and priority.',
  'home.feature.pickup.title': 'Pickup',
  'home.feature.pickup.body':
    'Open to-do items across projects, grouped by Tema — Hot projects first when flagged.',
  'home.feature.pipeline.title': 'Pipeline',
  'home.feature.pipeline.body':
    'Board of Temi in Think, DEV, and UAT — change stage on the Tema page.',
  'home.feature.sal.title': 'SAL',
  'home.feature.sal.body':
    'Daily status for projects: Hot, online/offline, phase (when the project type enables it), and notes for the day.',
  'home.feature.time.title': 'Time',
  'home.feature.time.body':
    'Track time on items and Temi; filter by account, project, and period in grid or list.',
  'home.feature.notes.title': 'Notes, Learn & Calendar',
  'home.feature.notes.body':
    'Daily and free notes (knowledge / question flags), Learn copies from knowledge notes or items, and Tema due dates.',
  'home.feature.workspaces.title': 'Workspaces & vault',
  'home.feature.workspaces.body':
    'Local-only data. Manage vaults from Workspace settings (albums icon next to app Settings); export/import a .b64 dump there. Optional encryption per vault. App Settings can export all workspaces.',

  // Time tracker
  'timeTracker.title': 'Time tracker',
  'timeTracker.tracked': 'Tracked time',

  // Workspaces
  'workspaces.new': 'Workspace',
  'workspaces.vaults': 'Vaults',
  'workspaces.active': 'Active',
  'workspaces.singleHint':
    'Single-workspace mode — this vault only. Switch to Multi in Settings to create or switch vaults.',
  'workspaces.settings': 'Workspace settings',
  'workspaces.settingsHint':
    'Settings for this vault: time tracking, accounts, and additional nav. Templates have their own page.',
  'workspaces.defaultTemplate': 'Default project template',
  'workspaces.defaultTemplateHint':
    'Applied when you create a new project (unless you choose another type later).',
  'workspaces.defaultTemplate.none': '— Type default (software development) —',
  'workspaces.defaultTemplate.new': 'New template',
  'workspaces.timeTracking': 'Time tracking',
  'workspaces.timeTrackingHint':
    'On = Time page, timer chrome, and tracked-time badges. Off disables the feature and its nav (not nav-only). Entries stay in the vault.',
  'workspaces.accounts': 'Accounts',
  'workspaces.accountsHint':
    'On = Account nav and account fields. Off = solo projects (no Account required); disables the feature and its nav together.',
  'workspaces.navAdditional': 'Additional features',
  'workspaces.navAdditionalHint':
    'Core nav is always on: Home, Projects, SAL, Notes, Pickup. Time and Account toggles disable the whole feature (not nav-only). Pipeline, Learn, and Calendar are nav-only.',
  'workspaces.nav.pipeline': 'Pipeline',
  'workspaces.nav.pipelineHint': 'Tema board in Think / DEV / UAT.',
  'workspaces.nav.time': 'Time',
  'workspaces.nav.timeHint':
    'Time tracking page and timer chrome (feature + nav together).',
  'workspaces.nav.learn': 'Learn',
  'workspaces.nav.learnHint': 'Lessons copied from notes and items.',
  'workspaces.nav.accounts': 'Account',
  'workspaces.nav.accountsHint':
    'Client accounts for projects (feature + nav together). Off = solo projects.',
  'workspaces.nav.calendar': 'Calendar',
  'workspaces.nav.calendarHint': 'Due dates and office arrival markers.',
  'workspaces.createTitle': 'New workspace',
  'workspaces.createName': 'Workspace name',
  'workspaces.createPlaceholder': 'e.g. Personal',
  'workspaces.createConfirm': 'Create',
  'workspaces.createImport': 'Import…',
  'workspaces.createNavHint':
    'All start off. Time and Account turn the feature on or off with their nav — not nav-only.',
  'workspaces.importExportHint':
    'Export or import this vault as a .b64 dump (encrypted when Encrypt data is on).',
  'workspaces.export': 'Export',
  'workspaces.import': 'Import',
  'workspaces.manageVaults': 'Manage vaults…',
  'workspaces.manageVaultsHint':
    'Switch, rename, delete, or encrypt vaults on the Workspaces page.',
  'nav.workspacePick': 'Switch workspace',
  'nav.workspaceSettings': 'Workspace settings',
  'nav.templates': 'Templates',
  'nav.workspaceAdd': '+ New workspace',
  'templates.lead':
    'Edit standard and custom project templates here. On a project page you only pick a type.',
} as const

export function translate(_lang: AppLanguage, key: MessageKey): string {
  return EN[key] ?? key
}

export function defaultPageLabel(
  lang: AppLanguage,
  page: DefaultPageKind,
): string {
  switch (page) {
    case 'home':
      return translate(lang, 'nav.home')
    case 'schematic':
      return translate(lang, 'nav.pickup')
    case 'pipeline':
      return translate(lang, 'nav.pipeline')
    case 'sals':
      return translate(lang, 'nav.sal')
    case 'notes':
      return translate(lang, 'nav.notes')
    case 'timeline':
      return translate(lang, 'nav.time')
    case 'lessons':
      return translate(lang, 'nav.learn')
    case 'calendar':
      return translate(lang, 'nav.calendar')
    case 'accounts':
      return translate(lang, 'nav.accounts')
    case 'projects':
      return translate(lang, 'nav.projects')
    case 'workspaces':
      return translate(lang, 'nav.workspaces')
    case 'settings':
      return translate(lang, 'nav.settings')
  }
}

export const DEFAULT_PAGE_OPTIONS: DefaultPageKind[] = [
  'home',
  'schematic',
  'pipeline',
  'sals',
  'notes',
  'projects',
  'timeline',
  'lessons',
  'calendar',
  'accounts',
  'workspaces',
  'settings',
]
