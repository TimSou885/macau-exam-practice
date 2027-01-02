import { describe, expect, it } from 'vitest'
import { pickIds, poolIds, topicOf } from './pick'
import { EMPTY_STATS, addDays, applyAnswer, dayKey, dueIds, forecast, nextReview, streak } from './progress'
import { parseQuestion, questionSummary } from './questionText'
import { clampCount, createSession, finishSession, nextIndex, pushResult } from './session'

const now = new Date(2027, 0, 10, 15).getTime()
const base = () => ({ wrongAnswers: [], bookmarks: [], reviewSchedule: {}, answers: {}, history: {}, stats: EMPTY_STATS, settings: { autoRemove: true } })
const q = { id: 'q1', examType: '430', category: 'math' }
const res = (correct) => ({ correct, correctKey: 'A', selectedKey: correct ? 'A' : 'B', explanation: 'e' })

describe('progress', () => {
  it('files a wrong answer in the book, schedule and stats', () => {
    const s = applyAnswer(base(), q, res(false), now)
    expect(s.wrongAnswers).toEqual(['q1'])
    expect(dueIds(s.reviewSchedule, now)).toEqual([])
    expect(dueIds(s.reviewSchedule, addDays(now, 1))).toEqual(['q1'])
    expect(s.stats.byCategory[430].math).toEqual({ answered: 1, correct: 0 })
    expect(s.answers.q1.selectedKey).toBe('B')
  })

  it('removes a solved question from the book but keeps its schedule', () => {
    const s = { ...base(), ...applyAnswer(base(), q, res(false), now) }
    const after = applyAnswer(s, q, res(true), now)
    expect(after.wrongAnswers).toEqual([])
    expect(after.reviewSchedule.q1.stage).toBe(0)
    const kept = applyAnswer({ ...s, settings: { autoRemove: false } }, q, res(true), now)
    expect(kept.wrongAnswers).toEqual(['q1'])
  })

  it('accepts stats saved by the old version', () => {
    const s = { ...base(), stats: { totalAnswered: 4, totalCorrect: 2, byExam: { 430: { answered: 4, correct: 2 } } } }
    expect(applyAnswer(s, q, res(true), now).stats.byExam[430]).toEqual({ answered: 5, correct: 3 })
  })

  it('advances through every interval and then graduates', () => {
    let e = nextReview(null, false, now)
    let t = now
    for (const gap of [1, 3, 7, 15, 30]) {
      expect(forecast(e ? { a: e } : {}, t, 40)[gap]).toBe(1)
      t = addDays(t, gap)
      e = nextReview(e, true, t)
    }
    expect(e).toBeNull()
  })

  it('counts a streak that is still alive from yesterday', () => {
    const days = { [dayKey(addDays(now, -1))]: 3, [dayKey(addDays(now, -2))]: 1 }
    expect(streak(days, now)).toBe(2)
    expect(streak({ ...days, [dayKey(now)]: 1 }, now)).toBe(3)
  })
})

describe('pick', () => {
  const catalog = {
    math: ['430-math-ratio-1', '430-math-ratio-2', '430-math-ratio-3', '430-math-age-1'],
    law: ['430-law-official-staff-1', 'law-estatuto-extra-1', 'law-gov-extra-1'],
  }
  it('reads topics from ids', () => {
    expect(topicOf('260-past-2023-law-1')).toBe('past')
    expect(poolIds(catalog, 'law', 'staff')).toHaveLength(2)
  })
  it('prefers unseen questions and mixes topics', () => {
    const history = { '430-math-ratio-1': { at: 1 } }
    const ids = pickIds(catalog, { category: 'math', count: 2, history })
    expect(ids.map(topicOf).sort()).toEqual(['age', 'ratio'])
    expect(ids).not.toContain('430-math-ratio-1')
  })
  it('balances categories and never exceeds the pool', () => {
    expect(pickIds(catalog, { count: 4 }).filter((id) => id.includes('math'))).toHaveLength(2)
    expect(pickIds(catalog, { count: 50 })).toHaveLength(7)
  })
})

describe('session', () => {
  const questions = Array.from({ length: 6 }, (_, i) => ({ id: `q${i}`, category: 'law' }))
  const make = (mode, wrong) => ({
    ...createSession({ mode, examType: '430', path: '/x', questions, now }),
    answers: Object.fromEntries(questions.slice(0, wrong).map((x) => [x.id, res(false)])),
  })
  it('ends a challenge on the fifth mistake', () => {
    expect(nextIndex(make('challenge', 4))).toBe(1)
    expect(nextIndex(make('challenge', 5))).toBeNull()
    expect(nextIndex({ ...make('practice', 2), index: 5 })).toBe(2)
    expect(nextIndex({ ...make('practice', 6), index: 5 })).toBeNull()
    expect(finishSession(make('challenge', 5), now).outcome).toBe('failed')
    expect(finishSession(make('practice', 5), now).outcome).toBe('quit')
  })
  it('keeps bodies only for recent results', () => {
    let list = []
    for (let i = 0; i < 12; i++) list = pushResult(list, { ...finishSession(make('practice', 6), now), id: String(i) })
    expect(list[0].questions).toHaveLength(6)
    expect(list[11].questions).toHaveLength(0)
    expect(list[11].answered).toBe(6)
  })
  it('clamps round size', () => {
    expect(clampCount('9999')).toBe(200)
    expect(clampCount('abc', 10)).toBe(10)
  })
})

describe('questionText', () => {
  it('parses captions, charts and passages', () => {
    const text = '收入\n[[bar]]\n| 年 | 值 |\n| 2020 | 5 |\n\n多少？'
    expect(parseQuestion(text)).toEqual([
      { type: 'data', kind: 'bar', caption: '收入', header: ['年', '值'], rows: [['2020', '5']] },
      { type: 'text', text: '多少？' },
    ])
    expect(questionSummary('文章。\n\n主旨？')).toBe('文章。｜主旨？')
    expect(questionSummary(text)).toBe('收入｜多少？')
  })
})
