import { env, exports } from 'cloudflare:workers'
import { beforeAll, describe, expect, it } from 'vitest'

const get = (path: string) => exports.default.fetch(`https://macau430.com${path}`)
const post = (path: string, body: unknown) =>
  exports.default.fetch(`https://macau430.com${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

type Listed = { questions: { id: string; examType: string; correctKey?: string }[] }
const ids = Array.from({ length: 250 }, (_, i) => `q-${i}`)

beforeAll(async () => {
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS questions (id TEXT PRIMARY KEY NOT NULL, category TEXT NOT NULL, question TEXT NOT NULL,
     options TEXT NOT NULL, correct_key TEXT NOT NULL, explanation TEXT, exam_types TEXT NOT NULL)`,
  ).run()
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS question_reports (question_id TEXT PRIMARY KEY NOT NULL, count INTEGER NOT NULL DEFAULT 0)').run()
  const insert = env.DB.prepare('INSERT OR REPLACE INTO questions VALUES (?, ?, ?, ?, ?, ?, ?)')
  const options = JSON.stringify([{ key: 'A', text: 'a' }, { key: 'B', text: 'b' }])
  await env.DB.batch([
    ...ids.map((id) => insert.bind(id, 'math', 'q', options, 'B', 'why', '["260"]')),
    insert.bind('shared', 'law', 'q', options, 'A', 'why', '["260","430","both"]'),
  ])
})

describe('questions API', () => {
  it('loads more than 100 ids in request order without answers', async () => {
    const wanted = [...ids].reverse()
    const res = await post('/api/questions/by-ids', { ids: wanted })
    expect(res.status).toBe(200)
    const { questions } = (await res.json()) as Listed
    expect(questions.map((q) => q.id)).toEqual(wanted)
    expect(questions[0].correctKey).toBeUndefined()
    expect((await get(`/api/questions/by-ids?ids=${ids.join(',')}`)).status).toBe(200)
  })

  it('reports the exam a question belongs to', async () => {
    const res = await post('/api/questions/by-ids', { ids: ['q-1', 'shared', 'gone'], examType: '430' })
    const { questions } = (await res.json()) as Listed
    expect(questions.map((q) => q.examType)).toEqual(['260', '430'])
  })

  it('groups the catalog by exam and category', async () => {
    const res = await get('/api/questions/catalog')
    const { exams } = (await res.json()) as { exams: Record<string, Record<string, string[]>> }
    expect(exams['430']).toEqual({ law: ['shared'] })
    expect(exams['260'].math).toHaveLength(250)
  })

  it('verifies an answer and rejects malformed bodies', async () => {
    const res = await post('/api/questions/verify', { questionId: 'q-1', selectedKey: 'B' })
    expect(await res.json()).toEqual({ correct: true, correctKey: 'B', explanation: 'why' })
    expect((await post('/api/questions/verify', null)).status).toBe(400)
    expect((await post('/api/questions/verify', { questionId: {}, selectedKey: 'A' })).status).toBe(400)
    expect((await post('/api/questions/by-ids', { ids: 'q-1' })).status).toBe(400)
  })

  it('counts reports for known questions only', async () => {
    await post('/api/questions/report', { questionId: 'q-1' })
    await post('/api/questions/report', { questionId: 'q-1' })
    expect((await post('/api/questions/report', { questionId: 'nope' })).status).toBe(404)
    const { results } = await env.DB.prepare('SELECT * FROM question_reports').all()
    expect(results).toEqual([{ question_id: 'q-1', count: 2 }])
  })

  it('still serves the legacy count and list endpoints', async () => {
    expect(await (await get('/api/questions/count?examType=430')).json()).toEqual({ count: 1 })
    const { questions } = (await (await get('/api/questions?examType=260&category=law')).json()) as Listed
    expect(questions.map((q) => q.id)).toEqual(['shared'])
  })
})
