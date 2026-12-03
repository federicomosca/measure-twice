import type { BindParams, SqlValue } from 'sql.js'
import { v4 as uuid } from 'uuid'
import { getDatabase, persistDatabase } from './client'
import type {
  Account,
  Item,
  ItemStage,
  ItemStatus,
  Project,
  Tema,
  TreeAccount,
} from './types'

function bool(n: number | null | undefined): boolean {
  return Boolean(n)
}

function mapAccount(r: Record<string, SqlValue>): Account {
  return {
    id: String(r.id),
    name: String(r.name),
    active: bool(Number(r.active)),
    notes: String(r.notes ?? ''),
    created_at: String(r.created_at),
  }
}

function mapProject(r: Record<string, SqlValue>): Project {
  return {
    id: String(r.id),
    account_id: String(r.account_id),
    name: String(r.name),
    summary: String(r.summary ?? ''),
    start_date: r.start_date == null ? null : String(r.start_date),
    end_date: r.end_date == null ? null : String(r.end_date),
    gitlab_url: r.gitlab_url == null ? null : String(r.gitlab_url),
    created_at: String(r.created_at),
  }
}

function mapTema(r: Record<string, SqlValue>): Tema {
  return {
    id: String(r.id),
    project_id: String(r.project_id),
    title: String(r.title),
    notes: String(r.notes ?? ''),
    created_at: String(r.created_at),
  }
}

function mapStage(v: SqlValue): ItemStage | null {
  if (v == null || v === '') return null
  const s = String(v)
  if (s === 'sviluppo' || s === 'collaudo' || s === 'produzione') return s
  return null
}

function mapItem(r: Record<string, SqlValue>): Item {
  return {
    id: String(r.id),
    project_id: String(r.project_id),
    tema_id: r.tema_id == null ? null : String(r.tema_id),
    title: String(r.title),
    body: String(r.body ?? ''),
    status: String(r.status) as ItemStatus,
    stage: mapStage(r.stage),
    top_priority: bool(Number(r.top_priority)),
    start_at: r.start_at == null ? null : String(r.start_at),
    end_at: r.end_at == null ? null : String(r.end_at),
    due_at: r.due_at == null ? null : String(r.due_at),
    created_at: String(r.created_at),
    updated_at: String(r.updated_at),
  }
}

function allRows(sql: string, params: BindParams = {}): Record<string, SqlValue>[] {
  const db = getDatabase()
  const stmt = db.prepare(sql)
  stmt.bind(params)
  const rows: Record<string, SqlValue>[] = []
  while (stmt.step()) rows.push(stmt.getAsObject())
  stmt.free()
  return rows
}

function oneRow(sql: string, params: BindParams): Record<string, SqlValue> | null {
  const rows = allRows(sql, params)
  return rows[0] ?? null
}

export function listTree(): TreeAccount[] {
  const accounts = allRows(
    `SELECT * FROM accounts ORDER BY name COLLATE NOCASE`,
  ).map(mapAccount)

  const projects = allRows(
    `SELECT * FROM projects ORDER BY name COLLATE NOCASE`,
  ).map(mapProject)

  const temi = allRows(`SELECT * FROM temi ORDER BY created_at DESC`).map(mapTema)

  const items = allRows(
    `SELECT * FROM items ORDER BY
      CASE status WHEN 'todo' THEN 0 WHEN 'suspended' THEN 1 ELSE 2 END,
      top_priority DESC,
      created_at DESC`,
  ).map(mapItem)

  return accounts.map((account) => ({
    ...account,
    projects: projects
      .filter((p) => p.account_id === account.id)
      .map((project) => {
        const projectTemi = temi.filter((t) => t.project_id === project.id)
        return {
          ...project,
          temi: projectTemi.map((tema) => ({
            ...tema,
            items: items.filter((i) => i.tema_id === tema.id),
          })),
          looseItems: items.filter(
            (i) => i.project_id === project.id && i.tema_id == null,
          ),
        }
      }),
  }))
}

export function getAccount(id: string): Account | null {
  const row = oneRow(`SELECT * FROM accounts WHERE id = :id`, { ':id': id })
  return row ? mapAccount(row) : null
}

export function getProject(id: string): Project | null {
  const row = oneRow(`SELECT * FROM projects WHERE id = :id`, { ':id': id })
  return row ? mapProject(row) : null
}

export function getTema(id: string): Tema | null {
  const row = oneRow(`SELECT * FROM temi WHERE id = :id`, { ':id': id })
  return row ? mapTema(row) : null
}

export function getItem(id: string): Item | null {
  const row = oneRow(`SELECT * FROM items WHERE id = :id`, { ':id': id })
  return row ? mapItem(row) : null
}

export function listTemiForProject(projectId: string): Tema[] {
  return allRows(
    `SELECT * FROM temi WHERE project_id = :pid ORDER BY created_at DESC`,
    { ':pid': projectId },
  ).map(mapTema)
}

export function listItemsForProject(projectId: string): Item[] {
  return allRows(
    `SELECT * FROM items WHERE project_id = :pid ORDER BY
      CASE status WHEN 'todo' THEN 0 WHEN 'suspended' THEN 1 ELSE 2 END,
      top_priority DESC, created_at DESC`,
    { ':pid': projectId },
  ).map(mapItem)
}

function nowIso(): string {
  return new Date().toISOString().slice(0, 19)
}

export function createAccount(name: string, notes = ''): Account {
  const db = getDatabase()
  const id = uuid()
  const created_at = nowIso()
  db.run(
    `INSERT INTO accounts (id, name, active, notes, created_at) VALUES (:id, :name, 1, :notes, :created_at)`,
    { ':id': id, ':name': name.trim(), ':notes': notes, ':created_at': created_at },
  )
  persistDatabase()
  return getAccount(id)!
}

