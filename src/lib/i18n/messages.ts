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
  'settings.languageHint':
    'App UI language. Default is Italian when unset.',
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
    'Browser spellcheck in note editors. Default is off — Italian notes are often marked wrong by an English dictionary.',
  'settings.spellcheck.offTitle': 'Recommended for Italian notes',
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
    'Settings for this vault: default project template, time tracking, accounts, and additional nav.',
  'workspaces.defaultTemplate': 'Default project template',
  'workspaces.defaultTemplateHint':
    'Applied when you create a new project (unless you choose another type later).',
  'workspaces.defaultTemplate.none': '— Type default (software development) —',
  'workspaces.defaultTemplate.new': 'New template',
  'workspaces.timeTracking': 'Time tracking',
  'workspaces.timeTrackingHint':
    'Show or hide the Time page, timer chrome, and tracked-time badges. Entries stay in the vault when hidden.',
  'workspaces.accounts': 'Accounts',
  'workspaces.accountsHint':
    'Off = solo projects (no Account required). Hides Account nav and account fields.',
  'workspaces.navAdditional': 'Additional navigation',
  'workspaces.navAdditionalHint':
    'Core nav is always on: Home, Projects, SAL, Notes, Pickup. Toggle the rest per workspace.',
  'workspaces.nav.pipeline': 'Pipeline',
  'workspaces.nav.time': 'Time',
  'workspaces.nav.learn': 'Learn',
  'workspaces.nav.accounts': 'Account',
  'workspaces.nav.calendar': 'Calendar',
  'workspaces.createTitle': 'New workspace',
  'workspaces.createName': 'Workspace name',
  'workspaces.createPlaceholder': 'e.g. Personal',
  'workspaces.createConfirm': 'Create',
  'workspaces.createImport': 'Import…',
  'workspaces.createNavHint':
    'Additional nav buttons start off. Turn on only what you need.',
  'workspaces.importExportHint':
    'Export or import this vault as a .b64 dump (encrypted when Encrypt data is on).',
  'workspaces.export': 'Export',
  'workspaces.import': 'Import',
  'workspaces.manageVaults': 'Manage vaults…',
  'workspaces.manageVaultsHint':
    'Switch, rename, delete, or encrypt vaults on the Workspaces page.',
  'nav.workspacePick': 'Switch workspace',
  'nav.workspaceSettings': 'Workspace settings',
  'nav.workspaceAdd': '+ New workspace',
} as const

