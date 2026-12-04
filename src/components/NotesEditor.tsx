import { useEffect, useRef, type KeyboardEvent } from 'react'
import { useSpellcheck } from '../hooks/useSpellcheck'
import { notesHtmlToMarkdown, notesMarkdownToHtml } from '../lib/notesFormat'

type Props = {
  value: string
  onChange: (next: string) => void
  placeholder?: string
  rows?: number
  'aria-label'?: string
  autoFocus?: boolean
}

/**
 * Note editor with real list formatting (bullets, nested levels).
 * Tab / Shift+Tab indent and outdent list items; stored as markdown.
 * Spellcheck follows Settings (default off).
 */
export function NotesEditor({
  value,
  onChange,
  placeholder = 'Note…',
  rows = 8,
  'aria-label': ariaLabel = 'Note',
  autoFocus = false,
}: Props) {
  const { spellcheck } = useSpellcheck()
  const ref = useRef<HTMLDivElement>(null)
  const lastEmitted = useRef(value)
  const focused = useRef(false)

  useEffect(() => {
    const el = ref.current
    if (!el || focused.current) return
    if (value === lastEmitted.current) return
    el.innerHTML = notesMarkdownToHtml(value)
    lastEmitted.current = value
  }, [value])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.innerHTML = notesMarkdownToHtml(value)
    lastEmitted.current = value
    if (autoFocus) {
      el.focus()
      focused.current = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const emit = () => {
    const el = ref.current
    if (!el) return
    const md = notesHtmlToMarkdown(el)
    lastEmitted.current = md
    if (md !== value) onChange(md)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
      // Select only this editor’s contents — not the whole page.
      e.preventDefault()
      e.stopPropagation()
      const el = ref.current
      if (!el) return
      const range = document.createRange()
      range.selectNodeContents(el)
      const sel = window.getSelection()
      sel?.removeAllRanges()
      sel?.addRange(range)
      return
    }
    if (e.key !== 'Tab') return
    e.preventDefault()
    const cmd = e.shiftKey ? 'outdent' : 'indent'
    // Legacy execCommand is still the most reliable built-in list indent.
    document.execCommand(cmd)
    emit()
  }

  const minHeight = `${Math.max(rows, 3) * 1.45}rem`

  return (
    <div
      ref={ref}
      className="notes-editor"
      contentEditable
      role="textbox"
      aria-multiline="true"
      aria-label={ariaLabel}
      data-placeholder={placeholder}
      spellCheck={spellcheck}
      style={{ minHeight }}
      onFocus={() => {
        focused.current = true
      }}
      onBlur={() => {
        focused.current = false
        emit()
      }}
      onInput={emit}
      onKeyDown={onKeyDown}
      suppressContentEditableWarning
    />
  )
}
