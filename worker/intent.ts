const MAX_BODY_BYTES = 512

const SIMPLE_EVENTS = new Set(['impression', 'interested', 'dismiss'])
const EXAM_PICKS = new Set(['430', '260', 'other'])
const WANTED_PICKS = new Set(['explanations', 'weak_report', 'checklist'])

const COUNTER_NAMES = [
  'impression',
  'interested',
  'dismiss',
  'exam_pick:430',
  'exam_pick:260',
  'exam_pick:other',
  'wanted_pick:explanations',
  'wanted_pick:weak_report',
  'wanted_pick:checklist',
] as const

type CounterName = (typeof COUNTER_NAMES)[number]

interface IntentEnv {
  DB: D1Database
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  })
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function counterNameForEvent(event: string, value: unknown): CounterName | null {
  if (SIMPLE_EVENTS.has(event)) {
    return event as CounterName
  }
  if (event === 'exam_pick' && typeof value === 'string' && EXAM_PICKS.has(value)) {
    return `exam_pick:${value}` as CounterName
  }
  if (event === 'wanted_pick' && typeof value === 'string' && WANTED_PICKS.has(value)) {
    return `wanted_pick:${value}` as CounterName
  }
  return null
}

async function incrementCounter(db: D1Database, name: CounterName): Promise<void> {
  await db
    .prepare(
      `INSERT INTO intent_counters (name, value) VALUES (?, 1)
       ON CONFLICT(name) DO UPDATE SET value = value + 1`,
    )
    .bind(name)
    .run()
}

async function readCounts(db: D1Database): Promise<Record<string, number>> {
  const { results } = await db
    .prepare('SELECT name, value FROM intent_counters')
    .all<{ name: string; value: number }>()
  const counts: Record<string, number> = {}
  for (const name of COUNTER_NAMES) {
    counts[name] = 0
  }
  for (const row of results ?? []) {
    if (row.name in counts) {
      counts[row.name] = row.value
    }
  }
  return counts
}

function isMissingTableError(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err)
  return /no such table:\s*intent_counters/i.test(message)
}

export async function handleIntentApi(request: Request, env: IntentEnv): Promise<Response> {
  const url = new URL(request.url)

  if (url.pathname === '/api/intent/stats' && request.method === 'GET') {
    try {
      const counts = await readCounts(env.DB)
      return json({ ok: true, counts })
    } catch (err) {
      if (isMissingTableError(err)) {
        return json({ error: 'Intent counters are not initialized' }, 503)
      }
      throw err
    }
  }

  if (url.pathname === '/api/intent/event' && request.method === 'POST') {
    const contentLength = Number(request.headers.get('Content-Length') ?? '0')
    if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
      return json({ error: 'Payload too large' }, 413)
    }

    const raw = await request.text()
    if (raw.length > MAX_BODY_BYTES) {
      return json({ error: 'Payload too large' }, 413)
    }

    let body: unknown
    try {
      body = raw ? JSON.parse(raw) : null
    } catch {
      return json({ error: 'Invalid JSON' }, 400)
    }

    if (!isRecord(body) || typeof body.event !== 'string') {
      return json({ error: 'event required' }, 400)
    }

    const counter = counterNameForEvent(body.event, body.value)
    if (!counter) {
      return json({ error: 'Invalid event' }, 400)
    }

    try {
      await incrementCounter(env.DB, counter)
      return json({ ok: true })
    } catch (err) {
      if (isMissingTableError(err)) {
        return json({ error: 'Intent counters are not initialized' }, 503)
      }
      throw err
    }
  }

  if (url.pathname === '/api/intent/event' || url.pathname === '/api/intent/stats') {
    return json({ error: 'Method Not Allowed' }, 405)
  }

  return json({ error: 'Not found' }, 404)
}
