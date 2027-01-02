import { handleIntentApi } from './intent'
import { SITE_ORIGIN, classifyRoute, normalizePath, rewriteShell, type RouteKind } from './seo'

export interface Env {
  DB: D1Database
  /** Present when Workers Static Assets are deployed (`wrangler.toml` `[assets]`). */
  ASSETS?: Fetcher
}

interface QuestionRow {
  id: string
  category: string
  question: string
  options: string
  exam_types: string
}

type PublicQuestion = {
  id: string
  examType: string
  category: string
  question: string
  options: { key: string; text: string }[]
}

const PUBLIC_COLUMNS = 'id, category, question, options, exam_types'
const MAX_IDS = 500
const CATALOG_CACHE = 'public, max-age=300, s-maxage=3600'

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' https://static.cloudflareinsights.com",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "img-src 'self' data:",
  "connect-src 'self' https://cloudflareinsights.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ')

function applySecurityHeaders(headers: Headers): void {
  headers.set('Content-Security-Policy', CONTENT_SECURITY_POLICY)
  headers.set('X-Frame-Options', 'DENY')
  headers.set('X-Content-Type-Options', 'nosniff')
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  headers.set(
    'Permissions-Policy',
    'accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()'
  )
  headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
}

function withSecurityHeaders(response: Response): Response {
  const headers = new Headers(response.headers)
  applySecurityHeaders(headers)
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

function jsonResponse(data: unknown, status = 200, cacheControl = 'no-store'): Response {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': cacheControl,
  })
  applySecurityHeaders(headers)
  return new Response(JSON.stringify(data), { status, headers })
}

function assetsBindingMissingResponse(request: Request): Response {
  const url = new URL(request.url)
  console.error('ASSETS binding is not configured', {
    host: url.host,
    pathname: url.pathname,
    method: request.method,
  })
  const headers = new Headers({
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
    'Retry-After': '120',
  })
  applySecurityHeaders(headers)
  return new Response('Static assets are temporarily unavailable. Retry later or use the production custom domain.', {
    status: 503,
    headers,
  })
}

function getAssetsFetcher(env: Env): Fetcher | null {
  const assets = env.ASSETS
  if (assets && typeof assets.fetch === 'function') {
    return assets
  }
  return null
}

const isExamType = (value: unknown): value is string => value === '430' || value === '260'

function rowToPublic(row: QuestionRow, preferred: string | null): PublicQuestion {
  const examTypes = JSON.parse(row.exam_types) as string[]
  const examType =
    preferred && examTypes.includes(preferred) ? preferred : (['430', '260'].find((t) => examTypes.includes(t)) ?? '430')
  return {
    id: row.id,
    examType,
    category: row.category,
    question: row.question,
    options: JSON.parse(row.options),
  }
}

const EXAM_CLAUSE = 'EXISTS (SELECT 1 FROM json_each(exam_types) je WHERE je.value = ?)'

async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await request.json()
    return typeof body === 'object' && body !== null && !Array.isArray(body) ? (body as Record<string, unknown>) : null
  } catch {
    return null
  }
}

async function questionsByIds(env: Env, ids: string[], preferred: string | null): Promise<Response> {
  if (ids.length === 0) return jsonResponse({ questions: [] })
  if (ids.length > MAX_IDS) return jsonResponse({ error: 'Too many ids' }, 400)
  // One bound JSON array keeps the query under D1's 100-parameter limit.
  const { results } = await env.DB.prepare(
    `SELECT ${PUBLIC_COLUMNS} FROM questions WHERE id IN (SELECT value FROM json_each(?))`,
  )
    .bind(JSON.stringify(ids))
    .all<QuestionRow>()
  const byId = new Map(results.map((row) => [row.id, row]))
  const questions = [...new Set(ids)].flatMap((id) => {
    const row = byId.get(id)
    return row ? [rowToPublic(row, preferred)] : []
  })
  return jsonResponse({ questions })
}

