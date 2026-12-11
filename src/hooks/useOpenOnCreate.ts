import { useCallback, useEffect, useState } from 'react'
import {
  loadOpenOnCreatePref,
  saveOpenOnCreatePref,
} from '../lib/openOnCreatePref'

const EVENT = 'mtco-open-on-create-change'

/** Open newly created records immediately — default on. */
export function useOpenOnCreate(): {
  openOnCreate: boolean
  setOpenOnCreate: (on: boolean) => void
} {
  const [openOnCreate, setState] = useState(() =>
    typeof window === 'undefined' ? true : loadOpenOnCreatePref(),
  )

  useEffect(() => {
    const onChange = () => setState(loadOpenOnCreatePref())
    window.addEventListener(EVENT, onChange)
    return () => window.removeEventListener(EVENT, onChange)
  }, [])

  const setOpenOnCreate = useCallback((on: boolean) => {
    saveOpenOnCreatePref(on)
    setState(on)
    window.dispatchEvent(new Event(EVENT))
  }, [])

  return { openOnCreate, setOpenOnCreate }
}
