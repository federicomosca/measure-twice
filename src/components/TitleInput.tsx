import { useEffect, useRef, type KeyboardEvent } from 'react'

type Props = {
  value: string
  onChange: (value: string) => void
  'aria-label': string
  className?: string
}

/**
 * Editable title that wraps long names (plain <input> cannot wrap).
 * Enter commits focus blur rather than inserting a newline.
 */
export function TitleInput({
  value,
  onChange,
  'aria-label': ariaLabel,
  className,
}: Props) {
  const ref = useRef<HTMLTextAreaElement>(null)

  const syncHeight = () => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.max(el.scrollHeight, 1)}px`
  }

  useEffect(() => {
    syncHeight()
  }, [value])

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      e.currentTarget.blur()
    }
  }

  return (
    <textarea
      ref={ref}
      className={['title-input', className].filter(Boolean).join(' ')}
      rows={1}
      value={value}
      aria-label={ariaLabel}
      onChange={(e) => onChange(e.target.value)}
      onInput={syncHeight}
      onKeyDown={onKeyDown}
    />
  )
}