async function catalog(request: Request, env: Env, ctx?: ExecutionContext): Promise<Response> {
  const cache = caches.default
  const key = new Request(new URL('/api/questions/catalog', request.url).toString())
  const hit = await cache.match(key)
  if (hit) return hit
  const { results } = await env.DB.prepare('SELECT id, category, exam_types FROM questions ORDER BY id').all<QuestionRow>()
  const exams: Record<string, Record<string, string[]>> = { '430': {}, '260': {} }
  for (const row of results) {
    for (const exam of JSON.parse(row.exam_types) as string[]) {
      if (!exams[exam]) continue
      ;(exams[exam][row.category] ??= []).push(row.id)
    }
  }
  const response = jsonResponse({ exams }, 200, CATALOG_CACHE)
  if (results.length) ctx?.waitUntil(cache.put(key, response.clone()))
  return response
}

async function handleApi(request: Request, env: Env, ctx?: ExecutionContext): Promise<Response> {
  const url = new URL(request.url)
  const path = url.pathname

  if (path === '/api/health') {
    return jsonResponse({ ok: true })
  }

  if (path === '/api/intent/event' || path === '/api/intent/stats') {
    const intentResponse = await handleIntentApi(request, env)
    const headers = new Headers(intentResponse.headers)
    applySecurityHeaders(headers)
    return new Response(intentResponse.body, {
      status: intentResponse.status,
      statusText: intentResponse.statusText,
      headers,
    })
  }

  if (path === '/api/questions/catalog' && request.method === 'GET') {
    return catalog(request, env, ctx)
  }

  // count and the full list remain for clients still running an older cached bundle.
  if ((path === '/api/questions/count' || path === '/api/questions') && request.method === 'GET') {
    const examType = url.searchParams.get('examType')
    const category = url.searchParams.get('category')
    if (!isExamType(examType)) {
      return jsonResponse({ error: 'Invalid examType' }, 400)
    }
    let where = `WHERE ${EXAM_CLAUSE}`
    const binds: string[] = [examType]
    if (category && category !== 'all') {
      where += ' AND category = ?'
      binds.push(category)
    }
    if (path === '/api/questions/count') {
      const result = await env.DB.prepare(`SELECT COUNT(*) AS count FROM questions ${where}`)
        .bind(...binds)
        .first<{ count: number }>()
      return jsonResponse({ count: result?.count ?? 0 })
    }
    const { results } = await env.DB.prepare(`SELECT ${PUBLIC_COLUMNS} FROM questions ${where} ORDER BY id`)
      .bind(...binds)
      .all<QuestionRow>()
    return jsonResponse({ questions: results.map((row) => rowToPublic(row, examType)) })
  }

  if (path === '/api/questions/by-ids' && request.method === 'GET') {
    const ids = (url.searchParams.get('ids') ?? '').split(',').map((id) => id.trim()).filter(Boolean)
    return questionsByIds(env, ids, url.searchParams.get('examType'))
  }

  if (path === '/api/questions/by-ids' && request.method === 'POST') {
    const body = await readJson(request)
    const ids = body?.ids
    if (!Array.isArray(ids) || !ids.every((id) => typeof id === 'string')) {
      return jsonResponse({ error: 'ids must be an array of strings' }, 400)
    }
    return questionsByIds(env, ids, isExamType(body?.examType) ? body.examType : null)
  }

  if (path === '/api/questions/verify' && request.method === 'POST') {
    const body = await readJson(request)
    if (!body) return jsonResponse({ error: 'Invalid JSON' }, 400)
    const { questionId, selectedKey } = body
    if (typeof questionId !== 'string' || typeof selectedKey !== 'string' || !questionId || !selectedKey) {
      return jsonResponse({ error: 'questionId and selectedKey required' }, 400)
    }
    const row = await env.DB.prepare('SELECT correct_key, explanation FROM questions WHERE id = ?')
      .bind(questionId)
      .first<{ correct_key: string; explanation: string | null }>()
    if (!row) {
      return jsonResponse({ error: 'Question not found' }, 404)
    }
    return jsonResponse({
      correct: selectedKey === row.correct_key,
      correctKey: row.correct_key,
      explanation: row.explanation,
    })
  }

  if (path === '/api/questions/report' && request.method === 'POST') {
    const body = await readJson(request)
    const questionId = body?.questionId
    if (typeof questionId !== 'string' || !questionId) return jsonResponse({ error: 'questionId required' }, 400)
    const { meta } = await env.DB.prepare(
      `INSERT INTO question_reports (question_id, count) SELECT id, 1 FROM questions WHERE id = ?
       ON CONFLICT(question_id) DO UPDATE SET count = count + 1`,
    )
      .bind(questionId)
      .run()
    return meta.changes ? jsonResponse({ ok: true }) : jsonResponse({ error: 'Question not found' }, 404)
  }

  return jsonResponse({ error: 'Not found' }, 404)
}

