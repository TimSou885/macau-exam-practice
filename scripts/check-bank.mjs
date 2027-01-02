// Quality gate for the question bank. Usage: node scripts/check-bank.mjs [path/to/index.js]
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseQuestion } from '../src/lib/questionText.js'

const entry = process.argv[2] ? pathToFileURL(resolve(process.argv[2])) : new URL('../question-banks/index.js', import.meta.url)
const questions = (await import(entry)).getAllQuestionsForSeed()

const CATEGORIES = ['law', 'math', 'chart', 'logic', 'reading']
const MAX_KEY_SHARE = 0.35
const errors = []
const fail = (q, msg) => errors.push(`${q.id}: ${msg}`)
const norm = (s) => s.replace(/[\s，。？?、,.]/g, '')

const ids = new Set()
const stems = { 430: new Map(), 260: new Map() }

for (const q of questions) {
  if (ids.has(q.id)) fail(q, 'duplicate id')
  ids.add(q.id)
  if (!CATEGORIES.includes(q.category)) fail(q, `unknown category ${q.category}`)
  if (!q.examTypes.every((t) => t in stems)) fail(q, `bad exam types ${q.examTypes}`)
  const texts = q.options.map((o) => String(o.text).trim())
  if (texts.length !== 4) fail(q, `${texts.length} options`)
  if (new Set(texts).size !== texts.length) fail(q, 'duplicate options')
  if (texts.some((t) => !t)) fail(q, 'empty option')
  if (!q.options.some((o) => o.key === q.correctKey)) fail(q, 'correctKey matches no option')
  if (!q.explanation?.trim()) fail(q, 'missing explanation')
  const all = [q.question, q.explanation, ...texts].join(' ')
  if (/undefined|NaN|Infinity|\[object|\d\.\d*(?:00000|99999)\d/.test(all)) fail(q, 'malformed value in text')

  for (const exam of q.examTypes) {
    const key = norm(q.question)
    const prev = stems[exam]?.get(key)
    if (prev && !(prev.startsWith('430-law-official') && q.id.startsWith('430-law-official'))) {
      fail(q, `same stem as ${prev}`)
    }
    stems[exam]?.set(key, q.id)
  }

  for (const b of parseQuestion(q.question)) {
    if (b.type !== 'data') continue
    if (!b.rows.length || b.rows.some((r) => r.length !== b.header.length)) fail(q, 'ragged table')
    if (b.kind !== 'table' && b.rows.some((r) => r.slice(1).some((c) => !Number.isFinite(Number(c))))) {
      fail(q, 'non-numeric chart value')
    }
  }
}

const rows = []
for (const exam of Object.keys(stems)) {
  for (const category of CATEGORIES) {
    const list = questions.filter((q) => q.category === category && q.examTypes.includes(exam))
    const share = Math.max(...['A', 'B', 'C', 'D'].map((k) => list.filter((q) => q.correctKey === k).length)) / list.length
    const unique = new Set(list.map((q) => norm(q.question))).size
    rows.push({ exam, category, total: list.length, unique, topKeyShare: `${Math.round(share * 100)}%` })
    if (list.length < 50) errors.push(`${exam}/${category}: only ${list.length} questions`)
    if (share > MAX_KEY_SHARE) errors.push(`${exam}/${category}: one answer key covers ${Math.round(share * 100)}%`)
  }
}

console.table(rows)
if (errors.length) {
  console.error(errors.slice(0, 40).join('\n'))
  console.error(`${errors.length} problem(s) in ${questions.length} questions`)
  process.exit(1)
}
console.log(`OK: ${questions.length} questions`)
