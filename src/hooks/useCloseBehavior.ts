import { useCallback, useEffect, useState } from 'react'
import {
  CLOSE_BEHAVIOR_CHANGE_EVENT,
  loadCloseBehaviorPref,
  saveCloseBehaviorPref,
  type CloseBehavior,
} from '../lib/closeBehaviorPref'
import { syncDesktopCloseBehavior } from '../lib/closeToTray'
import { isDesktopApp } from '../db/desktopStore'

/** Desktop close preference: background (tray) vs quit. `null` = ask once. */
export function useCloseBehavior(): {
  closeBehavior: CloseBehavior | null
  setCloseBehavior: (behavior: CloseBehavior) => void
} {
  const [closeBehavior, setState] = useState<CloseBehavior | null>(() =>
    typeof window === 'undefined' ? null : loadCloseBehaviorPref(),
  )

  useEffect(() => {
    const onChange = () => setState(loadCloseBehaviorPref())
    window.addEventListener(CLOSE_BEHAVIOR_CHANGE_EVENT, onChange)
    return () => window.removeEventListener(CLOSE_BEHAVIOR_CHANGE_EVENT, onChange)
  }, [])

  useEffect(() => {
    if (!isDesktopApp()) return
    void syncDesktopCloseBehavior(closeBehavior)
  }, [closeBehavior])

  const setCloseBehavior = useCallback((behavior: CloseBehavior) => {
    saveCloseBehaviorPref(behavior)
    setState(behavior)
    if (isDesktopApp()) {
      void syncDesktopCloseBehavior(behavior)
    }
  }, [])

  return { closeBehavior, setCloseBehavior }
}