const STATIC_PAGE = /^\/(about|430-vs-260|430-syllabus)(\.html|\/)?$/

async function serveStatic(request: Request, env: Env): Promise<Response> {
  const assets = getAssetsFetcher(env)
  if (!assets) {
    return assetsBindingMissingResponse(request)
  }

  const url = new URL(request.url)

  if (url.pathname === '/favicon.ico') {
    const iconUrl = new URL('/favicon.svg', request.url)
    const iconResponse = await assets.fetch(new Request(iconUrl, { method: 'GET' }))
    if (!iconResponse.ok) {
      return new Response('Not Found', { status: 404 })
    }
    const headers = new Headers(iconResponse.headers)
    headers.set('Content-Type', 'image/svg+xml')
    headers.set('Cache-Control', 'public, max-age=86400')
    return withSecurityHeaders(new Response(iconResponse.body, { status: 200, headers }))
  }

  // SPA routes (no file extension, not the static about page) get the index.html
  // shell with per-route canonical / title / robots and a real 404 for unknown paths.
  const lastSegment = url.pathname.split('/').pop() ?? ''
  const isStaticPage = STATIC_PAGE.test(url.pathname)
  if (!lastSegment.includes('.') && !isStaticPage) {
    const path = normalizePath(url.pathname)
    const kind = classifyRoute(path)
    if (path !== url.pathname && kind !== null) {
      return redirectResponse(`${url.origin}${path}${url.search}`, 301)
    }
    return serveShell(assets, request, path, kind)
  }

  const assetResponse = await assets.fetch(request)
  const contentType = assetResponse.headers.get('Content-Type') ?? ''
  // Missing files (or the asset layer's own SPA fallback for them) are real 404s.
  if (assetResponse.status === 404 || (contentType.includes('text/html') && !isStaticPage)) {
    return serveShell(assets, request, normalizePath(url.pathname), null)
  }

  return withSecurityHeaders(assetResponse)
}

async function serveShell(
  assets: Fetcher,
  request: Request,
  path: string,
  kind: RouteKind | null,
): Promise<Response> {
  // Fetch "/" without conditional headers: the rewritten body differs per route,
  // so the shared index.html ETag must not be reused.
  const shell = await assets.fetch(new Request(new URL('/', request.url), { method: 'GET' }))
  if (!shell.ok) {
    return withSecurityHeaders(shell)
  }
  const rewritten = rewriteShell(shell, path, kind)
  const headers = new Headers(rewritten.headers)
  headers.delete('ETag')
  headers.delete('Content-Length')
  applySecurityHeaders(headers)
  return new Response(request.method === 'HEAD' ? null : rewritten.body, {
    status: kind === null ? 404 : 200,
    headers,
  })
}

function redirectResponse(location: string, status: 301 | 302 = 301): Response {
  const headers = new Headers({ Location: location, 'Cache-Control': 'public, max-age=3600' })
  applySecurityHeaders(headers)
  return new Response(null, { status, headers })
}

export default {
  async fetch(request: Request, env: Env, ctx?: ExecutionContext): Promise<Response> {
    const url = new URL(request.url)
    if (url.hostname === 'www.macau430.com') {
      return redirectResponse(`${SITE_ORIGIN}${url.pathname}${url.search}`, 301)
    }
    if (url.pathname.startsWith('/api/')) {
      try {
        return await handleApi(request, env, ctx)
      } catch (err) {
        console.error(err)
        return jsonResponse({ error: 'Internal error' }, 500)
      }
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method Not Allowed', { status: 405 })
    }

    try {
      return await serveStatic(request, env)
    } catch (err) {
      console.error(err)
      return new Response('Internal error', { status: 500 })
    }
  },
}
