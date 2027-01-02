import { useSyncExternalStore } from 'react'
import { EXAM_TYPES, ROUND_SIZES, STORAGE_KEYS } from '../data/examMeta.js'
import { EMPTY_STATS, applyAnswer } from './progress.js'
import { MODES, finishSession, pushResult } from './session.js'

const DEFAULT_SETTINGS = { theme: 'system', examType: '430', count: 20, instant: false, autoRemove: true, shortcuts: true, goal: 20, examDate: '' }

const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v)
const idList = (v) => (Array.isArray(v) ? [...new Set(v.filter((id) => typeof id === 'string'))] : [])
const objectOr = (fallback) => (v) => (isObject(v) ? v : fallback)

const isRound = (v) => isObject(v) && Object.hasOwn(MODES, v.mode) && Array.isArray(v.questions) && isObject(v.answers)

const PARSERS = {
  wrongAnswers: idList,
  bookmarks: idList,
  reviewSchedule: (v) =>
    isObject(v) ? Object.fromEntries(Object.entries(v).filter(([, e]) => isObject(e) && Number.isFinite(e.nextReviewAt))) : {},
  stats: (v) => {
    if (!isObject(v) || !Number.isFinite(v.totalAnswered)) return EMPTY_STATS
    const s = { ...EMPTY_STATS, ...v }
    for (const k of ['byExam', 'byCategory', 'days']) if (!isObject(s[k])) s[k] = {}
    return s
  },
  settings: (v) => {
    const s = { ...DEFAULT_SETTINGS, ...(isObject(v) ? v : {}) }
    if (!Object.hasOwn(EXAM_TYPES, s.examType)) s.examType = DEFAULT_SETTINGS.examType
    if (!ROUND_SIZES.includes(s.count)) s.count = DEFAULT_SETTINGS.count
    if (!(s.goal > 0)) s.goal = DEFAULT_SETTINGS.goal
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s.examDate)) s.examDate = ''
    return s
  },
  history: objectOr({}),
  answers: objectOr({}),
  notes: (v) => (isObject(v) ? Object.fromEntries(Object.entries(v).filter(([, t]) => typeof t === 'string')) : {}),
  reported: idList,
  session: (v) => (isRound(v) && v.questions[v.index] ? v : null),
  results: (v) => (Array.isArray(v) ? v.filter((r) => isRound(r) && isObject(r.byCategory) && r.answered > 0) : []),
}
const NAMES = Object.keys(PARSERS)

function read(name) {
  try {
    return PARSERS[name](JSON.parse(localStorage.getItem(STORAGE_KEYS[name])))
  } catch {
    return PARSERS[name](null)
  }
}

let state = { ...Object.fromEntries(NAMES.map((n) => [n, read(n)])), saveFailed: false }

