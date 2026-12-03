import { useEffect, useRef, useState } from 'react'

type Props = {
  title: string
  label: string
  placeholder?: string
  confirmLabel?: string
  /** Prefill (e.g. note title = creation timestamp). */
  initialValue?: string
  /** When true, empty input still submits initialValue/placeholder default. */
  allowEmptyUseInitial?: boolean
  onConfirm: (value: string) => void
  onCancel: () => void
}

export function CreateDialog({
  title,
  label,
  placeholder,
  confirmLabel = 'Create',
  initialValue = '',
  allowEmptyUseInitial = false,
  onConfirm,
  onCancel,
}: Props) {
  const [value, setValue] = useState(initialValue)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [])

  const submit = () => {
    const trimmed = value.trim()
    if (trimmed) {
      onConfirm(trimmed)
      return
    }
    if (allowEmptyUseInitial && initialValue.trim()) {
      onConfirm(initialValue.trim())
    }
  }

  return (
    <div className="modal-backdrop" role="presentation" onClick={onCancel}>
      <form
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-dialog-title"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <h2 id="create-dialog-title">{title}</h2>
        <label>
          <span>{label}</span>
          <input
            ref={inputRef}
            value={value}
            placeholder={placeholder}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onCancel()
            }}
          />
        </label>
        <div className="modal-actions">
          <button type="button" className="ghost" onClick={onCancel}>
            Cancel
          </button>
          <button
            type="submit"
            disabled={!value.trim() && !(allowEmptyUseInitial && initialValue.trim())}
          >
            {confirmLabel}
          </button>
        </div>
      </form>
    </div>
  )
}
