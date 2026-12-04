import { useEffect, useRef, useState } from 'react'

type AccountOption = { id: string; name: string }

type Props = {
  title: string
  label: string
  placeholder?: string
  confirmLabel?: string
  /** Prefill (e.g. note title = creation timestamp). */
  initialValue?: string
  /** When true, empty input still submits initialValue/placeholder default. */
  allowEmptyUseInitial?: boolean
  /** Optional account picker (new project from sidebar). */
  accountOptions?: AccountOption[]
  initialAccountId?: string
  onConfirm: (value: string, accountId?: string) => void
  onCancel: () => void
}

export function CreateDialog({
  title,
  label,
  placeholder,
  confirmLabel = 'Create',
  initialValue = '',
  allowEmptyUseInitial = false,
  accountOptions,
  initialAccountId = '',
  onConfirm,
  onCancel,
}: Props) {
  const [value, setValue] = useState(initialValue)
  const [accountId, setAccountId] = useState(
    initialAccountId || accountOptions?.[0]?.id || '',
  )
  const inputRef = useRef<HTMLInputElement>(null)
  const needsAccount = Boolean(accountOptions && accountOptions.length > 0)

  useEffect(() => {
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [])

  const nameOk =
    Boolean(value.trim()) ||
    (allowEmptyUseInitial && Boolean(initialValue.trim()))
  const accountOk = !needsAccount || Boolean(accountId)
  const canSubmit = nameOk && accountOk

  const submit = () => {
    if (!canSubmit) return
    const trimmed = value.trim()
    const name =
      trimmed ||
      (allowEmptyUseInitial ? initialValue.trim() : '')
    if (!name) return
    onConfirm(name, needsAccount ? accountId : undefined)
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
        {needsAccount ? (
          <label>
            <span>Account</span>
            <select
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
            >
              {accountOptions!.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
        ) : null}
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
          <button type="submit" disabled={!canSubmit}>
            {confirmLabel}
          </button>
        </div>
      </form>
    </div>
  )
}
