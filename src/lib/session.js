import { CHALLENGE_LIVES, MAX_ROUND, categoryName } from '../data/examMeta.js'

export const MODES = {
  practice: { title: '練習', exit: (s) => `/practice/${s.examType}`, resultPath: '/result' },
  retry: { title: '重做錯題', exit: () => '/', resultPath: '/result' },
  challenge: { title: '挑戰', exit: () => '/challenge', resultPath: '/challenge/result', lives: CHALLENGE_LIVES },
  wrong: { title: '錯題重練', exit: () => '/wrong', resultPath: '/result' },
  saved: { title: '收藏練習', exit: () => '/wrong?tab=saved', resultPath: '/result' },
  review: { title: '間隔複習', exit: () => '/review', resultPath: '/result' },
}

export function clampCount(value, fallback = 20) {
  const n = parseInt(value, 10)
  return Number.isFinite(n) && n > 0 ? Math.min(n, MAX_ROUND) : fallback
}

export function createSession({ mode, examType, category = 'all', topic = null, path, questions, now }) {
  return {
    id: `${now.toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    mode,
    examType,
    category,
    topic,
    path,
    questions,
    index: 0,
    answers: {},
    startedAt: now,
    elapsedMs: 0,
  }
}

export function sessionLabel(s) {
  const exam = s.examType ? `${s.examType} ` : ''
  if (s.mode === 'practice') return `${exam} ${categoryName(s.category, s.examType)}`
  return `${exam}${MODES[s.mode].title}`
}

export function tally(s) {
  const list = Object.values(s.answers)
  const correct = list.filter((a) => a.correct).length
  return { answered: list.length, correct, wrong: list.length - correct }
}

/** Index to move to after the current question, or null when the round is over. */
export function nextIndex(s) {
  const lives = MODES[s.mode].lives
  const last = s.questions.length - 1
  if (lives) return tally(s).wrong >= lives || s.index >= last ? null : s.index + 1
  if (s.index < last) return s.index + 1
  const open = s.questions.findIndex((q) => !s.answers[q.id])
  return open === -1 ? null : open
}

export function finishSession(s, now) {
  const t = tally(s)
  const total = s.questions.length
  const byCategory = {}
  for (const q of s.questions) {
    const a = s.answers[q.id]
    if (!a) continue
    const c = (byCategory[q.category] ??= { answered: 0, correct: 0 })
    c.answered++
    if (a.correct) c.correct++
  }
  const lives = MODES[s.mode].lives
  let outcome = t.answered === total ? 'done' : 'quit'
  if (lives && t.wrong >= lives) outcome = 'failed'
  return { ...s, ...t, total, byCategory, outcome, finishedAt: now }
}

export const RECENT_RESULTS = 10

/** Newest first. Results older than the recent list drop their question bodies to bound storage. */
export function pushResult(results, result) {
  return [result, ...results.filter((r) => r.id !== result.id)]
    .slice(0, 30)
    .map((r, i) => (i < RECENT_RESULTS ? r : { ...r, questions: [], answers: {} }))
}
