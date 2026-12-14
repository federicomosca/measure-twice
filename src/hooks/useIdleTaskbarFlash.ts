import { useCallback, useEffect, useState } from 'react'
import {
  IDLE_TASKBAR_FLASH_CHANGE_EVENT,
  loadIdleTaskbarFlashPref,
  saveIdleTaskbarFlashPref,
} from '../lib/idleTaskbarFlashPref'

/** App Settings toggle: 23-minute idle taskbar flash. */
export function useIdleTaskbarFlash(): {
  idleTaskbarFlash: boolean
  setIdleTaskbarFlash: (on: boolean) => void
} {
  const [idleTaskbarFlash, setState] = useState(() =>
    typeof window === 'undefined' ? true : loadIdleTaskbarFlashPref(),
  )

  useEffect(() => {
    const onChange = () => setState(loadIdleTaskbarFlashPref())
    window.addEventListener(IDLE_TASKBAR_FLASH_CHANGE_EVENT, onChange)
    return () =>
      window.removeEventListener(IDLE_TASKBAR_FLASH_CHANGE_EVENT, onChange)
  }, [])

  const setIdleTaskbarFlash = useCallback((on: boolean) => {
    saveIdleTaskbarFlashPref(on)
    setState(on)
    window.dispatchEvent(new Event(IDLE_TASKBAR_FLASH_CHANGE_EVENT))
  }, [])

  return { idleTaskbarFlash, setIdleTaskbarFlash }
}
