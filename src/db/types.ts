export type ItemStatus = 'todo' | 'done' | 'suspended'

/** Pipeline item: sviluppo → collaudo → produzione (vista dedicata in slice successiva). */
export type ItemStage = 'sviluppo' | 'collaudo' | 'produzione'

export type Account = {
  id: string
  name: string
  active: boolean
  notes: string
  created_at: string
}

export type Project = {
  id: string
  account_id: string
  name: string
  summary: string
  start_date: string | null
  end_date: string | null
  gitlab_url: string | null
  created_at: string
}

/** Ex Knowledge/Cluster — UI: Tema */
export type Tema = {
  id: string
  project_id: string
  title: string
  notes: string
  created_at: string
}

export type Item = {
  id: string
  project_id: string
  tema_id: string | null
  title: string
  body: string
  status: ItemStatus
  /** null = non assegnato; un solo stadio. */
  stage: ItemStage | null
  top_priority: boolean
  start_at: string | null
  end_at: string | null
  due_at: string | null
  created_at: string
  updated_at: string
}

export type NavSelection =
  | { kind: 'home' }
  | { kind: 'graph' }
  | { kind: 'pipeline' }
  | { kind: 'timeline' }
  | { kind: 'import' }
  | { kind: 'account'; id: string }
  | { kind: 'project'; id: string }
  | { kind: 'tema'; id: string }
  | { kind: 'item'; id: string }

export type TreeAccount = Account & {
  projects: Array<
    Project & {
      temi: Array<Tema & { items: Item[] }>
      looseItems: Item[]
    }
  >
}
