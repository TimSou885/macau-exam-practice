import { REVIEW_INTERVAL_DAYS } from '../data/examMeta.js'

export const EMPTY_STATS = { totalAnswered: 0, totalCorrect: 0, byExam: {}, byCategory: {}, days: {} }

export function dayKey(time) {
  const d = new Date(time)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function addDays(time, days) {
  const d = new Date(time)
  d.setDate(d.getDate() + days)
  return d.getTime()
}

export function daysUntil(time, now) {
  const start = (t) => new Date(t).setHours(0, 0, 0, 0)
  return Math.round((start(time) - start(now)) / 86400000)
}

const bump = (entry, correct) => ({
  answered: (entry?.answered ?? 0) + 1,
  correct: (entry?.correct ?? 0) + (correct ? 1 : 0),
})

export const percent = (correct, total) => (total > 0 ? Math.round((correct / total) * 100) : 0)

function addToStats(stats, { examType, category }, correct, now) {
  const byCategory = stats.byCategory ?? {}
  const days = stats.days ?? {}
  const today = dayKey(now)
  const recentDays = Object.fromEntries(Object.entries(days).slice(-120))
  return {
    totalAnswered: stats.totalAnswered + 1,
    totalCorrect: stats.totalCorrect + (correct ? 1 : 0),
    byExam: { ...stats.byExam, [examType]: bump(stats.byExam?.[examType], correct) },
    byCategory: {
      ...byCategory,
      [examType]: { ...byCategory[examType], [category]: bump(byCategory[examType]?.[category], correct) },
    },
    days: { ...recentDays, [today]: (days[today] ?? 0) + 1 },
  }
}

export function streak(days = {}, now) {
  let offset = days[dayKey(now)] ? 0 : -1
  let count = 0
  while (days[dayKey(addDays(now, offset))]) {
    count++
    offset--
  }
  return count
}

export function lastDays(days = {}, now, n = 7) {
  return Array.from({ length: n }, (_, i) => {
    const time = addDays(now, i - n + 1)
    return { key: dayKey(time), time, count: days[dayKey(time)] ?? 0 }
  })
}

function isDue(entry, now) {
  return Boolean(entry) && daysUntil(entry.nextReviewAt, now) <= 0
}

export function dueIds(schedule, now) {
  return Object.keys(schedule)
    .filter((id) => isDue(schedule[id], now))
    .sort((a, b) => schedule[a].nextReviewAt - schedule[b].nextReviewAt)
}

export function forecast(schedule, now, n = 7) {
  const counts = Array(n).fill(0)
  for (const entry of Object.values(schedule)) {
    const d = Math.max(0, daysUntil(entry.nextReviewAt, now))
    if (d < n) counts[d]++
  }
  return counts
}

/**
 * Next schedule entry after an answer, or null when the item leaves the schedule.
 * Answering correctly before the due date does not advance the stage.
 */
export function nextReview(entry, correct, now) {
  if (!correct) {
    return { addedAt: entry?.addedAt ?? now, lastReviewedAt: now, nextReviewAt: addDays(now, REVIEW_INTERVAL_DAYS[0]), stage: 0 }
  }
  if (!entry) return null
  if (!isDue(entry, now)) return entry
  const stage = (entry.stage ?? 0) + 1
  if (stage >= REVIEW_INTERVAL_DAYS.length) return null
  return { ...entry, lastReviewedAt: now, nextReviewAt: addDays(now, REVIEW_INTERVAL_DAYS[stage]), stage }
}

export function applyAnswer(state, question, result, now) {
  const { id } = question
  const { correct } = result
  const prev = state.history[id]
  const schedule = { ...state.reviewSchedule }
  const next = nextReview(schedule[id], correct, now)
  if (next) schedule[id] = next
  else delete schedule[id]

  let wrong = state.wrongAnswers
  if (!correct && !wrong.includes(id)) wrong = [...wrong, id]
  if (correct && state.settings.autoRemove && wrong.includes(id)) wrong = wrong.filter((w) => w !== id)

  const keep = wrong.includes(id) || next || state.bookmarks.includes(id)
  const answers = keep
    ? { ...state.answers, [id]: { correctKey: result.correctKey, explanation: result.explanation, selectedKey: result.selectedKey } }
    : state.answers

  return {
    wrongAnswers: wrong,
    reviewSchedule: schedule,
    answers,
    stats: addToStats(state.stats, question, correct, now),
    history: { ...state.history, [id]: { n: (prev?.n ?? 0) + 1, ok: correct, at: now } },
  }
}
