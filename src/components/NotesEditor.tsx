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

const CHECKBOX_PREFIX_RE = /^\s*\[[ xX]\]\s*/

function closestBlock(node: Node | null, root: HTMLElement): HTMLElement | null {
  let cur: Node | null = node
  while (cur && cur !== root) {
    if (cur.nodeType === Node.ELEMENT_NODE) {
      const el = cur as HTMLElement
      const tag = el.tagName
      if (tag === 'LI' || tag === 'P' || tag === 'DIV' || tag === 'H1' || tag === 'H2' || tag === 'H3') {
        if (root.contains(el)) return el
      }
    }
    cur = cur.parentNode
  }
  return null
}

function ensureCheckboxPrefix(li: HTMLElement) {
  const text = li.textContent ?? ''
  if (CHECKBOX_PREFIX_RE.test(text)) return
  const prefix = document.createTextNode('[ ] ')
  li.insertBefore(prefix, li.firstChild)
  const range = document.createRange()
  range.setStart(prefix, prefix.length)
  range.collapse(true)
  const sel = window.getSelection()
  sel?.removeAllRanges()
  sel?.addRange(range)
}

function insertCheckboxList(root: HTMLElement) {
  document.execCommand('insertUnorderedList')
  const sel = window.getSelection()
  if (!sel || !sel.rangeCount) return
  const li = closestBlock(sel.anchorNode, root)
  if (li && li.tagName === 'LI') ensureCheckboxPrefix(li)
}

function moveBlock(root: HTMLElement, direction: 'up' | 'down'): boolean {
  const sel = window.getSelection()
  if (!sel || !sel.rangeCount || !root.contains(sel.anchorNode)) return false
  const block = closestBlock(sel.anchorNode, root)
  if (!block || !root.contains(block)) return false

  const sibling =
    direction === 'up' ? block.previousElementSibling : block.nextElementSibling
  if (!sibling) return false

  if (direction === 'up') {
    block.parentElement?.insertBefore(block, sibling)
  } else {
    block.parentElement?.insertBefore(sibling, block)
  }

  // Restore caret inside the moved block.
  const range = document.createRange()
  range.selectNodeContents(block)
  range.collapse(true)
  sel.removeAllRanges()
  sel.addRange(range)
  return true
}

/**
 * Note editor with real list formatting (bullets, nested levels).
 * Tab / Shift+Tab indent and outdent list items; stored as markdown.
 * Spellcheck follows Settings (default off).
 * Alt+B checkbox, Alt+U unordered list, Alt+O ordered list,
 * Alt+Up / Alt+Down move the current line/block.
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

    if (e.altKey && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
      const key = e.key.toLowerCase()
      if (key === 'b') {
        e.preventDefault()
        e.stopPropagation()
        const sel = window.getSelection()
        const block =
          sel && sel.rangeCount
            ? closestBlock(sel.anchorNode, ref.current!)
            : null
        const root = ref.current
        if (!root) return
        if (block?.tagName === 'LI') {
          ensureCheckboxPrefix(block)
        } else {
          insertCheckboxList(root)
        }
        emit()
        return
      }
      if (key === 'u') {
        e.preventDefault()
        e.stopPropagation()
        document.execCommand('insertUnorderedList')
        emit()
        return
      }
      if (key === 'o') {
        e.preventDefault()
        e.stopPropagation()
        document.execCommand('insertOrderedList')
        emit()
        return
      }
      if (key === 'arrowup' || key === 'arrowdown') {
        e.preventDefault()
        e.stopPropagation()
        const el = ref.current
        if (!el) return
        if (moveBlock(el, key === 'arrowup' ? 'up' : 'down')) emit()
        return
      }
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
