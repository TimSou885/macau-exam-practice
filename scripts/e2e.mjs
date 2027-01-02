// End-to-end check against a running `npm run dev:worker` with the seeded local D1.
// Usage: npm run test:e2e   (E2E_BASE, E2E_SHOTS, E2E_BROWSER=chromium|firefox|webkit optional)
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import * as playwright from 'playwright'
import { getAllQuestionsForSeed } from '../question-banks/index.js'

const BASE = process.env.E2E_BASE ?? 'http://127.0.0.1:8787'
const SHOTS = process.env.E2E_SHOTS
if (SHOTS) mkdirSync(SHOTS, { recursive: true })
const bank = new Map(getAllQuestionsForSeed().map((q) => [q.id, q]))

const browser = await playwright[process.env.E2E_BROWSER ?? 'chromium'].launch()
const errors = []
let failures = 0

async function open(viewport = { width: 1280, height: 860 }, storage = {}) {
  const ctx = await browser.newContext({ viewport, serviceWorkers: 'block' })
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem('seeded')) return
    sessionStorage.setItem('seeded', '1')
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, JSON.stringify(v))
  }, storage)
  const page = await ctx.newPage()
  page.setDefaultTimeout(10000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && /Content Security Policy/.test(m.text()) && errors.push(m.text()))
  return page
}

const shot = (page, name) => SHOTS && page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true })
const stored = (page, key) => page.evaluate((k) => JSON.parse(localStorage.getItem(`macau-exam-${k}`)), key)
const current = async (page) => bank.get(await page.locator('article[data-question-id]').getAttribute('data-question-id'))
const btn = (page, name) => page.getByRole('button', { name, exact: true })
const link = (page, name) => page.getByRole('link', { name })

async function answer(page, correct) {
  const q = await current(page)
  const key = correct ? q.correctKey : q.options.find((o) => o.key !== q.correctKey).key
  await page.locator(`[data-key="${key}"]`).click()
  await btn(page, '確認答案').click()
  await page.getByText(correct ? /^答對了$/ : /^答錯了，正確答案/).waitFor()
  return q
}

async function test(name, fn) {
  try {
    await fn()
    console.log(`ok   ${name}`)
  } catch (e) {
    failures++
    console.error(`FAIL ${name}\n${e.stack}`)
  }
}

const ids = (prefix, n) => [...bank.keys()].filter((id) => id.startsWith(prefix)).slice(0, n)
const due = (list) => Object.fromEntries(list.map((id) => [id, { addedAt: 1, lastReviewedAt: 1, nextReviewAt: Date.now() - 864e5, stage: 0 }]))

await test('practice round, resume, result, wrong book', async () => {
  const page = await open()
  await page.goto(BASE)
  await page.getByText('道題目').first().waitFor()
  await shot(page, 'home')
  await link(page, '學士學位程度').click()
  await page.getByRole('button', { name: /數理運算/ }).click()
  await btn(page, '10').click()
  await shot(page, 'practice')
  await link(page, '開始練習').click()

  const missed = await answer(page, false)
  assert.equal(missed.category, 'math')
  await btn(page, '收藏此題').click()
  await shot(page, 'quiz')
  await btn(page, '下一題').click()
  await page.reload()
  await page.getByText('2 / 10').waitFor()

  await btn(page, '離開').click()
  await btn(page, '稍後繼續').click()
  await page.getByRole('heading', { name: '歡迎回來' }).waitFor()
  await shot(page, 'home-returning')
  await link(page, '繼續未完成的練習').click()
  await page.getByText('2 / 10').waitFor()

  for (let i = 1; i < 10; i++) {
    const q = await current(page)
    await page.keyboard.press(q.correctKey.toLowerCase())
    await page.keyboard.press('Enter')
    await page.getByText(/^答對了$/).waitFor()
    await page.keyboard.press('Enter')
    if (i < 9) await page.getByText(`${i + 2} / 10`).waitFor()
  }
  await page.getByRole('heading', { name: '練習完成' }).waitFor()
  await page.getByText('9/10').waitFor()
  assert.equal(await stored(page, 'session'), null)
  await page.reload()
  await page.getByText('9/10').waitFor()
  await shot(page, 'result')

  await page.goto(`${BASE}/wrong`)
  await page.locator('button[aria-expanded]').click()
  await page.getByText(/^答錯了，正確答案/).waitFor()
  await link(page, '重練 1 題').click()
  await answer(page, true)
  await btn(page, '查看結果').click()
  await page.getByRole('heading', { name: '錯題重練完成' }).waitFor()
  assert.deepEqual(await stored(page, 'wrong'), [])

  await page.goto(`${BASE}/wrong?tab=saved`)
  await link(page, '重練 1 題').waitFor()
  await page.goto(`${BASE}/progress`)
  await page.getByRole('heading', { name: '最近紀錄' }).waitFor()
  await shot(page, 'progress')
  await btn(page, '深色').click()
  await page.reload()
  assert.ok(await page.evaluate(() => document.documentElement.classList.contains('dark')))
  await shot(page, 'progress-dark')
  await page.context().close()
})

