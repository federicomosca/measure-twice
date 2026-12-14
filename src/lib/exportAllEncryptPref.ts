const KEY = 'mtco.exportAllEncrypt.v1'

/**
 * App Settings: encrypt plaintext dumps when using Export all vaults.
 * Default off — per-vault encryption stays in Vault settings.
 */
export function loadExportAllEncryptPref(): boolean {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw === '1' || raw === 'true') return true
    if (raw === '0' || raw === 'false') return false
  } catch {
    /* ignore */
  }
  return false
}

export function saveExportAllEncryptPref(enabled: boolean): void {
  try {
    localStorage.setItem(KEY, enabled ? '1' : '0')
  } catch {
    /* ignore */
  }
}
