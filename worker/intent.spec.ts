import { env, exports } from 'cloudflare:workers'
import { beforeEach, describe, expect, it } from 'vitest'

async function applyIntentSchema() {
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS intent_counters (
      name TEXT PRIMARY KEY NOT NULL,
      value INTEGER NOT NULL DEFAULT 0
    )`,
  ).run()
  await env.DB.prepare('DELETE FROM intent_counters').run()
}

async function postEvent(body: unknown) {
  return exports.default.fetch('https://macau430.com/api/intent/event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

describe('intent aggregate API', () => {
  beforeEach(async () => {
    await applyIntentSchema()
  })

  it('increments whitelist events and returns aggregate stats', async () => {
    expect((await postEvent({ event: 'impression' })).status).toBe(200)
    expect((await postEvent({ event: 'impression' })).status).toBe(200)
    expect((await postEvent({ event: 'interested' })).status).toBe(200)
    expect((await postEvent({ event: 'dismiss' })).status).toBe(200)
    expect((await postEvent({ event: 'exam_pick', value: '430' })).status).toBe(200)
    expect((await postEvent({ event: 'wanted_pick', value: 'checklist' })).status).toBe(200)

    const statsResponse = await exports.default.fetch('https://macau430.com/api/intent/stats')
    expect(statsResponse.status).toBe(200)
    const stats = (await statsResponse.json()) as {
      ok: boolean
      counts: Record<string, number>
    }
    expect(stats.ok).toBe(true)
    expect(stats.counts.impression).toBe(2)
    expect(stats.counts.interested).toBe(1)
    expect(stats.counts.dismiss).toBe(1)
    expect(stats.counts['exam_pick:430']).toBe(1)
    expect(stats.counts['wanted_pick:checklist']).toBe(1)
    expect(stats.counts['exam_pick:260']).toBe(0)
  })

  it('rejects unknown events, pick values, and oversized payloads', async () => {
    expect((await postEvent({ event: 'email', value: 'a@b.c' })).status).toBe(400)
    expect((await postEvent({ event: 'exam_pick', value: '999' })).status).toBe(400)
    expect((await postEvent({ event: 'wanted_pick' })).status).toBe(400)

    const huge = await exports.default.fetch('https://macau430.com/api/intent/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event: 'impression', pad: 'x'.repeat(600) }),
    })
    expect(huge.status).toBe(413)
  })

  it('does not persist unexpected personal fields', async () => {
    const response = await postEvent({
      event: 'interested',
      email: 'person@example.com',
      phone: '66668888',
      name: '測試',
    })
    expect(response.status).toBe(200)

    const { results } = await env.DB.prepare('SELECT name, value FROM intent_counters').all<{
      name: string
      value: number
    }>()
    expect(results).toEqual([{ name: 'interested', value: 1 }])
    const serialized = JSON.stringify(results)
    expect(serialized).not.toContain('person@example.com')
    expect(serialized).not.toContain('66668888')
  })
})