await test('law topic filter', async () => {
  const page = await open()
  await page.goto(`${BASE}/practice/430?category=law`)
  await page.getByRole('button', { name: /維護國家安全法/ }).click()
  await link(page, '開始練習').click()
  assert.match((await current(page)).id, /^law-security-extra-/)
  await page.goto(`${BASE}/practice/260?category=law`)
  await page.getByRole('button', { name: /^基本法/ }).waitFor()
  assert.equal(await page.getByRole('button', { name: /維護國家安全法/ }).count(), 0)
  await page.context().close()
})

await test('spaced review keeps the answered question on screen', async () => {
  const list = ids('430-math-', 3)
  const page = await open(undefined, { 'macau-exam-review-schedule': due(list) })
  await page.goto(`${BASE}/review`)
  await shot(page, 'review')
  await link(page, '開始複習').click()
  for (let i = 0; i < 3; i++) {
    const q = await answer(page, true)
    assert.equal((await current(page)).id, q.id)
    await btn(page, i < 2 ? '下一題' : '查看結果').click()
  }
  await page.getByRole('heading', { name: '間隔複習完成' }).waitFor()
  const schedule = await stored(page, 'review-schedule')
  assert.ok(list.every((id) => schedule[id].stage === 1))
  await page.context().close()
})

await test('challenge ends after five mistakes and shows the last explanation', async () => {
  const page = await open()
  await page.goto(`${BASE}/challenge`)
  await btn(page, '自訂').click()
  await page.getByLabel(/自訂題數/).fill('5')
  await page.getByText('請輸入 10 至 200').waitFor()
  await page.getByLabel(/自訂題數/).fill('12')
  await btn(page, '開始挑戰（12 題）').click()
  for (let i = 0; i < 5; i++) {
    await answer(page, false)
    if (i < 4) await btn(page, '下一題').click()
  }
  await page.getByText('挑戰結束').waitFor()
  await btn(page, '查看結果').click()
  await page.getByRole('heading', { name: '挑戰失敗' }).waitFor()
  await page.context().close()
})

await test('large and legacy wrong books load', async () => {
  const list = [...ids('430-', 150), '430-math-999']
  const page = await open(undefined, { 'macau-exam-wrong': list, 'macau-exam-stats': { totalAnswered: 9, totalCorrect: 3, byExam: {} } })
  await page.goto(`${BASE}/wrong`)
  await link(page, '重練 150 題').waitFor()
  await page.locator('button[aria-expanded]').first().click()
  await page.getByText(/^答案 [A-D]$/).waitFor()
  assert.equal((await stored(page, 'wrong')).length, 150)
  await shot(page, 'wrong')
  await btn(page, '已掌握，移出錯題本').click()
  await link(page, '重練 149 題').waitFor()
  await btn(page, '復原').click()
  await link(page, '重練 150 題').waitFor()
  await btn(page, '清空錯題本').click()
  await btn(page, '清空').click()
  await page.getByText('錯題本是空的').waitFor()
  await page.context().close()
})

await test('empty, missing and error states', async () => {
  const page = await open(undefined, {
    'macau-exam-wrong': { broken: true },
    'macau-exam-stats': 'x',
    'macau-exam-settings': { examType: '999', count: -1 },
    'macau-exam-session': { questions: [{}] },
    'macau-exam-results': [{ id: 1 }],
  })
  for (const [path, text] of [
    ['/review/session', '今天沒有待複習的題目'],
    ['/wrong/quiz', '目前沒有錯題'],
    ['/result', '還沒有作答紀錄'],
    ['/challenge/result', '還沒有作答紀錄'],
    ['/progress', '還沒有學習紀錄'],
    ['/review', '還沒有複習排程'],
    ['/nope', '找不到頁面'],
  ]) {
    await page.goto(BASE + path)
    await page.getByText(text).waitFor()
  }
  await page.route('**/api/questions/catalog', (r) => r.abort())
  await page.goto(`${BASE}/quiz/430`)
  await page.getByText('無法載入題目').waitFor()
  await page.unroute('**/api/questions/catalog')
  await btn(page, '重試').click()
  await current(page)
  await page.route('**/api/questions/verify', (r) => r.abort())
  await page.locator('[data-key="A"]').click()
  await btn(page, '確認答案').click()
  await page.getByRole('alert').waitFor()
  await page.unroute('**/api/questions/verify')
  await btn(page, '確認答案').click()
  await btn(page, '下一題').waitFor()
  await btn(page, '離開').click()
  await btn(page, '結束並看結果').click()
  await page.getByRole('heading', { name: '練習結束' }).waitFor()
  await page.getByText('19 題未作答').waitFor()
  await page.context().close()
})

