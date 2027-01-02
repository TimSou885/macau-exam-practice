import { useSyncExternalStore } from 'react'
import { STORAGE_KEYS } from '../data/examMeta.js'
import { EMPTY_STATS, applyAnswer } from './progress.js'
import { finishSession, pushResult } from './session.js'

const DEFAULT_SETTINGS = { theme: 'system', examType: '430', count: 20, instant: false, autoRemove: true, shortcuts: true }

const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v)
const idList = (v) => (Array.isArray(v) ? [...new Set(v.filter((id) => typeof id === 'string'))] : [])
const objectOr = (fallback) => (v) => (isObject(v) ? v : fallback)

const PARSERS = {
  wrongAnswers: idList,
  bookmarks: idList,
  reviewSchedule: (v) =>
    isObject(v) ? Object.fromEntries(Object.entries(v).filter(([, e]) => isObject(e) && Number.isFinite(e.nextReviewAt))) : {},
  stats: (v) => (isObject(v) && Number.isFinite(v.totalAnswered) ? { ...EMPTY_STATS, ...v } : EMPTY_STATS),
  settings: (v) => ({ ...DEFAULT_SETTINGS, ...(isObject(v) ? v : {}) }),
  history: objectOr({}),
  answers: objectOr({}),
  session: (v) => (isObject(v) && Array.isArray(v.questions) && v.questions.length ? v : null),
  results: (v) => (Array.isArray(v) ? v.filter(isObject) : []),
}
const NAMES = Object.keys(PARSERS)

function read(name) {
  try {
    return PARSERS[name](JSON.parse(localStorage.getItem(STORAGE_KEYS[name])))
  } catch {
    return PARSERS[name](null)
  }
}

function write(name, value) {
  try {
    localStorage.setItem(STORAGE_KEYS[name], JSON.stringify(value))
  } catch (e) {
    console.warn('localStorage save failed', e)
  }
}

let state = Object.fromEntries(NAMES.map((n) => [n, read(n)]))
const listeners = new Set()
const emit = () => listeners.forEach((l) => l())

function set(patch) {
  state = { ...state, ...patch }
  for (const [name, value] of Object.entries(patch)) write(name, value)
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
