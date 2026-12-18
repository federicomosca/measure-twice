/** Minimal markdown ↔ HTML for note lists and headings (Obsidian-like). */

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function unescapeHtml(s: string): string {
  return s
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
}

const LIST_RE = /^(\s*)([-*]|\d+\.)\s+(.*)$/

/** Typed markdown list prefix on a whole paragraph (`- item` / `1. item`). */
export function matchMarkdownListPrefix(text: string): {
  ordered: boolean
  rest: string
} | null {
  const t = text.replace(/\u00a0/g, ' ')
  const m = t.match(/^(\s*)([-*]|\d+\.)(?:\s+(.*))?$/)
  if (!m) return null
  return {
    ordered: /^\d+\.$/.test(m[2]),
    rest: (m[3] ?? '').replace(/\s+$/, ''),
  }
}
const HEADING_RE = /^(#{1,3})\s+(.*)$/
/** GFM / Obsidian task marker at start of list item text. */
const TASK_RE = /^\[([ xX])\]\s*(.*)$/

type Block =
  | { type: 'p'; text: string }
  | { type: 'h'; level: 1 | 2 | 3; text: string }
  | { type: 'li'; indent: number; ordered: boolean; text: string }

function parseBlocks(md: string): Block[] {
  const lines = md.replace(/\r\n/g, '\n').split('\n')
  const blocks: Block[] = []
  let para: string[] = []

  const flushPara = () => {
    if (para.length === 0) return
    blocks.push({ type: 'p', text: para.join('\n') })
    para = []
  }

  for (const line of lines) {
    if (line.trim() === '') {
      flushPara()
      continue
    }
    const heading = line.match(HEADING_RE)
    if (heading) {
      flushPara()
      const level = heading[1].length as 1 | 2 | 3
      blocks.push({ type: 'h', level, text: heading[2] })
      continue
    }
    const m = line.match(LIST_RE)
    if (m) {
      flushPara()
      const indent = Math.floor((m[1].replace(/\t/g, '  ').length) / 2)
      const ordered = /^\d+\./.test(m[2])
      blocks.push({ type: 'li', indent, ordered, text: m[3] })
    } else {
      para.push(line)
    }
  }
  flushPara()
  return blocks
}

function parseTaskText(text: string): { checked: boolean | null; text: string } {
  const m = text.match(TASK_RE)
  if (!m) return { checked: null, text }
  return { checked: m[1].toLowerCase() === 'x', text: m[2] }
}

function renderListHtml(
  items: Array<{ indent: number; ordered: boolean; text: string }>,
  start: number,
  baseIndent: number,
): { html: string; next: number } {
  const ordered = items[start].ordered
  const tag = ordered ? 'ol' : 'ul'
  let html = `<${tag}>`
  let i = start
  while (i < items.length && items[i].indent === baseIndent && items[i].ordered === ordered) {
    const { checked, text } = parseTaskText(items[i].text)
    const isTask = checked !== null
    const attrs = isTask
      ? ` class="task-list-item" data-checked="${checked ? 'true' : 'false'}"`
      : ''
    const checkbox = isTask
      ? `<input type="checkbox" class="task-list-item-checkbox" contenteditable="false"${
          checked ? ' checked' : ''
        }>`
      : ''
    html += `<li${attrs}>${checkbox}${escapeHtml(text)}`
    i += 1
    if (i < items.length && items[i].indent > baseIndent) {
      const nested = renderListHtml(items, i, items[i].indent)
      html += nested.html
      i = nested.next
    }
    html += '</li>'
  }
  html += `</${tag}>`
  return { html, next: i }
}

/** Convert note markdown (with `-` lists and `#` headings) to editable HTML. */
export function notesMarkdownToHtml(md: string): string {
  if (!md.trim()) return '<p><br></p>'
  const blocks = parseBlocks(md)
  const parts: string[] = []
  let i = 0
  while (i < blocks.length) {
    const b = blocks[i]
    if (b.type === 'p') {
      const paras = b.text.split('\n')
      for (const p of paras) parts.push(`<p>${escapeHtml(p) || '<br>'}</p>`)
      i += 1
      continue
    }
    if (b.type === 'h') {
      parts.push(`<h${b.level}>${escapeHtml(b.text) || '<br>'}</h${b.level}>`)
      i += 1
      continue
    }
    const listItems: Array<{ indent: number; ordered: boolean; text: string }> = []
    while (i < blocks.length && blocks[i].type === 'li') {
      const li = blocks[i] as Extract<Block, { type: 'li' }>
      listItems.push(li)
      i += 1
    }
    if (listItems.length) {
      const rendered = renderListHtml(listItems, 0, listItems[0].indent)
      parts.push(rendered.html)
    }
  }
  return parts.join('') || '<p><br></p>'
}

function headingLevel(tag: string): 1 | 2 | 3 | 0 {
  if (tag === 'h1') return 1
  if (tag === 'h2') return 2
  if (tag === 'h3') return 3
  return 0
}

function taskMarkerFromLi(li: HTMLElement): string {
  const input = Array.from(li.childNodes).find(
    (n) =>
      n.nodeType === Node.ELEMENT_NODE &&
      (n as HTMLElement).tagName === 'INPUT' &&
      (n as HTMLInputElement).type === 'checkbox',
  ) as HTMLInputElement | undefined
  if (input) return input.checked ? '[x] ' : '[ ] '
  if (li.classList.contains('task-list-item') || li.dataset.checked != null) {
    return li.dataset.checked === 'true' ? '[x] ' : '[ ] '
  }
  return ''
}

function serializeNode(node: Node, indent: number): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return unescapeHtml(node.textContent ?? '')
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return ''
  const el = node as HTMLElement
  const tag = el.tagName.toLowerCase()

  if (tag === 'br') return '\n'
  if (tag === 'input') return ''

  const level = headingLevel(tag)
  if (level) {
    const inner = Array.from(el.childNodes)
      .map((c) => serializeNode(c, indent))
      .join('')
      .replace(/\n+/g, ' ')
      .trim()
    return `${'#'.repeat(level)} ${inner}\n\n`
  }

  if (tag === 'p' || tag === 'div') {
    const inner = Array.from(el.childNodes)
      .map((c) => serializeNode(c, indent))
      .join('')
      .replace(/\n+$/, '')
    return `${inner}\n\n`
  }

  if (tag === 'ul' || tag === 'ol') {
    const ordered = tag === 'ol'
    let out = ''
    let idx = 1
    for (const child of Array.from(el.children)) {
      if (child.tagName.toLowerCase() !== 'li') continue
      const li = child as HTMLElement
      const nestedLists = Array.from(li.children).filter((c) => {
        const t = c.tagName.toLowerCase()
        return t === 'ul' || t === 'ol'
      })
      const textParts: string[] = []
      for (const c of Array.from(li.childNodes)) {
        if (
          c.nodeType === Node.ELEMENT_NODE &&
          ['UL', 'OL', 'INPUT'].includes((c as HTMLElement).tagName)
        ) {
          continue
        }
        textParts.push(serializeNode(c, indent))
      }
      const rawText = textParts.join('').replace(/\n+/g, ' ').trim()
      // Drop leftover literal markers if the HTML already has a real checkbox.
      const text =
        TASK_RE.test(rawText) && taskMarkerFromLi(li)
          ? (rawText.match(TASK_RE)?.[2] ?? rawText)
          : rawText
      const marker = ordered ? `${idx}.` : '-'
      const task = taskMarkerFromLi(li)
      out += `${'  '.repeat(indent)}${marker} ${task}${text}\n`
      idx += 1
      for (const nested of nestedLists) {
        out += serializeNode(nested, indent + 1)
      }
    }
    return out + (indent === 0 ? '\n' : '')
  }

  if (tag === 'li') {
    // Handled by ul/ol
    return Array.from(el.childNodes)
      .map((c) => serializeNode(c, indent))
      .join('')
  }

  if (tag === 'strong' || tag === 'b') {
    return `**${Array.from(el.childNodes)
      .map((c) => serializeNode(c, indent))
      .join('')}**`
  }
  if (tag === 'em' || tag === 'i') {
    return `*${Array.from(el.childNodes)
      .map((c) => serializeNode(c, indent))
      .join('')}*`
  }

  return Array.from(el.childNodes)
    .map((c) => serializeNode(c, indent))
    .join('')
}

/** Serialize editable HTML back to markdown notes. */
export function notesHtmlToMarkdown(root: HTMLElement): string {
  const md = Array.from(root.childNodes)
    .map((c) => serializeNode(c, 0))
    .join('')
    .replace(/\n{3,}/g, '\n\n')
    .trimEnd()
  return md === '' ? '' : `${md.replace(/\n+$/, '')}\n`.replace(/\n$/, '') === '' ? md : md.trimEnd()
}
