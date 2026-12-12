export type AppLanguage = 'en' | 'it'

const KEY = 'mtco.language.v1'

/**
 * UI language. Default Italian when unset (first run / missing pref).
 * Entity/code ids stay English; user-visible strings go through i18n.
 */
export function loadLanguagePref(): AppLanguage {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw === 'en' || raw === 'it') return raw
  } catch {
    /* ignore */
  }
  return 'it'
}

export function saveLanguagePref(lang: AppLanguage): void {
  try {
    localStorage.setItem(KEY, lang)
  } catch {
    /* ignore */
  }
}
