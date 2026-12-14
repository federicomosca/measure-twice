import { useCallback, useEffect, useState } from 'react'
import { syncDesktopOpenAtLogin } from '../lib/openAtLogin'
import {
  OPEN_AT_LOGIN_CHANGE_EVENT,
  loadOpenAtLoginPref,
  saveOpenAtLoginPref,
} from '../lib/openAtLoginPref'

/** App Settings toggle: open at Windows login (desktop). */
export function useOpenAtLogin(): {
  openAtLogin: boolean
  setOpenAtLogin: (on: boolean) => void
} {
  const [openAtLogin, setState] = useState(() =>
    typeof window === 'undefined' ? false : loadOpenAtLoginPref(),
  )

  useEffect(() => {
    const onChange = () => setState(loadOpenAtLoginPref())
    window.addEventListener(OPEN_AT_LOGIN_CHANGE_EVENT, onChange)
    return () =>
      window.removeEventListener(OPEN_AT_LOGIN_CHANGE_EVENT, onChange)
  }, [])

  const setOpenAtLogin = useCallback((on: boolean) => {
    saveOpenAtLoginPref(on)
    setState(on)
    window.dispatchEvent(new Event(OPEN_AT_LOGIN_CHANGE_EVENT))
    void syncDesktopOpenAtLogin(on)
  }, [])

  return { openAtLogin, setOpenAtLogin }
}
