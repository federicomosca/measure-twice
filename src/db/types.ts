export type ItemStatus = 'todo' | 'done' | 'suspended'

/** Item urgency — 1 = top, 2 = default, 3 = lowest. Diamond icons in UI. */
export type ItemPriority = 1 | 2 | 3

/** Tema lifecycle stage: think → sviluppo → collaudo → produzione (Pipeline Think/DEV/UAT). */
export type TemaStage = 'think' | 'sviluppo' | 'collaudo' | 'produzione'

/** Work kind — UI: Bug fix / Evo / CR / Analysis. */
export type ItemType = 'bug_fix' | 'evo' | 'cr' | 'analysis'

/**
 * Tema work kind — same set as Item, plus Mixed when child item types diverge.
 * null = unset (optional).
 */
export type TemaType = ItemType | 'mixed'

/** Dynamics CRM solution artifact on an Item (CRM projects only). */
export type CrmArtifact =
  | 'plugin'
  | 'custom_api_action'
  | 'web_resource'
  | 'form'
  | 'view'
  | 'ribbon_solution'
  | 'workflow'
  | 'business_rule'
  | 'security_role'
  | 'role'
  | 'record_global_config'
  | 'solution_component_generic'
  | 'app_visual_studio'

export type Account = {
  id: string
  name: string
  active: boolean
  notes: string
  /** Accent color (hex) — sidebar projects + SAL tile banners. */
  color: string
  created_at: string
}

export type Project = {
  id: string
  /** null = no Account (optional). */
  account_id: string | null
  name: string
  summary: string
  start_date: string | null
  end_date: string | null
  /**
   * Legacy single repo URL — kept in sync with the first project URL link
   * for Markdown export / older dumps.
   */
  gitlab_url: string | null
  /** Federico “Hot” flag for schematic focus / sidebar Hot group. */
  hot: boolean
  /** Manual order among Hot projects (Pickup blocks + sidebar Hot tree). */
  hot_sort_order: number
  /** Live / in-esercizio (SAL globe): green online, gray offline. */
  online: boolean
  /** Hidden from the active project tree; listed in Archive. */
  archived: boolean
  /**
   * CRM / Dynamics-style project: SAL shows DEV/UAT/PROD.
   * false = non-CRM (e.g. ISO): SAL keeps Hot, online, notes only.
   */
  crm: boolean
  created_at: string
}

/** Owner of a URL or local path entry. */
export type EntityLinkOwnerKind = 'project' | 'tema' | 'item'

/** URL (open in browser) or local filesystem path (open in Explorer). */
export type EntityLinkKind = 'url' | 'path'

export type EntityLink = {
  id: string
  owner_kind: EntityLinkOwnerKind
  owner_id: string
  link_kind: EntityLinkKind
  value: string
  sort_order: number
  created_at: string
}

/** File imported into a project — content stays in the local vault. */
export type ProjectDocument = {
  id: string
  project_id: string
  name: string
  mime: string
  content_b64: string
  size_bytes: number
  created_at: string
}

export type Sal = {
  id: string
  /** Local calendar day YYYY-MM-DD (unique). */
  day: string
  title: string
  body: string
  created_at: string
  updated_at: string
}

/** Per-project block inside a SAL (Obsidian-style tiles). */
export type SalEntry = {
  id: string
  sal_id: string
  project_id: string
  hot: boolean
  developments: boolean
  uat: boolean
  in_production: boolean
  notes: string
  /** Tile banner color (hex). */
  color: string
  sort_order: number
}

/** Shared palette for account accents (also used historically for SAL tile colors). */
export const ACCOUNT_COLORS = [
  '#c9a227', // gold / yellow
  '#4f8f6e', // green
  '#3d6ea8', // blue
  '#8b5a9e', // purple
  '#c46a3a', // terracotta
  '#2a9d8f', // teal
  '#b03a5b', // rose
  '#5c6b7a', // slate
] as const

/** @deprecated Use ACCOUNT_COLORS — kept as alias for older SAL seed paths. */
export const SAL_TILE_COLORS = ACCOUNT_COLORS

/**
 * Office arrival for a local calendar day.
 * Expected leave is derived (arrival + 9h) — Calendar markers only, not time track.
 */
export type OfficeDay = {
  /** Local calendar day YYYY-MM-DD (arrival day). */
  day: string
  /** Local wall-clock ISO YYYY-MM-DDTHH:MM:SS. */
  arrived_at: string
  created_at: string
  updated_at: string
}

/** Ex Knowledge/Cluster — UI: Tema */
export type Tema = {
  id: string
  project_id: string
  title: string
  notes: string
  /** null = unset; drives Pipeline DEV/UAT. */
  stage: TemaStage | null
  /**
   * null = unset; bug_fix | evo | cr | analysis | mixed.
   * Non-mixed types default new child items; divergence → mixed.
   */
  tema_type: TemaType | null
  /** Local calendar day YYYY-MM-DD when set; shown on Calendar. */
  due_at: string | null
  created_at: string
  updated_at: string
}

export type Item = {
  id: string
  project_id: string
  tema_id: string | null
  title: string
  body: string
  status: ItemStatus
  /** null = unset; bug_fix | evo | cr | analysis. */
  item_type: ItemType | null
  /** null = unset; CRM artifact kind (hidden when project.crm is false). */
  crm_artifact: CrmArtifact | null
  /** 1 = top, 2 = default, 3 = lowest — diamond icons in UI. */
  priority: ItemPriority
  /** Lesson / provenance link to another item. */
  source_item_id: string | null
  start_at: string | null
  end_at: string | null
  due_at: string | null
  created_at: string
  updated_at: string
}

/**
 * daily = ordinary Notes (incl. calendar Daily Notes when they have content);
 * knowledge = note flagged as knowledge (still listed on Notes, highlighted);
 * question = note flagged as question (XOR with knowledge).
 */
export type NoteKind = 'daily' | 'knowledge' | 'question'

export type Note = {
  id: string
  title: string
  body: string
  /** Legacy optional link; Notes UI no longer assigns projects. */
  project_id: string | null
  kind: NoteKind
  created_at: string
  updated_at: string
}

export type Lesson = {
  id: string
  title: string
  body: string
  source_item_id: string | null
  created_at: string
  updated_at: string
}

export type NavSelection =
  | { kind: 'home' }
  | { kind: 'updates' }
  | { kind: 'schematic' }
  | { kind: 'pipeline' }
  | { kind: 'calendar' }
  | { kind: 'timeline' }
  | { kind: 'settings' }
  | { kind: 'workspaces' }
  | { kind: 'notes' }
  | { kind: 'note'; id: string }
  | { kind: 'lessons' }
  | { kind: 'lesson'; id: string }
  | { kind: 'sals' }
  | { kind: 'sal'; id: string }
  | { kind: 'accounts' }
  | { kind: 'account'; id: string }
  | { kind: 'archive' }
  | { kind: 'project'; id: string }
  | { kind: 'tema'; id: string }
  | { kind: 'item'; id: string }

/** Nested project node in the sidebar / Pipeline tree. */
export type TreeProject = Project & {
  temi: Array<Tema & { items: Item[] }>
  looseItems: Item[]
}

export type TreeAccount = Account & {
  projects: TreeProject[]
}
