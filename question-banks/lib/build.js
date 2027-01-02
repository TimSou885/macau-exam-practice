// Shared builders for generated and hand-written question banks.

const KEYS = ['A', 'B', 'C', 'D']
const PINNED_LAST = /^(以上|上述|無法|不能確定|不能判斷|資料不足|兩者|三者|皆)/

function hash(text) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function createRng(seed) {
  let a = hash(String(seed))
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1))
  const pick = (list) => list[int(0, list.length - 1)]
  const shuffle = (list) => {
    const out = [...list]
    for (let i = out.length - 1; i > 0; i--) {
      const j = int(0, i)
      ;[out[i], out[j]] = [out[j], out[i]]
    }
    return out
  }
  return { next, int, pick, shuffle, sample: (list, n) => shuffle(list).slice(0, n) }
}

/** Table block. kind: 'table' | 'bar' | 'line' | 'pie'. Charts read labels from column 0. */
export function table(header, rows, kind = 'table') {
  const line = (cells) => `| ${cells.join(' | ')} |`
  const body = [header, ...rows].map(line).join('\n')
  return kind === 'table' ? body : `[[${kind}]]\n${body}`
}

export function fmt(n) {
  return String(Math.round(n * 100) / 100)
}

export function gcd(a, b) {
  return b === 0 ? Math.abs(a) : gcd(b, a % b)
}

export function frac(n, d) {
  const g = gcd(n, d)
  return d / g === 1 ? String(n / g) : `${n / g}/${d / g}`
}

function arrange(answer, wrong, slot, rng) {
  const pinned = [answer, ...wrong].filter((t) => PINNED_LAST.test(t))
  const free = rng.shuffle(wrong.filter((t) => !PINNED_LAST.test(t)))
  if (pinned.includes(answer)) return [...free, ...pinned.filter((t) => t !== answer), answer]
  const at = Math.min(slot, free.length)
  free.splice(at, 0, answer)
  return [...free, ...pinned]
}

function toQuestion({ examType, category, topic, n, item, slot, rng }) {
  const id = `${examType}-${category}-${topic}-${n}`
  const answer = String(item.answer).trim()
  const wrong = [...new Set(item.wrong.map((w) => String(w).trim()))].filter((w) => w && w !== answer)
  if (wrong.length < 3) return null
  const texts = arrange(answer, wrong.slice(0, 3), slot, rng)
  return {
    id,
    examType,
    category,
    question: item.question.trim(),
    options: texts.map((text, i) => ({ key: KEYS[i], text })),
    correctKey: KEYS[texts.indexOf(answer)],
    explanation: item.explanation.trim(),
  }
}

/**
 * topics: { slug: (rng, examType) => ({ question, answer, wrong: [...], explanation }) | null }
 * Returning null (or fewer than 3 distinct distractors) retries with fresh numbers.
 */
export function generateBank({ examType, category, perTopic, topics }) {
  const rng = createRng(`${examType}-${category}`)
  const seen = new Set()
  const out = []
  let slots = []
  for (const [topic, make] of Object.entries(topics)) {
    let made = 0
    for (let tries = 0; made < perTopic && tries < perTopic * 400; tries++) {
      const item = make(rng, examType)
      if (!item || seen.has(item.question.trim())) continue
      if (!slots.length) slots = rng.shuffle([0, 1, 2, 3])
      const q = toQuestion({ examType, category, topic, n: made + 1, item, slot: slots[0], rng })
      if (!q) continue
      slots.shift()
      seen.add(q.question)
      out.push(q)
      made++
    }
    if (made < perTopic) throw new Error(`${examType}-${category}-${topic}: only ${made}/${perTopic} unique questions`)
  }
  return out
}

/** topics: { slug: [[question, answer, [wrong1, wrong2, wrong3], explanation], ...] } */
export function fixedBank({ examType, category, topics }) {
  const rng = createRng(`${examType}-${category}-fixed`)
  const out = []
  let slots = []
  for (const [topic, items] of Object.entries(topics)) {
    items.forEach(([question, answer, wrong, explanation], i) => {
      if (!slots.length) slots = rng.shuffle([0, 1, 2, 3])
      const item = { question, answer, wrong, explanation }
      const q = toQuestion({ examType, category, topic, n: i + 1, item, slot: slots.shift(), rng })
      if (!q) throw new Error(`${examType}-${category}-${topic}-${i + 1}: needs 3 distinct distractors`)
      out.push(q)
    })
  }
  return out
}
