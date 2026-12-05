import type { CrmArtifact } from '../db/types'

/** Dynamics CRM artifact kinds for the Item Artifact picklist (English UI labels). */
export const CRM_ARTIFACTS: { value: CrmArtifact; label: string }[] = [
  { value: 'plugin', label: 'Plugin' },
  { value: 'custom_api_action', label: 'Custom API / Action' },
  { value: 'web_resource', label: 'Web resource' },
  { value: 'form', label: 'Form' },
  { value: 'view', label: 'View' },
  { value: 'ribbon_solution', label: 'Ribbon solution' },
  { value: 'workflow', label: 'Workflow' },
  { value: 'business_rule', label: 'Business rule' },
  { value: 'security_role', label: 'Security role' },
  { value: 'role', label: 'Role' },
  { value: 'record_global_config', label: 'Record (global config)' },
  { value: 'solution_component_generic', label: 'Solution component (generic)' },
]

const VALUES = new Set(CRM_ARTIFACTS.map((a) => a.value))

export function crmArtifactLabel(
  artifact: CrmArtifact | null | undefined,
): string | null {
  if (!artifact) return null
  return CRM_ARTIFACTS.find((a) => a.value === artifact)?.label ?? artifact
}

export function parseCrmArtifact(raw: unknown): CrmArtifact | null {
  const v = String(raw ?? '')
  if (VALUES.has(v as CrmArtifact)) return v as CrmArtifact
  return null
}