const IT: Record<MessageKey, string> = {
  'nav.home': 'Home',
  'nav.updates': 'Aggiornamenti',
  'nav.pickup': 'Pickup',
  'nav.pipeline': 'Pipeline',
  'nav.calendar': 'Calendario',
  'nav.time': 'Tempo',
  'nav.settings': 'Impostazioni',
  'nav.workspaces': 'Workspace',
  'nav.notes': 'Note',
  'nav.note': 'Nota',
  'nav.learn': 'Learn',
  'nav.sal': 'SAL',
  'nav.accounts': 'Account',
  'nav.account': 'Account',
  'nav.projects': 'Progetti',
  'nav.archive': 'Archivio',
  'nav.project': 'Progetto',
  'nav.tema': 'Tema',
  'nav.item': 'Item',
  'nav.workspace': 'Workspace',
  'nav.importExport': 'Importa / Esporta',
  'nav.brandHome': 'Measure Twice — cut once',

  'common.on': 'Sì',
  'common.off': 'No',
  'common.back': 'Indietro',
  'common.cancel': 'Annulla',
  'common.delete': 'Elimina',
  'common.clear': 'Azzera',
  'common.open': 'Apri',
  'common.light': 'Chiaro',
  'common.dark': 'Scuro',
  'common.tracked': 'tracciato',
  'common.created': 'creato',
  'common.updated': 'aggiornato',

  'project.new': 'Nuovo progetto',
  'project.newLead':
    'Crea un progetto. Account facoltativo — lascia vuoto per lavoro solo.',
  'project.newLeadNoAccount': 'Crea un progetto per questo workspace.',
  'project.accountOptional': 'Account (facoltativo)',
  'project.accountNone': '— Nessuno —',
  'project.name': 'Nome progetto',
  'project.namePlaceholder': 'es. Portale cliente',
  'project.type': 'Tipo',
  'project.create': 'Crea progetto',
  'project.add': 'Progetto',
  'project.sidebarLabel': 'Progetti',
  'projects.empty': 'Nessun progetto. Creane uno con + Progetto.',
  'projects.noAccount': 'Nessun account',
  'project.emptyHint':
    'Nessun progetto. Usa + Progetto per crearne uno.',
  'project.emptyHintNoAccount':
    'Nessun progetto. Usa + Progetto per crearne uno.',

  'settings.title': 'Impostazioni',
  'settings.backWorkspace': '← Workspace',
  'settings.about': 'Info',
  'settings.aboutBody':
    'App di lavoro locale — measure twice, cut once.',
  'settings.appearance': 'Aspetto',
  'settings.appearanceHint': 'Tema chiaro o scuro per questo browser.',
  'settings.language': 'Lingua',
  'settings.languageHint':
    'Lingua dell’interfaccia. Se non impostata, il default è italiano.',
  'settings.language.en': 'English',
  'settings.language.it': 'Italiano',
  'settings.defaultPage': 'Pagina iniziale',
  'settings.defaultPageHint':
    'Pagina che si apre all’avvio (dopo What’s new, se presente).',
  'settings.workspaceMode': 'Modalità workspace',
  'settings.workspaceModeHint':
    'Singolo (mono) mostra un solo vault. Multi consente di creare e cambiare vault.',
  'settings.workspaceMode.single': 'Singolo',
  'settings.workspaceMode.multi': 'Multi',
  'settings.officeArrival': 'Prompt ingresso ufficio',
  'settings.officeArrivalHint':
    'Disattivo di default. Se attivo, alla prima apertura di un giorno feriale chiede l’orario di ingresso (solo marker Calendario).',
  'settings.timeTracking': 'UI time tracking',
  'settings.timeTrackingHint':
    'Spostato in Workspace — ogni vault controlla il time tracking e la nav aggiuntiva.',
  'settings.openOnCreate': 'Apri alla creazione',
  'settings.openOnCreateHint':
    'Quando crei un account, progetto, Tema, item o nota, apri subito la pagina — oppure resta sulla vista corrente.',
  'settings.openOnCreate.onTitle': 'Vai al nuovo record',
  'settings.openOnCreate.offTitle': 'Resta sulla vista corrente',
  'settings.spellcheck': 'Controllo ortografico',
  'settings.spellcheckHint':
    'Controllo ortografico del browser negli editor. Default off — le note in italiano spesso risultano errate con un dizionario inglese.',
  'settings.spellcheck.offTitle': 'Consigliato per note in italiano',
  'settings.spellcheck.onTitle': 'Usa il dizionario del browser',
  'settings.closeWindow': 'Chiusura finestra',
  'settings.closeWindowHint':
    'Alla chiusura della finestra principale: tieni Measure Twice nel system tray, oppure esci del tutto. La prima chiusura chiede se non hai ancora scelto.',
  'settings.close.background': 'Sfondo',
  'settings.close.backgroundTitle':
    'Nascondi nel system tray (riapri dal tray)',
  'settings.close.quit': 'Esci',
  'settings.close.quitTitle': 'Chiudi l’app quando chiudi la finestra',
  'settings.updates': 'Aggiornamenti',
  'settings.data': 'Dati',
  'settings.encrypt': 'Cifra i dati',
  'settings.exportAll': 'Esporta tutti i workspace…',
  'settings.exportAllBusy': 'Esportazione…',
  'settings.exportAllHint':
    'Scarica un dump .b64 (o cifrato) per ogni vault — USB / backup. Import/export del singolo vault sta in Impostazioni workspace.',
  'settings.exportAllDone': 'Esportati {n} dump di workspace.',
  'settings.exportAllEmpty': 'Nessun dump di workspace da esportare.',

  'officeArrival.title': 'Ingresso ufficio',
  'officeArrival.lead':
    'Prima apertura di oggi — indica quando sei arrivato. Uscita prevista = ingresso + 9 ore (solo marker Calendario; niente time track).',
  'officeArrival.saved':
    'Ingresso salvato · marker uscita +9h sul Calendario',
  'officeArrival.arrival': 'Ingresso',
  'officeArrival.notNow': 'Non ora',
  'officeArrival.save': 'Salva',

  'home.title': 'Home',
  'home.lead':
    'Hub locale per account, progetti, Temi e item — con Pickup, Pipeline, SAL, time tracking, note e Learn.',
  'home.features': 'Funzionalità',
  'home.updates': 'Aggiornamenti',
  'home.openUpdates': 'Apri storico aggiornamenti',
  'home.shortcuts': 'Scorciatoie',
  'home.feature.tree.title': 'Account → Progetti → Temi → Item',
  'home.feature.tree.body':
    'Organizza il lavoro clienti in un albero. I Temi raggruppano gli item; gli item hanno stato e priorità.',
  'home.feature.pickup.title': 'Pickup',
  'home.feature.pickup.body':
    'Item to-do aperti tra i progetti, raggruppati per Tema — progetti Hot in cima se segnalati.',
  'home.feature.pipeline.title': 'Pipeline',
  'home.feature.pipeline.body':
    'Board dei Temi in Think, DEV e UAT — cambia stage dalla pagina Tema.',
  'home.feature.sal.title': 'SAL',
  'home.feature.sal.body':
    'Stato giornaliero dei progetti: Hot, online/offline, fase (se il tipo di progetto la abilita) e note del giorno.',
  'home.feature.time.title': 'Tempo',
  'home.feature.time.body':
    'Traccia il tempo su item e Temi; filtra per account, progetto e periodo in griglia o lista.',
  'home.feature.notes.title': 'Note, Learn e Calendario',
  'home.feature.notes.body':
    'Note giornaliere e libere (flag knowledge / question), copie Learn da note knowledge o item, e due date dei Temi.',
  'home.feature.workspaces.title': 'Workspace e vault',
  'home.feature.workspaces.body':
    'Dati solo locali. Gestisci i vault dalle Impostazioni workspace (icona albums accanto a Impostazioni); export/import .b64 lì. Cifratura opzionale per vault. Da Impostazioni app puoi esportare tutti i workspace.',

  'timeTracker.title': 'Time tracker',
  'timeTracker.tracked': 'Tempo tracciato',

  'workspaces.new': 'Workspace',
  'workspaces.vaults': 'Vault',
  'workspaces.active': 'Attivo',
  'workspaces.singleHint':
    'Modalità workspace singolo — solo questo vault. Passa a Multi in Impostazioni per creare o cambiare vault.',
  'workspaces.settings': 'Impostazioni workspace',
  'workspaces.settingsHint':
    'Impostazioni di questo vault: template progetto predefinito, time tracking, account e nav aggiuntiva.',
  'workspaces.defaultTemplate': 'Template progetto predefinito',
  'workspaces.defaultTemplateHint':
    'Applicato quando crei un nuovo progetto (finché non cambi tipo dopo).',
  'workspaces.defaultTemplate.none': '— Default del tipo (sviluppo software) —',
  'workspaces.defaultTemplate.new': 'Nuovo template',
  'workspaces.timeTracking': 'Time tracking',
  'workspaces.timeTrackingHint':
    'Mostra o nasconde la pagina Tempo, il timer e i badge delle ore. Le registrazioni restano nel vault.',
  'workspaces.accounts': 'Account',
  'workspaces.accountsHint':
    'Off = progetti solo (niente Account obbligatorio). Nasconde nav Account e i campi account.',
  'workspaces.navAdditional': 'Navigazione aggiuntiva',
  'workspaces.navAdditionalHint':
    'La nav core è sempre attiva: Home, Progetti, SAL, Note, Pickup. Attiva/disattiva il resto per workspace.',
  'workspaces.nav.pipeline': 'Pipeline',
  'workspaces.nav.time': 'Tempo',
  'workspaces.nav.learn': 'Learn',
  'workspaces.nav.accounts': 'Account',
  'workspaces.nav.calendar': 'Calendario',
  'workspaces.createTitle': 'Nuovo workspace',
  'workspaces.createName': 'Nome workspace',
  'workspaces.createPlaceholder': 'es. Personale',
  'workspaces.createConfirm': 'Crea',
  'workspaces.createImport': 'Importa…',
  'workspaces.createNavHint':
    'I pulsanti nav aggiuntivi partono disattivati. Accendi solo quelli che ti servono.',
  'workspaces.importExportHint':
    'Esporta o importa questo vault come dump .b64 (cifrato se Cifra i dati è attivo).',
  'workspaces.export': 'Esporta',
  'workspaces.import': 'Importa',
  'workspaces.manageVaults': 'Gestisci vault…',
  'workspaces.manageVaultsHint':
    'Cambia, rinomina, elimina o cifra i vault dalla pagina Workspace.',
  'nav.workspacePick': 'Cambia workspace',
  'nav.workspaceSettings': 'Impostazioni workspace',
  'nav.workspaceAdd': '+ Nuovo workspace',
}

const TABLES: Record<AppLanguage, Record<MessageKey, string>> = {
  en: EN,
  it: IT,
}

export function translate(lang: AppLanguage, key: MessageKey): string {
  return TABLES[lang][key] ?? EN[key] ?? key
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
