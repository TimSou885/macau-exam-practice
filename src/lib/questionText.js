// Question stems are plain text. Lines wrapped in "|" form a table, optionally
// preceded by a [[bar]], [[line]] or [[pie]] marker. A blank line separates a
// reading passage from the question that follows it.

const MARKER = /^\[\[(bar|line|pie)\]\]$/
const isRow = (line) => line.length > 1 && line.startsWith('|') && line.endsWith('|')
const cells = (line) => line.slice(1, -1).split('|').map((c) => c.trim())

export function parseQuestion(text) {
  const lines = text.split('\n').map((l) => l.trim())
  const blocks = []
  let prose = []
  const flush = () => {
    if (prose.length) blocks.push({ type: 'text', text: prose.join('\n') })
    prose = []
  }
  for (let i = 0; i < lines.length; i++) {
    const marker = lines[i].match(MARKER)
    if (marker && isRow(lines[i + 1] ?? '')) {
      flush()
      i = readTable(lines, i + 1, marker[1], blocks)
    } else if (isRow(lines[i])) {
      flush()
      i = readTable(lines, i, 'table', blocks)
    } else if (lines[i] === '') {
      flush()
    } else {
      prose.push(lines[i])
    }
  }
  flush()
  return blocks
}

function readTable(lines, start, kind, blocks) {
  const rows = []
  let i = start
  for (; i < lines.length && isRow(lines[i]); i++) rows.push(cells(lines[i]))
  const prev = blocks[blocks.length - 1]
  let caption = null
  if (prev?.type === 'text') {
    const parts = prev.text.split('\n')
    caption = parts.pop()
    if (parts.length) prev.text = parts.join('\n')
    else blocks.pop()
  }
  blocks.push({ type: 'data', kind, caption, header: rows[0], rows: rows.slice(1) })
  return i - 1
}

const clip = (s, n) => (s.length > n ? `${s.slice(0, n)}…` : s)

/** Short summary for lists. Shared stems get their passage or caption in front. */
export function questionSummary(text) {
  const blocks = parseQuestion(text)
  const last = blocks[blocks.length - 1]
  const stem = last.type === 'text' ? last.text.replace(/\n/g, ' ') : text
  const first = blocks[0]
  if (blocks.length === 1) return stem
  const context = first.type === 'data' ? (first.caption ?? '') : first.text.replace(/\n/g, ' ')
  return context ? `${clip(context, 22)}｜${stem}` : stem
}
