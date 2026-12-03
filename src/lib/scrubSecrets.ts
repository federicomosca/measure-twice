/** Redact leftover credential-like patterns from imported note text. */
const PATTERNS: RegExp[] = [
  /\b(?:password|passwd|pwd|secret|api[_-]?key|token|bearer)\s*[:=]\s*\S+/gi,
  /\b(?:sk|pk|rk)-[a-zA-Z0-9]{16,}\b/g,
  /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b/g,
  /\bAKIA[0-9A-Z]{16}\b/g,
  /\b(?:xox[baprs]-)[0-9A-Za-z-]{10,}\b/g,
  /-----BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY-----[\s\S]*?-----END (?:RSA |OPENSSH |EC )?PRIVATE KEY-----/g,
]

export function scrubSecrets(text: string): string {
  let out = text
  for (const re of PATTERNS) {
    out = out.replace(re, '[REDACTED]')
  }
  return out
}
