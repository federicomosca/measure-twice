const STARTUP_KEY = 'mtco.updater.checkOnStartup'
const TOKEN_KEY = 'mtco.updater.githubToken'

export function loadCheckOnStartup(): boolean {
  try {
    return localStorage.getItem(STARTUP_KEY) === '1'
  } catch {
    return false
  }
}

export function saveCheckOnStartup(enabled: boolean): void {
  try {
    localStorage.setItem(STARTUP_KEY, enabled ? '1' : '0')
  } catch {
    /* ignore */
  }
}

/** Optional GitHub PAT for private Releases / raw.githubusercontent.com. */
export function loadGithubUpdaterToken(): string {
  try {
    return localStorage.getItem(TOKEN_KEY) ?? ''
  } catch {
    return ''
  }
}

export function saveGithubUpdaterToken(token: string): void {
  try {
    if (!token.trim()) localStorage.removeItem(TOKEN_KEY)
    else localStorage.setItem(TOKEN_KEY, token.trim())
  } catch {
    /* ignore */
  }
}
