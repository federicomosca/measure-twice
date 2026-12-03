/** Sticky preference for UAT follow-up when completing Development items. */

export type UatFollowUpPref = 'ask' | 'always' | 'never'

const KEY = 'mtco.uatFollowUp.v1'

export function loadUatFollowUpPref(): UatFollowUpPref {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw === 'always' || raw === 'never' || raw === 'ask') return raw
  } catch {
    /* ignore */
  }
  return 'ask'
}

export function saveUatFollowUpPref(pref: UatFollowUpPref): void {
  try {
    localStorage.setItem(KEY, pref)
  } catch {
    /* ignore */
  }
}
