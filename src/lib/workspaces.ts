import { v4 as uuid } from 'uuid'

/** Registry of local workspaces (vaults). App-level; not inside any vault DB. */
export const WORKSPACE_REGISTRY_KEY = 'mtco.workspaces.v1'

/** Legacy single-vault localStorage key (pre-multi-workspace). */
export const LEGACY_STORAGE_KEY = 'mtco.sqlite.v5'

export const DEFAULT_WORKSPACE_ID = 'default'
export const DEFAULT_WORKSPACE_NAME = 'Workspace'

export type WorkspaceMeta = {
  id: string
  name: string
  createdAt: string
}

export type WorkspaceRegistry = {
  version: 1
  activeId: string
  workspaces: WorkspaceMeta[]
}

/** Browser localStorage key for one workspace vault dump. */
export function vaultStorageKey(workspaceId: string): string {
  return `mtco.vault.${workspaceId}.sqlite.v5`
}

function nowIso(): string {
  return new Date().toISOString()
}

function defaultRegistry(): WorkspaceRegistry {
  return {
    version: 1,
    activeId: DEFAULT_WORKSPACE_ID,
    workspaces: [
      {
        id: DEFAULT_WORKSPACE_ID,
        name: DEFAULT_WORKSPACE_NAME,
        createdAt: nowIso(),
      },
    ],
  }
}

function parseRegistry(raw: string | null): WorkspaceRegistry | null {
  if (!raw) return null
  try {
    const data = JSON.parse(raw) as WorkspaceRegistry
    if (
      data?.version !== 1 ||
      !Array.isArray(data.workspaces) ||
      typeof data.activeId !== 'string' ||
      data.workspaces.length === 0
    ) {
      return null
    }
    const cleaned = data.workspaces
      .filter(
        (w) =>
          w &&
          typeof w.id === 'string' &&
          w.id.trim() &&
          typeof w.name === 'string' &&
          w.name.trim(),
      )
      .map((w) => ({
        id: w.id.trim(),
        name: w.name.trim(),
        createdAt:
          typeof w.createdAt === 'string' && w.createdAt
            ? w.createdAt
            : nowIso(),
      }))
    if (cleaned.length === 0) return null
    const activeId = cleaned.some((w) => w.id === data.activeId)
      ? data.activeId
      : cleaned[0]!.id
    return { version: 1, activeId, workspaces: cleaned }
  } catch {
    return null
  }
}

/** Load registry from localStorage, creating the default workspace if needed. */
export function loadWorkspaceRegistry(): WorkspaceRegistry {
  const parsed = parseRegistry(localStorage.getItem(WORKSPACE_REGISTRY_KEY))
  if (parsed) return parsed
  const reg = defaultRegistry()
  saveWorkspaceRegistry(reg)
  return reg
}

export function saveWorkspaceRegistry(reg: WorkspaceRegistry): void {
  localStorage.setItem(WORKSPACE_REGISTRY_KEY, JSON.stringify(reg))
}

export function getActiveWorkspaceId(): string {
  return loadWorkspaceRegistry().activeId
}

export function getActiveWorkspace(): WorkspaceMeta {
  const reg = loadWorkspaceRegistry()
  return (
    reg.workspaces.find((w) => w.id === reg.activeId) ?? reg.workspaces[0]!
  )
}

export function listWorkspaces(): WorkspaceMeta[] {
  return [...loadWorkspaceRegistry().workspaces].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
  )
}

/** Set active workspace id in the registry (does not open the vault). */
export function setActiveWorkspaceId(id: string): WorkspaceRegistry {
  const reg = loadWorkspaceRegistry()
  if (!reg.workspaces.some((w) => w.id === id)) {
    throw new Error(`Unknown workspace: ${id}`)
  }
  const next = { ...reg, activeId: id }
  saveWorkspaceRegistry(next)
  return next
}

/** Create a new workspace entry and make it active. Caller opens the empty vault. */
export function createWorkspace(name: string): WorkspaceMeta {
  const trimmed = name.trim()
  if (!trimmed) throw new Error('Workspace name is required')
  const reg = loadWorkspaceRegistry()
  const meta: WorkspaceMeta = {
    id: uuid(),
    name: trimmed,
    createdAt: nowIso(),
  }
  const next: WorkspaceRegistry = {
    version: 1,
    activeId: meta.id,
    workspaces: [...reg.workspaces, meta],
  }
  saveWorkspaceRegistry(next)
  return meta
}

/** Safe filename slug for desktop folder names (keeps uuid as-is). */
export function workspaceFolderName(workspaceId: string): string {
  const safe = workspaceId.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80)
  return safe || DEFAULT_WORKSPACE_ID
}
