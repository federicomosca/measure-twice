import { useCallback, useEffect, useState } from 'react'
import {
  loadOfficeArrivalPromptPref,
  saveOfficeArrivalPromptPref,
} from '../lib/officeArrivalPref'

const EVENT = 'mtco-office-arrival-prompt-change'

export function useOfficeArrivalPrompt(): {
  officeArrivalPrompt: boolean
  setOfficeArrivalPrompt: (on: boolean) => void
} {
  const [officeArrivalPrompt, setState] = useState(() =>
    typeof window === 'undefined' ? false : loadOfficeArrivalPromptPref(),
  )

  useEffect(() => {
    const onChange = () => setState(loadOfficeArrivalPromptPref())
    window.addEventListener(EVENT, onChange)
    return () => window.removeEventListener(EVENT, onChange)
  }, [])

  const setOfficeArrivalPrompt = useCallback((on: boolean) => {
    saveOfficeArrivalPromptPref(on)
    setState(on)
    window.dispatchEvent(new Event(EVENT))
  }, [])

  return { officeArrivalPrompt, setOfficeArrivalPrompt }
}