await test('backup round trip', async () => {
  const page = await open(undefined, { 'macau-exam-stats': { totalAnswered: 7, totalCorrect: 5, byExam: {} } })
  await page.goto(`${BASE}/progress`)
  const [dl] = await Promise.all([page.waitForEvent('download'), btn(page, '匯出備份').click()])
  const file = await dl.path()
  await btn(page, '清除所有紀錄').click()
  await btn(page, '清除').click()
  await page.getByText('還沒有學習紀錄').waitFor()
  await page.getByLabel('選擇備份檔').setInputFiles(file)
  await page.getByText('已匯入備份。').waitFor()
  assert.equal((await stored(page, 'stats')).totalAnswered, 7)
  await page.getByLabel('選擇備份檔').setInputFiles(file)
  await page.getByRole('alertdialog').getByRole('button', { name: '取消' }).click()
  await page.context().close()
})

await test('keyboard selection and skipped questions', async () => {
  const page = await open()
  await page.goto(`${BASE}/quiz/430?category=math&count=3`)
  const q = await current(page)
  const other = q.options.find((o) => o.key !== q.correctKey).key
  await page.keyboard.press(other)
  await page.locator(`[data-key="${q.correctKey}"]`).focus()
  await page.keyboard.press('Enter')
  assert.equal(await page.locator(`[data-key="${q.correctKey}"]`).getAttribute('aria-pressed'), 'true')
  await page.keyboard.press('Enter')
  await page.getByText(/^答對了$/).waitFor()
  await btn(page, '下一題').click()
  await page.locator('[data-stem]:focus').waitFor()
  await btn(page, '跳過').click()
  await answer(page, true)
  await btn(page, '前往未答題（1）').click()
  await page.getByText('2 / 3').waitFor()
  await answer(page, true)
  await btn(page, '下一題').click()
  await btn(page, '查看結果').click()
  await page.getByText('3/3').waitFor()
  assert.match(await page.title(), /練習結果/)
  await page.context().close()
})

await test('notes, reports, goals and past filter', async () => {
  const page = await open()
  await page.goto(`${BASE}/practice/430?category=math`)
  await page.getByRole('button', { name: /只做歷屆回憶題/ }).click()
  await link(page, '開始練習').click()
  const q = await answer(page, true)
  assert.match(q.id, /^430-past-math/)
  await btn(page, '加筆記').click()
  await page.getByLabel('我的筆記').pressSequentially('abc 12')
  await btn(page, '儲存筆記').click()
  await btn(page, '這題有錯？').click()
  await page.getByText('已收到回報').waitFor()
  await page.goto(`${BASE}/wrong?tab=saved`)
  await page.locator('button[aria-expanded]').click()
  await page.getByText('abc 12').waitFor()
  await page.goto(BASE)
  await btn(page, '設定目標').click()
  await btn(page, '30').click()
  const d = new Date(Date.now() + 10 * 864e5)
  await page.getByLabel('考試日期').fill(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`)
  await page.getByText('距離考試 10 天').waitFor()
  await page.getByText('今日目標 1 / 30').waitFor()
  await shot(page, 'goal')
  await page.context().close()
})

await test('charts and mobile layout fit the screen', async () => {
  const all = [...bank.values()]
  const picks = ['bar', 'line', 'pie'].map((k) => all.find((q) => q.question.includes(`[[${k}]]`)))
  picks.push(bank.get('430-chart-combined-1'), bank.get('430-chart-statement-4'), bank.get('260-chart-sumif-1'), bank.get('430-reading-mainidea-1'))
  const session = { id: 's', mode: 'practice', examType: '430', category: 'chart', path: '/quiz/430', questions: picks, index: 0, answers: {}, startedAt: 0, elapsedMs: 0 }
  const page = await open({ width: 375, height: 760 }, { 'macau-exam-session': session })
  const fits = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `overflow at ${page.url()}`)
  await page.goto(`${BASE}/quiz/430`)
  for (let i = 0; i < picks.length; i++) {
    await page.locator(`article[data-question-id="${picks[i].id}"]`).waitFor()
    assert.ok(!(await page.locator('article').innerText()).includes('|'))
    await fits()
    await shot(page, `mobile-q${i}`)
    if (i < picks.length - 1) await btn(page, '跳過').click()
  }
  for (const path of ['/', '/exam', '/practice/260', '/challenge', '/review', '/wrong', '/progress', '/430-vs-260', '/430-syllabus', '/about']) {
    await page.goto(BASE + path)
    await page.locator('h1').waitFor()
    await page.locator('[aria-busy]').waitFor({ state: 'detached' })
    await fits()
    await shot(page, `mobile${path.replace(/\//g, '-')}`)
  }
  await page.context().close()
})

await browser.close()
if (errors.length) {
  failures++
  console.error('page errors:', errors)
}
process.exit(failures ? 1 : 0)