export function updateAccount(
  id: string,
  patch: Partial<Pick<Account, 'name' | 'notes' | 'active'>>,
): Account {
  const current = getAccount(id)
  if (!current) throw new Error('Account not found')
  const next = { ...current, ...patch }
  const db = getDatabase()
  db.run(
    `UPDATE accounts SET name = :name, notes = :notes, active = :active WHERE id = :id`,
    {
      ':id': id,
      ':name': next.name,
      ':notes': next.notes,
      ':active': next.active ? 1 : 0,
    },
  )
  persistDatabase()
  return getAccount(id)!
}

export function createProject(input: {
  account_id: string
  name: string
  summary?: string
  gitlab_url?: string | null
  start_date?: string | null
}): Project {
  const db = getDatabase()
  const id = uuid()
  const created_at = nowIso()
  db.run(
    `INSERT INTO projects (id, account_id, name, summary, start_date, end_date, gitlab_url, created_at)
     VALUES (:id, :account_id, :name, :summary, :start_date, NULL, :gitlab_url, :created_at)`,
    {
      ':id': id,
      ':account_id': input.account_id,
      ':name': input.name.trim(),
      ':summary': input.summary?.trim() ?? '',
      ':start_date': input.start_date ?? created_at.slice(0, 10),
      ':gitlab_url': input.gitlab_url ?? null,
      ':created_at': created_at,
    },
  )
  persistDatabase()
  return getProject(id)!
}

export function createTema(project_id: string, title: string, notes = ''): Tema {
  const db = getDatabase()
  const id = uuid()
  const created_at = nowIso()
  db.run(
    `INSERT INTO temi (id, project_id, title, notes, created_at)
     VALUES (:id, :project_id, :title, :notes, :created_at)`,
    {
      ':id': id,
      ':project_id': project_id,
      ':title': title.trim(),
      ':notes': notes,
      ':created_at': created_at,
    },
  )
  persistDatabase()
  return getTema(id)!
}

export function updateTema(
  id: string,
  patch: Partial<Pick<Tema, 'title' | 'notes'>>,
): Tema {
  const current = getTema(id)
  if (!current) throw new Error('Tema not found')
  const next = { ...current, ...patch }
  const db = getDatabase()
  db.run(
    `UPDATE temi SET title = :title, notes = :notes WHERE id = :id`,
    { ':id': id, ':title': next.title, ':notes': next.notes },
  )
  persistDatabase()
  return getTema(id)!
}

export function createItem(input: {
  project_id: string
  tema_id?: string | null
  title: string
  body?: string
  status?: ItemStatus
  stage?: ItemStage | null
}): Item {
  const db = getDatabase()
  const id = uuid()
  const created_at = nowIso()
  db.run(
    `INSERT INTO items (
      id, project_id, tema_id, title, body, status,
      stage, top_priority, start_at, end_at, due_at, created_at, updated_at
    ) VALUES (
      :id, :project_id, :tema_id, :title, :body, :status,
      :stage, 0, :start_at, NULL, NULL, :created_at, :updated_at
    )`,
    {
      ':id': id,
      ':project_id': input.project_id,
      ':tema_id': input.tema_id ?? null,
      ':title': input.title.trim(),
      ':body': input.body ?? '',
      ':status': input.status ?? 'todo',
      ':stage': input.stage ?? null,
      ':start_at': created_at,
      ':created_at': created_at,
      ':updated_at': created_at,
    },
  )
  persistDatabase()
  return getItem(id)!
}

export function updateItem(
  id: string,
  patch: Partial<
    Pick<
      Item,
      | 'title'
      | 'body'
      | 'status'
      | 'stage'
      | 'top_priority'
      | 'tema_id'
      | 'end_at'
      | 'due_at'
    >
  >,
): Item {
  const current = getItem(id)
  if (!current) throw new Error('Item not found')

  const next = {
    ...current,
    ...patch,
    updated_at: nowIso(),
  }

  if (patch.status === 'done' && !next.end_at) {
    next.end_at = nowIso()
  }
  if (patch.status === 'done') {
    // Completing a task clears priority.
    next.top_priority = false
  }
  if (patch.status && patch.status !== 'done') {
    next.end_at = null
  }

  const db = getDatabase()
  db.run(
    `UPDATE items SET
      title = :title,
      body = :body,
      status = :status,
      stage = :stage,
      top_priority = :top_priority,
      tema_id = :tema_id,
      end_at = :end_at,
      due_at = :due_at,
      updated_at = :updated_at
     WHERE id = :id`,
    {
      ':id': id,
      ':title': next.title,
      ':body': next.body,
      ':status': next.status,
      ':stage': next.stage,
      ':top_priority': next.top_priority ? 1 : 0,
      ':tema_id': next.tema_id,
      ':end_at': next.end_at,
      ':due_at': next.due_at,
      ':updated_at': next.updated_at,
    },
  )
  persistDatabase()
  return getItem(id)!
}

export function updateProject(
  id: string,
  patch: Partial<Pick<Project, 'name' | 'summary' | 'gitlab_url' | 'start_date' | 'end_date'>>,
): Project {
  const current = getProject(id)
  if (!current) throw new Error('Project not found')
  const next = { ...current, ...patch }
  const db = getDatabase()
  db.run(
    `UPDATE projects SET
      name = :name,
      summary = :summary,
      gitlab_url = :gitlab_url,
      start_date = :start_date,
      end_date = :end_date
     WHERE id = :id`,
    {
      ':id': id,
      ':name': next.name,
      ':summary': next.summary,
      ':gitlab_url': next.gitlab_url,
      ':start_date': next.start_date,
      ':end_date': next.end_date,
    },
  )
  persistDatabase()
  return getProject(id)!
}
