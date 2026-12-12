import { useEffect, useRef } from 'react'

type Props = {
  onBackground: () => void
  onQuit: () => void
  onCancel: () => void
}

/** First window-close prompt: keep in tray vs quit fully. */
export function CloseBehaviorDialog({
  onBackground,
  onQuit,
  onCancel,
}: Props) {
  const backgroundRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    backgroundRef.current?.focus()
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])

  return (
    <div className="modal-backdrop" role="presentation" onClick={onCancel}>
      <div
        className="modal"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="close-behavior-title"
        aria-describedby="close-behavior-body"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="close-behavior-title">Keep running in the background?</h2>
        <p id="close-behavior-body" className="confirm-message">
          Closing the window can hide Measure Twice to the system tray, or quit
          the app completely. Your choice is remembered — change it anytime in
          Settings.
        </p>
        <div className="modal-actions">
          <button type="button" className="ghost" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="ghost" onClick={onQuit}>
            Quit
          </button>
          <button
            ref={backgroundRef}
            type="button"
            onClick={onBackground}
          >
            Keep in background
          </button>
        </div>
      </div>
    </div>
  )
}
