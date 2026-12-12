const KEY = 'mtco.sidebarNavStrip.v1'

/** Vertical primary-nav strip inside the sidebar. Default: open (visible). */
export function loadSidebarNavStripOpen(): boolean {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw === '0' || raw === 'false') return false
    if (raw === '1' || raw === 'true') return true
  } catch {
    /* ignore */
  }
  return true
}

export function saveSidebarNavStripOpen(open: boolean): void {
  try {
    localStorage.setItem(KEY, open ? '1' : '0')
  } catch {
    /* ignore */
  }
}
