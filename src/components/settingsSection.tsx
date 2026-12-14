import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react'
import { useI18n } from '../hooks/useI18n'

export function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

export function sameJson(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}

export function useSectionDraft<T>(saved: T): {
  draft: T
  setDraft: Dispatch<SetStateAction<T>>
  dirty: boolean
  save: (persist: (draft: T) => void) => void
  cancel: () => void
} {
  const savedJson = JSON.stringify(saved)
  const [draft, setDraft] = useState(() => cloneJson(saved))
  const dirty = !sameJson(draft, saved)
  const justSaved = useRef(false)

  useEffect(() => {
    if (justSaved.current) {
      setDraft(cloneJson(saved))
      justSaved.current = false
      return
    }
    if (!dirty) setDraft(cloneJson(saved))
    // Intentionally ignore `dirty` as a dep — only follow external `saved`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedJson])

  return {
    draft,
    setDraft,
    dirty,
    save: (persist) => {
      persist(draft)
      justSaved.current = true
    },
    cancel: () => setDraft(cloneJson(saved)),
  }
}

export function SettingsSectionCard({
  title,
  hint,
  dirty,
  busy,
  onSave,
  onCancel,
  showActions = true,
  hideHeading = false,
  children,
}: {
  title: string
  hint?: string
  dirty?: boolean
  busy?: boolean
  onSave?: () => void
  onCancel?: () => void
  showActions?: boolean
  hideHeading?: boolean
  children: ReactNode
}) {
  const { t } = useI18n()
  return (
    <section className="workspaces-settings-card" aria-label={title}>
      {hideHeading ? null : (
        <h3 className="workspaces-settings-sub">{title}</h3>
      )}
      {hint ? <p className="muted small">{hint}</p> : null}
      {children}
      {showActions ? (
        <div className="settings-section-actions">
          <button
            type="button"
            className="ghost"
            disabled={!dirty || busy}
            onClick={onCancel}
          >
            {t('common.cancel')}
          </button>
          <button
            type="button"
            disabled={!dirty || busy}
            onClick={onSave}
          >
            {t('common.save')}
          </button>
        </div>
      ) : null}
    </section>
  )
}