function write(name, value) {
  try {
    localStorage.setItem(STORAGE_KEYS[name], JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
const listeners = new Set()
const emit = () => listeners.forEach((l) => l())

function set(patch) {
  state = { ...state, ...patch }
  let ok = true
  for (const [name, value] of Object.entries(patch)) {
    if (write(name, value)) continue
    // Out of space: give up cached detail before losing the answer itself.
    const lean = { answers: {}, results: state.results.map((r, i) => (i ? { ...r, questions: [], answers: {} } : r)) }
    state = { ...state, ...lean }
    write('answers', lean.answers)
    write('results', lean.results)
    ok = write(name, state[name]) && ok
  }
  state = { ...state, saveFailed: !ok }
  emit()
}

window.addEventListener('storage', (e) => {
  const name = NAMES.find((n) => STORAGE_KEYS[n] === e.key)
  if (!name) return
  state = { ...state, [name]: read(name) }
  emit()
})

const subscribe = (l) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export const getState = () => state
export const useStore = (select) => useSyncExternalStore(subscribe, () => select(state))

const omit = (obj, ids) => {
  const next = { ...obj }
  for (const id of ids) delete next[id]
  return next
}

export function updateSettings(patch) {
  set({ settings: { ...state.settings, ...patch } })
}

export function startSession(session) {
  set({ session })
}

export function updateSession(patch) {
  if (state.session) set({ session: { ...state.session, ...patch } })
}

export function discardSession() {
  set({ session: null })
}

export function recordAnswer(sessionId, question, result, elapsedMs) {
  const s = state.session
  if (!s || s.id !== sessionId || s.answers[question.id]) return
  set({
    ...applyAnswer(state, question, result, Date.now()),
    session: { ...s, elapsedMs, answers: { ...s.answers, [question.id]: result } },
  })
}

export function completeSession(elapsedMs) {
  const s = state.session
  if (!s) return null
  const result = finishSession({ ...s, elapsedMs: elapsedMs ?? s.elapsedMs }, Date.now())
  set({ session: null, results: result.answered ? pushResult(state.results, result) : state.results })
  return result
}

export function cacheAnswer(id, { correctKey, explanation }) {
  set({ answers: { ...state.answers, [id]: { correctKey, explanation } } })
}

export function toggleBookmark(id, answer) {
  const has = state.bookmarks.includes(id)
  const bookmarks = has ? state.bookmarks.filter((b) => b !== id) : [...state.bookmarks, id]
  if (!has && answer && !state.answers[id]) cacheAnswer(id, answer)
  set({ bookmarks })
}

/** A noted question is bookmarked so the note can be found again. */
export function saveNote(id, text, answer) {
  const note = text.trim().slice(0, 500)
  if (!note) return set({ notes: omit(state.notes, [id]) })
  if (!state.bookmarks.includes(id)) toggleBookmark(id, answer)
  set({ notes: { ...state.notes, [id]: note } })
}

export function markReported(id) {
  if (!state.reported.includes(id)) set({ reported: [...state.reported, id] })
}

export function clearWrong() {
  set({ wrongAnswers: [], reviewSchedule: omit(state.reviewSchedule, state.wrongAnswers) })
}

/** Removes one entry from a list and returns a function that puts it back. */
export function removeFromList(field, id) {
  const at = state[field].indexOf(id)
  set({ [field]: state[field].filter((x) => x !== id) })
  return () => {
    if (state[field].includes(id)) return
    const list = [...state[field]]
    list.splice(at, 0, id)
    set({ [field]: list })
  }
}

/** Drops cached answers for questions that are no longer saved anywhere. */
export function pruneAnswers() {
  const keep = new Set([...state.wrongAnswers, ...state.bookmarks, ...Object.keys(state.reviewSchedule)])
  const stale = Object.keys(state.answers).filter((id) => !keep.has(id))
  if (stale.length) set({ answers: omit(state.answers, stale) })
}

export function clearSchedule() {
  set({ reviewSchedule: {} })
}

/** Drops references to questions that no longer exist in the bank. */
export function forgetQuestions(ids) {
  if (!ids.length) return
  const drop = new Set(ids)
  set({
    wrongAnswers: state.wrongAnswers.filter((id) => !drop.has(id)),
    bookmarks: state.bookmarks.filter((id) => !drop.has(id)),
    reviewSchedule: omit(state.reviewSchedule, ids),
    answers: omit(state.answers, ids),
  })
}

const BACKUP_NAMES = NAMES.filter((n) => n !== 'session')

export function exportBackup() {
  return JSON.stringify({ app: 'macau430', version: 1, data: Object.fromEntries(BACKUP_NAMES.map((n) => [n, state[n]])) })
}

export function parseBackup(text) {
  let parsed
  try {
    parsed = JSON.parse(text)
  } catch {
    parsed = null
  }
  if (parsed?.app !== 'macau430' || !isObject(parsed.data) || !Number.isFinite(parsed.data.stats?.totalAnswered)) {
    throw new Error('這不是本站匯出的備份檔，或檔案已損壞。')
  }
  return Object.fromEntries(BACKUP_NAMES.map((n) => [n, PARSERS[n](parsed.data[n])]))
}

export function importBackup(data) {
  set({ ...data, session: null })
}

export function resetProgress() {
  set(Object.fromEntries(NAMES.filter((n) => n !== 'settings').map((n) => [n, PARSERS[n](null)])))
}
