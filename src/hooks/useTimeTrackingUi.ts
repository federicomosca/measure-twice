import { useCallback, useEffect, useState } from 'react'
import {
  loadTimeTrackingUiPref,
  saveTimeTrackingUiPref,
} from '../lib/timeTrackingUiPref'

const EVENT = 'mtco-time-tracking-ui-change'

export function useTimeTrackingUi(): {
  showTimeTrackingUi: boolean
  setShowTimeTrackingUi: (show: boolean) => void
} {
  const [showTimeTrackingUi, setState] = useState(() =>
    typeof window === 'undefined' ? true : loadTimeTrackingUiPref(),
  )

  useEffect(() => {
    const onChange = () => setState(loadTimeTrackingUiPref())
    window.addEventListener(EVENT, onChange)
    return () => window.removeEventListener(EVENT, onChange)
  }, [])

  const setShowTimeTrackingUi = useCallback((show: boolean) => {
    saveTimeTrackingUiPref(show)
    setState(show)
    window.dispatchEvent(new Event(EVENT))
  }, [])

  return { showTimeTrackingUi, setShowTimeTrackingUi }
}
