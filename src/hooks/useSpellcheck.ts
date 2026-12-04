import { useCallback, useEffect, useState } from 'react'
import { loadSpellcheckPref, saveSpellcheckPref } from '../lib/spellcheckPref'

const EVENT = 'mtco-spellcheck-change'

/** Browser spellcheck for note editors — default off. */
export function useSpellcheck(): {
  spellcheck: boolean
  setSpellcheck: (on: boolean) => void
} {
  const [spellcheck, setState] = useState(() =>
    typeof window === 'undefined' ? false : loadSpellcheckPref(),
  )

  useEffect(() => {
    const onChange = () => setState(loadSpellcheckPref())
    window.addEventListener(EVENT, onChange)
    return () => window.removeEventListener(EVENT, onChange)
  }, [])

  const setSpellcheck = useCallback((on: boolean) => {
    saveSpellcheckPref(on)
    setState(on)
    window.dispatchEvent(new Event(EVENT))
  }, [])

  return { spellcheck, setSpellcheck }
}
