/** Compare dotted numeric versions (e.g. 0.1.8). Ignores a leading `v`. */
export function normalizeVersion(raw: string): string {
  return raw.trim().replace(/^v/i, '')
}

function parts(version: string): number[] {
  return normalizeVersion(version)
    .split('.')
    .map((p) => {
      const n = Number.parseInt(p, 10)
      return Number.isFinite(n) ? n : 0
    })
}

/** Negative if a < b, 0 if equal, positive if a > b. */
export function compareSemver(a: string, b: string): number {
  const pa = parts(a)
  const pb = parts(b)
  const len = Math.max(pa.length, pb.length)
  for (let i = 0; i < len; i++) {
    const da = pa[i] ?? 0
    const db = pb[i] ?? 0
    if (da !== db) return da - db
  }
  return 0
}
