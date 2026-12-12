import type { SalEntry } from '../db/types'

/** Mutually exclusive SAL lifecycle phase (Think / DEV / UAT / PROD). */
export type SalPhase = 'think' | 'developments' | 'uat' | 'in_production'

export type SalPhaseFlags = Pick<
  SalEntry,
  'think' | 'developments' | 'uat' | 'in_production'
>

/** Prefer the most advanced phase when legacy data has more than one set. */
export function resolveSalPhase(flags: SalPhaseFlags): SalPhase | null {
  if (flags.in_production) return 'in_production'
  if (flags.uat) return 'uat'
  if (flags.developments) return 'developments'
  if (flags.think) return 'think'
  return null
}

export function salPhaseFlags(phase: SalPhase | null): SalPhaseFlags {
  return {
    think: phase === 'think',
    developments: phase === 'developments',
    uat: phase === 'uat',
    in_production: phase === 'in_production',
  }
}

/**
 * Apply a phase patch: turning one phase on clears the others; turning the
 * active phase off clears all.
 */
export function mergeSalPhasePatch(
  current: SalPhaseFlags,
  patch: Partial<SalPhaseFlags>,
): SalPhaseFlags {
  if (patch.think === true) return salPhaseFlags('think')
  if (patch.developments === true) return salPhaseFlags('developments')
  if (patch.uat === true) return salPhaseFlags('uat')
  if (patch.in_production === true) return salPhaseFlags('in_production')

  const clearedActive =
    (patch.think === false && current.think) ||
    (patch.developments === false && current.developments) ||
    (patch.uat === false && current.uat) ||
    (patch.in_production === false && current.in_production)

  if (clearedActive) {
    // If another phase was also set true in the same patch, prefer that.
    return salPhaseFlags(null)
  }

  // No phase change in patch — still normalize exclusivity on current.
  return salPhaseFlags(resolveSalPhase({ ...current, ...patch }))
}
