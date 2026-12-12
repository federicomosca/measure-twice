import {
  defaultConfigForType,
  parseProjectConfig,
  serializeProjectConfig,
  softwareDevConfig,
  type LabeledOption,
  type PriorityOption,
  type ProjectConfig,
} from './projectConfig'

/**
 * Workspace-scoped entity config (replaces per-project Templates).
 * Stages/types live on Tema; statuses on Item; Project has no Type section.
 */
export type WorkspaceEntityConfig = {
  stages: LabeledOption[]
  /** Tema / item types — never includes Mixed. */
  item_types: LabeledOption[]
  statuses: LabeledOption[]
  priorities: PriorityOption[]
  artifacts: LabeledOption[]
  /** Show Tema due-date field + Calendar markers. */
  tema_due_dates: boolean
  /** Show Tema priority; new items inherit it (still editable). */
  tema_priority: boolean
  dimensions: ProjectConfig['dimensions']
  sal_phases: boolean
  show_repository: boolean
}

export function defaultWorkspaceEntityConfig(): WorkspaceEntityConfig {
  const base = softwareDevConfig()
  return {
    stages: base.stages,
    item_types: base.item_types,
    statuses: base.statuses,
    priorities: base.priorities,
    artifacts: base.artifacts,
    tema_due_dates: true,
    tema_priority: true,
    dimensions: {
      ...base.dimensions,
      type: true,
      status: true,
      priority: true,
    },
    sal_phases: base.sal_phases,
    show_repository: base.show_repository,
  }
}

function asBool(v: unknown, fallback: boolean): boolean {
  if (typeof v === 'boolean') return v
  if (v === 0 || v === '0' || v === 'false') return false
  if (v === 1 || v === '1' || v === 'true') return true
  return fallback
}

/** Parse workspace entity_config_json; fall back to software-dev defaults. */
export function parseWorkspaceEntityConfig(
  raw: unknown,
): WorkspaceEntityConfig {
  const fallback = defaultWorkspaceEntityConfig()
  let obj: Record<string, unknown> | null = null
  if (typeof raw === 'string') {
    const t = raw.trim()
    if (!t) return fallback
    try {
      obj = JSON.parse(t) as Record<string, unknown>
    } catch {
      return fallback
    }
  } else if (raw && typeof raw === 'object') {
    obj = raw as Record<string, unknown>
  } else {
    return fallback
  }

  // Reuse project-config parser for lists/dims, then layer Tema flags.
  const asProject = parseProjectConfig(obj, 'software_dev')
  return {
    stages: asProject.stages,
    item_types: asProject.item_types.filter((t) => t.id !== 'mixed'),
    statuses: asProject.statuses,
    priorities: asProject.priorities,
    artifacts: asProject.artifacts,
    tema_due_dates: asBool(obj.tema_due_dates, fallback.tema_due_dates),
    tema_priority: asBool(obj.tema_priority, fallback.tema_priority),
    dimensions: {
      ...asProject.dimensions,
      type: true,
      status: true,
    },
    sal_phases: asProject.sal_phases,
    show_repository: asProject.show_repository,
  }
}

export function serializeWorkspaceEntityConfig(
  config: WorkspaceEntityConfig,
): string {
  return JSON.stringify(config)
}

/** ProjectConfig view used by existing getProjectConfig callers. */
export function projectConfigFromEntity(
  entity: WorkspaceEntityConfig,
): ProjectConfig {
  return {
    dimensions: entity.dimensions,
    sal_phases: entity.sal_phases,
    show_repository: entity.show_repository,
    stages: entity.stages,
    item_types: entity.item_types,
    statuses: entity.statuses,
    artifacts: entity.artifacts,
    priorities: entity.priorities,
  }
}

/** Seed entity config from a legacy project/template config snapshot. */
export function entityConfigFromLegacyProjectConfig(
  raw: unknown,
  typeId = 'software_dev',
): WorkspaceEntityConfig {
  const parsed = parseProjectConfig(raw, typeId)
  const fallback = defaultWorkspaceEntityConfig()
  return {
    stages: parsed.stages,
    item_types: parsed.item_types.filter((t) => t.id !== 'mixed'),
    statuses: parsed.statuses,
    priorities: parsed.priorities,
    artifacts: parsed.artifacts.length
      ? parsed.artifacts
      : fallback.artifacts,
    tema_due_dates: true,
    tema_priority: parsed.dimensions.priority,
    dimensions: {
      ...parsed.dimensions,
      type: true,
      status: true,
    },
    sal_phases: parsed.sal_phases,
    show_repository: parsed.show_repository,
  }
}

export function entityConfigToProjectJson(
  entity: WorkspaceEntityConfig,
): string {
  return serializeProjectConfig(projectConfigFromEntity(entity))
}

/** Keep callers that still need a typed default when vault has no settings. */
export function fallbackProjectConfig(typeId = 'software_dev'): ProjectConfig {
  return defaultConfigForType(typeId)
}
