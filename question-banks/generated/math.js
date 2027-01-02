// Parametric math bank for the 430 (bachelor) and 260 (senior secondary) exams.
// Every answer is computed here; where cheap it is cross-checked by brute force.
import { generateBank, gcd, frac, table } from '../lib/build.js'

const RETRY = new Error('retry')
const need = (cond) => {
  if (!cond) throw RETRY
}
const check = (cond, msg) => {
  if (!cond) throw new Error(`math generator cross-check failed: ${msg}`)
}

let R = null
let REP = 0
let SHIFT = 0
const int = (lo, hi) => R.int(lo, hi)
const pick = (list) => R.pick(list)
const shuffle = (list) => R.shuffle(list)
const sample = (list, n) => R.sample(list, n)
const coin = () => R.next() < 0.5
const by = (lo, hi, step) => lo + step * int(0, Math.floor((hi - lo) / step))
/** Rotates through scenarios so repeated uses of one template read differently. */
const scene = (list) => list[(REP + SHIFT) % list.length]

const range = (lo, hi) => Array.from({ length: Math.max(0, hi - lo + 1) }, (_, i) => lo + i)
const sum = (list) => list.reduce((s, v) => s + v, 0)
const lcm = (a, b) => (a / gcd(a, b)) * b
const isInt = (x) => Number.isFinite(x) && Math.abs(x - Math.round(x)) < 1e-7
const whole = (x) => {
  need(isInt(x))
  return Math.round(x)
}
const fits = (x, dp = 2) => Number.isFinite(x) && Math.abs(x * 10 ** dp - Math.round(x * 10 ** dp)) < 1e-6
const tidy = (x, dp = 2) => {
  need(fits(x, dp))
  return Math.round(x * 10 ** dp) / 10 ** dp
}
const same = (a, b) => Math.abs(a - b) < 1e-6
const f = (x) => {
  check(fits(x, 3), `unclean number ${x}`)
  const v = Math.round(x * 1000) / 1000
  return v < 0 ? `−${-v}` : String(v)
}
const paren = (x) => (x < 0 ? `(${f(x)})` : f(x))
const pct = (x) => `${f(x)}%`
const mult = (p) => f(1 + p / 100)
const move = (p, up = '增加', down = '減少') => (p === 0 ? (up === '高' || up === '多' ? '相同' : '不變') : `${p > 0 ? up : down}${pct(Math.abs(p))}`)
const join = (list) => list.join('、')
const plus = (list) => list.map(f).join(' + ')

const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '-': '⁻', n: 'ⁿ', k: 'ᵏ', '+': '⁺', x: 'ˣ', m: 'ᵐ' }
const sup = (e) => [...String(e)].map((c) => SUP[c]).join('')
const pow = (b, e) => `${b}${sup(e)}`

const dur = (min) => {
  const h = Math.floor(min / 60)
  const m = min % 60
  if (!h) return `${m}分鐘`
  return m ? `${h}小時${m}分鐘` : `${h}小時`
}
const clock = (min) => {
  const h = Math.floor(min / 60)
  const m = min % 60
  const part = h < 12 ? '上午' : h < 13 ? '中午' : h < 18 ? '下午' : '晚上'
  const hh = h > 12 ? h - 12 : h
  return `${part}${hh}時${m ? `${m}分` : '正'}`
}

const nCr = (n, r) => {
  if (r < 0 || r > n) return 0
  let v = 1
  for (let i = 1; i <= r; i++) v = (v * (n - r + i)) / i
  return Math.round(v)
}
const nPr = (n, r) => (r < 0 || r > n ? 0 : range(0, r - 1).reduce((v, i) => v * (n - i), 1))

/** Counts r-subsets of 0..n-1 that satisfy pred. */
function countSubsets(n, r, pred = () => true) {
  let total = 0
  const cur = []
  const walk = (start) => {
    if (cur.length === r) {
      if (pred(cur)) total++
      return
    }
    for (let i = start; i <= n - (r - cur.length); i++) {
      cur.push(i)
      walk(i + 1)
      cur.pop()
    }
  }
  walk(0)
  return total
}

function countPerms(n, r, pred = () => true) {
  let total = 0
  const cur = []
  const used = new Array(n).fill(false)
  const walk = () => {
    if (cur.length === r) {
      if (pred(cur)) total++
      return
    }
    for (let i = 0; i < n; i++) {
      if (used[i]) continue
      used[i] = true
      cur.push(i)
      walk()
      cur.pop()
      used[i] = false
    }
  }
  walk()
  return total
}

/** Asserts that exactly one integer in [lo, hi] satisfies pred and returns it. */
function solve(lo, hi, pred, expected) {
  const hits = range(lo, hi).filter(pred)
  check(hits.length === 1 && same(hits[0], expected), `solve expected ${expected}, got ${hits.slice(0, 5)}`)
  return expected
}

const PEOPLE = ['陳先生', '李小姐', '黃先生', '何小姐', '梁先生', '林小姐', '吳先生', '鄭小姐', '張先生', '劉小姐', '周先生', '馮小姐']
const people = (n) => sample(PEOPLE, n)
const person = () => pick(PEOPLE)

// ---------- option builders ----------

function inferStep(ans, dp) {
  const a = Math.abs(ans)
  if (dp > 0) {
    if (a < 1) return dp >= 2 ? 0.05 : 0.1
    if (a < 10) return dp >= 2 && !fits(ans, 1) ? 0.25 : 0.5
    if (a < 100) return fits(ans, 0) ? 2 : 1
  }
  if (a <= 12) return 1
  if (a <= 40) return isInt(ans / 5) ? 5 : 2
  if (a <= 150) return isInt(ans / 10) ? 10 : isInt(ans / 5) ? 5 : 4
  const mag = 10 ** Math.floor(Math.log10(a))
  const base = a / mag >= 4 ? mag / 2 : mag / 5
  for (const s of [base, base / 2, mag / 10]) if (s >= 1 && isInt(ans / s)) return Math.round(s)
  const s = Math.max(1, Math.round(mag / 10))
  return s >= 10 && isInt(ans / 2) ? s - (s % 2) : s
}

/**
 * Numeric item. `mistakes` are values produced by typical errors, best first.
 * The rank of the answer among the four options is varied so it gives nothing away.
 */
function num(question, ans, mistakes, explanation, o = {}) {
  const dp = o.dp ?? 0
  const min = o.min ?? (dp ? 10 ** -dp : 1)
  const max = o.max ?? Infinity
  const show = o.show ?? ((v) => `${f(v)}${o.unit ?? ''}`)
  const norm = (v) => Math.round(v * 10 ** dp) / 10 ** dp
  check(fits(ans, dp), `answer ${ans} not clean in: ${question}`)
  const a = norm(ans)
  const step = o.step ?? inferStep(a, dp)
  const span = o.span ?? Math.max(Math.abs(a) * 1.5, step * 6)
  const ok = (v) => Number.isFinite(v) && fits(v, dp) && v >= min - 1e-9 && v <= max + 1e-9 && !same(v, a) && Math.abs(v - a) <= span
  const pool = []
  for (const m of mistakes) if (ok(m) && !pool.some((p) => same(p, m))) pool.push(norm(m))
  const lo = pool.filter((v) => v < a)
  const hi = pool.filter((v) => v > a)

  let k = int(0, 3)
  if (pool.length) {
    if (pool[0] < a) k = Math.max(k, 1)
    else k = Math.min(k, 2)
    if (pool.length > 1 && (pool[1] < a) === (pool[0] < a) && coin()) k = pool[0] < a ? Math.max(k, 2) : Math.min(k, 1)
  }
  const fill = (list, dir, want) => {
    const out = list.slice(0, want)
    for (let i = 1; out.length < want && i < 40; i++) {
      const v = norm(a + dir * step * i)
      if (ok(v) && !out.some((p) => Math.abs(p - v) < step / 2 - 1e-9)) out.push(v)
    }
    return out
  }
  let below = fill(lo, -1, k)
  const above = fill(hi, 1, 3 - below.length)
  if (below.length + above.length < 3) below = fill(lo, -1, 3 - above.length)
  const wrong = [...below, ...above].map(show)
  need(new Set([show(a), ...wrong]).size === 4)
  return { question, answer: show(a), wrong, explanation }
}

const money = (q, a, m, e, o = {}) => num(q, a, m, e, { unit: '元', ...o })
const percent = (q, a, m, e, o = {}) => num(q, a, m, e, { unit: '%', dp: isInt(a) ? 0 : 1, step: Math.abs(a) <= 10 ? 1 : Math.abs(a) <= 30 ? 2 : 5, ...o })
const change = (q, a, m, e, o = {}) =>
  num(q, a, m, e, { show: (v) => move(v, o.up, o.down), min: -95, dp: isInt(a) ? 0 : 1, step: Math.abs(a) <= 10 ? 2 : 5, ...o })
const time = (q, a, m, e, o = {}) => num(q, a, m, e, { show: dur, step: a >= 120 ? 30 : a >= 60 ? 15 : 5, ...o })
const at = (q, a, m, e, o = {}) => num(q, a, m, e, { show: clock, step: 15, min: 6 * 60, max: 23 * 60 + 50, span: 240, ...o })

const val = ([n, d]) => n / d
const fr = ([n, d]) => frac(n, d)
const raw = (n, d) => `${n}/${d}`
const eqf = (n, d) => (gcd(n, d) === 1 ? raw(n, d) : `${raw(n, d)} = ${frac(n, d)}`)
const addf = ([a, b], [c, d]) => red([a * d + c * b, b * d])
const mulf = ([a, b], [c, d]) => red([a * c, b * d])
const subf = (x, y) => addf(x, [-y[0], y[1]])
const red = ([n, d]) => {
  const g = gcd(n, d) || 1
  return [n / g, d / g]
}
const ONE = [1, 1]

/** Probability item shown as a reduced fraction. */
function prob(question, ans, mistakes, explanation, o = {}) {
  const a = red(ans)
  check(a[0] > 0 && a[0] < a[1], `probability ${a} in: ${question}`)
  const maxD = o.maxD ?? 200
  const ok = (m) => m && Number.isInteger(m[0]) && Number.isInteger(m[1]) && m[0] > 0 && m[0] < m[1] && red(m)[1] <= Math.max(maxD, a[1])
  const pool = []
  const push = (m) => {
    if (ok(m) && ![a, ...pool].some((p) => same(val(p), val(m)))) pool.push(red(m))
  }
  mistakes.forEach(push)
  const lo = pool.filter((v) => val(v) < val(a))
  const hi = pool.filter((v) => val(v) > val(a))
  let k = int(0, 3)
  if (pool.length) k = val(pool[0]) < val(a) ? Math.max(k, 1) : Math.min(k, 2)
  const d = a[1] < 8 ? a[1] * 2 : a[1]
  const n0 = (a[0] * d) / a[1]
  const gap = Math.max(1, Math.round(d / 12))
  const fill = (list, dir, want) => {
    const out = list.slice(0, want)
    for (let i = 1; out.length < want && i < 60; i++) {
      const m = [n0 + dir * gap * i, d]
      if (ok(m) && !out.some((p) => Math.abs(val(p) - val(m)) < gap / d / 2)) out.push(red(m))
    }
    return out
  }
  let below = fill(lo, -1, k)
  const above = fill(hi, 1, 3 - below.length)
  if (below.length + above.length < 3) below = fill(lo, -1, 3 - above.length)
  need(below.length + above.length === 3)
  return { question, answer: fr(a), wrong: [...below, ...above].map(fr), explanation }
}

/** Probability item shown as a decimal. */
const dec = (q, a, m, e, o = {}) => num(q, a, m, e, { dp: 2, min: 0.01, max: 0.99, step: 0.05, span: 1, ...o })

const normRatio = (r) => {
  const g = r.reduce((x, y) => gcd(x, y))
  return r.map((v) => v / g)
}
const rs = (r) => normRatio(r).join(':')

function ratio(question, ans, mistakes, explanation) {
  const a = normRatio(ans)
  const valid = (r) => r && r.length === a.length && r.every((v) => Number.isInteger(v) && v > 0)
  const cap = Math.max(30, ...a)
  const out = []
  const push = (r) => {
    if (!valid(r)) return
    const n = normRatio(r)
    if (n.some((v) => v > cap) || n.every((v) => v === 1)) return
    const s = n.join(':')
    if (s !== a.join(':') && !out.includes(s)) out.push(s)
  }
  mistakes.forEach(push)
  const tweaks = shuffle(a.flatMap((_, i) => [1, -1, 2, -2, 3].map((d) => a.map((v, j) => (i === j ? v + d : v)))))
  for (const t of tweaks) {
    if (out.length >= 3) break
    push(t)
  }
  need(out.length >= 3)
  return { question, answer: a.join(':'), wrong: out.slice(0, 3), explanation }
}

function txt(question, ans, wrongs, explanation) {
  const wrong = [...new Set(wrongs.filter((w) => w != null).map(String))].filter((w) => w !== String(ans))
  need(wrong.length >= 3)
  return { question, answer: String(ans), wrong: wrong.slice(0, 3), explanation }
}

const TOPICS = {}
/** Registers a topic: `hard` templates feed 430, `easy` templates feed 260. */
const topic = (slug, hard, easy) => {
  TOPICS[slug] = { 430: hard, 260: easy }
}
/** Rounds a would-be distractor to a tidy multiple. */
const near = (v, s) => Math.round(v / s) * s
const smallRatio = (lo = 1, hi = 9) => {
  const r = [int(lo, hi), int(lo, hi)]
  need(r[0] !== r[1] && gcd(r[0], r[1]) === 1)
  return r
}
const not = (p) => subf(ONE, p)
const prodF = (ps) => ps.reduce(mulf, ONE)
const powF = ([n, d], k) => red([n ** k, d ** k])
const checkF = (a, b, msg) => check(a[0] * b[1] === b[0] * a[1], `${msg}: ${a} vs ${b}`)
const ways = (q, a, m, e, unit = '種') => {
  const step = [120, 60, 40, 24, 20, 12, 10, 6, 5, 4, 3, 2].find((d) => d <= Math.max(2, a / 6) && a % d === 0) ?? 1
  return num(q, a, m, e, { unit, step, span: Math.max(a * 3, 12) })
}
const modPow = (b, e, m) => {
  let r = 1
  for (let i = 0; i < e; i++) r = (r * b) % m
  return r
}
const cycleOf = (b, m = 10) => {
  const seen = []
  let r = b % m
  while (!seen.includes(r)) {
    seen.push(r)
    r = (r * b) % m
  }
  return seen
}
const nth = (list, n) => list[(n - 1) % list.length]
const remText = (n, p) => `${n} ÷ ${p} = ${Math.floor(n / p)} 餘 ${n % p}${n % p === 0 ? `（餘0即取週期的最後一項）` : ''}`
const ROMAN = ['(i)', '(ii)', '(iii)']
const SUBSETS = [[0], [1], [2], [0, 1], [0, 2], [1, 2], [0, 1, 2]]
const subsetText = (s) => (s.length === 1 ? `只有${ROMAN[s[0]]}` : s.length === 2 ? `${ROMAN[s[0]]}和${ROMAN[s[1]]}` : '(i)、(ii)和(iii)')
/** Statements are [text, truth, reason]. */
function whichTrue(lead, stmts) {
  const order = shuffle(stmts)
  const truth = order.map((s, i) => (s[1] ? i : -1)).filter((i) => i >= 0)
  need(truth.length > 0)
  const ans = subsetText(truth)
  return txt(
    `${lead}\n${order.map((s, i) => `${ROMAN[i]} ${s[0]}`).join('\n')}`,
    ans,
    shuffle(SUBSETS.map(subsetText)),
    `${order.map((s, i) => `${ROMAN[i]}${s[1] ? '正確' : '錯誤'}：${s[2]}`).join('；')}。`,
  )
}
const chain = (ps) => ps.reduce((v, p) => (v * (100 + p)) / 100, 1)
const chainPct = (ps) => (chain(ps) - 1) * 100
const prodText = (ps) => ps.map(mult).join(' × ')
const coef = (k, v = 'x') => (k === 1 ? v : k === -1 ? `−${v}` : `${f(k)}${v}`)
const zhe = (pay) => `${pay % 10 === 0 ? '一二三四五六七八九'[pay / 10 - 1] : `${'一二三四五六七八九'[Math.floor(pay / 10) - 1]}${'一二三四五六七八九'[(pay % 10) - 1]}`}折`

// ---------- successive percentage change ----------


const SPEND = [
  (who) => [`${who}帶了一筆款項出差`, '第一天', '第二天', '第三天', '用去', '款項', '三天'],
  () => ['某部門獲批一筆活動經費', '籌備階段', '宣傳階段', '執行階段', '動用', '經費', '三個階段'],
  () => ['某倉庫存有一批應急物資', '第一週', '第二週', '第三週', '發放', '物資', '三週'],
  () => ['某基金會收到一筆捐款', '第一季', '第二季', '第三季', '撥出', '捐款', '三季'],
]
const TREND = [
  ['某款手提電腦的售價', '一月', '二月', '三月', '上升', '下跌'],
  ['某展覽館的入場人次', '2023年', '2024年', '2025年', '增加', '減少'],
  ['某公司的季度營業額', '第二季', '第三季', '第四季', '上升', '下跌'],
  ['某服務中心每月接獲的申請宗數', '四月', '五月', '六月', '增加', '減少'],
  ['某基金的單位價格', '第一年', '第二年', '第三年', '上升', '下跌'],
]

topic(
  'growth',
  [
    () => {
      const [s, t1, t2, t3, v, , span] = scene(SPEND)(person())
      const ps = [pick([10, 20, 25, 40, 50]), pick([10, 20, 25, 40, 50]), pick([20, 25, 50, 60, 75])]
      const left = tidy(chain(ps.map((p) => -p)) * 100, 1)
      need(sum(ps) !== 100 - left && new Set(ps).size === 3 && left >= 10)
      return percent(
        `${s}，${t1}${v}了其中的${ps[0]}%，${t2}${v}了餘下部分的${ps[1]}%，${t3}再${v}了當時餘下部分的${ps[2]}%。這${span}合共${v}了原來的百分之幾？`,
        100 - left,
        [sum(ps) < 100 ? sum(ps) : null, left, 100 - (100 - ps[0]) * (1 - ps[1] / 100)],
        `每次都按當時餘額計算，餘下比例 = ${prodText(ps.map((p) => -p))} = ${f(left / 100)}，即餘下${pct(left)}。所以合共${v}了 100% − ${pct(left)} = ${pct(100 - left)}，不能把三個百分數直接相加。`,
      )
    },
    () => {
      const [s, t1, t2, t3, up, down] = scene(TREND)
      const ps = [pick([10, 20, 25, 50]), -pick([10, 20, 40, 50]), pick([10, 20, 25, -20, 50])]
      const c = tidy(chainPct(ps), 1)
      need(c !== 0 && c !== sum(ps) && Math.abs(c) < 60)
      return change(
        `${s}在${t1}${move(ps[0], up, down)}，${t2}比${t1}${move(ps[1], up, down)}，${t3}比${t2}${move(ps[2], up, down)}。與這三次變動之前相比，${t3}的數字有何變化？`,
        c,
        [sum(ps), -c, chainPct(ps.slice(0, 2)), c + 4],
        `連續變動要把倍數相乘：${prodText(ps)} = ${f(chain(ps))}，即為原來的${pct(100 + c)}，所以${move(c, up, down)}。`,
        { up, down },
      )
    },
    () => {
      const [s, a, b, c] = scene([
        ['某巴士路線', '票價', '乘客人次', '票務總收入'],
        ['某博物館', '門票價格', '入場人次', '門票總收入'],
        ['某機構', '員工人數', '人均培訓開支', '培訓總開支'],
        ['某停車場', '每小時收費', '總泊車時數', '總收入'],
      ])
      const p = pick([10, 20, 25, 50, 60])
      const q = -pick([10, 20, 25, 40, 50])
      const r = tidy(chainPct([p, q]), 1)
      need(r !== 0 && r !== p + q)
      return change(
        `${s}的${a}${move(p)}，同期${b}${move(q)}。${c}等於${a}乘以${b}，那麼${c}有何變化？`,
        r,
        [p + q, -r, 0],
        `${c}變為原來的 ${mult(p)} × ${mult(q)} = ${f(chain([p, q]))} 倍，所以${move(r)}。`,
      )
    },
    () => {
      const p = pick([20, 25, 60, 100, -20, -50, -60, -75, 150])
      const back = tidy((100 / (100 + p) - 1) * 100, 1)
      const [s, up, down] = scene([
        ['某商品的價格', '上調', '下調'],
        ['某部門的每月用紙量', '增加', '減少'],
        ['某網站的每日瀏覽量', '上升', '下跌'],
      ])
      const dir = p > 0 ? down : up
      return percent(
        `${s}${move(p, up, down)}後，要${dir}百分之幾，才能回復到原來的水平？`,
        Math.abs(back),
        [Math.abs(p), Math.abs(back) / 2, 100 - Math.abs(back), Math.abs(p) - Math.abs(back)],
        `設原來為100，變動後為${100 + p}。回復到100須改變${Math.abs(p)}，以變動後的${100 + p}為基數：${Math.abs(p)} ÷ ${100 + p} = ${pct(Math.abs(back))}。`,
        { max: p > 0 ? 95 : Infinity },
      )
    },
    () => {
      const base = by(2000, 12000, 1000)
      const ps = [pick([10, 20, 25, 50]), -pick([10, 20, 25, 50])]
      const end = whole(base * chain(ps))
      const [s, u] = scene([
        ['某培訓計劃的參加人數', '人'],
        ['某款辦公設備的售價', '元'],
        ['某熱線每月接聽的來電數目', '宗'],
      ])
      return num(
        `${s}先${move(ps[0])}，其後再${move(ps[1])}，現為${end}${u}。變動前的數字是多少？`,
        base,
        [end * (1 - sum(ps) / 100), end * chain(ps.map((p) => -p)), end * (1 + -ps[1] / 100), base * (1 + ps[0] / 100)],
        `設變動前為x，則 x × ${prodText(ps)} = ${end}，x = ${end} ÷ ${f(chain(ps))} = ${base}。`,
        { unit: u },
      )
    },
  ],
  [
    () => {
      const [s, t1, t2, , up, down] = scene(TREND)
      const ps = [pick([10, 20, 30, 50]), pick([-10, -20, -30, -50, 10, 20, 40])]
      const c = tidy(chainPct(ps), 1)
      need(c !== 0 && c !== sum(ps) && ps[0] !== -ps[1])
      return change(
        `${s}在${t1}${move(ps[0], up, down)}，在${t2}再${move(ps[1], up, down)}。與兩次變動前相比，整體有何變化？`,
        c,
        [sum(ps), -c, 0],
        `連續變動要把倍數相乘：${prodText(ps)} = ${f(chain(ps))}，即${move(c, up, down)}。`,
        { up, down },
      )
    },
    () => {
      const [s, t1, t2, , v, w] = scene(SPEND)(person())
      const p = pick([10, 20, 25, 30, 40, 50, 60])
      const q = pick([20, 25, 40, 50, 75])
      const left = tidy(chain([-p, -q]) * 100, 1)
      need(p + q < 100 && p !== q)
      return percent(
        `${s}，${t1}${v}了其中的${p}%，${t2}${v}了餘下部分的${q}%。最後餘下的${w}是原來的百分之幾？`,
        left,
        [100 - p - q, 100 - left, p + q],
        `餘下比例 = ${prodText([-p, -q])} = ${f(left / 100)}，即${pct(left)}。第二次是按當時餘下的部分計算。`,
      )
    },
    () => {
      const base = by(400, 3000, 200)
      const ps = [pick([10, 20, 25, 50]), -pick([10, 20, 25, 50])]
      const end = whole(base * chain(ps))
      const item = scene(['一部打印機', '一張辦公椅', '一部投影機', '一部碎紙機'])
      return money(
        `${item}原價${base}元，先加價${ps[0]}%，其後再按新價格減價${-ps[1]}%。現價是多少？`,
        end,
        [base * (1 + sum(ps) / 100), base, base * (1 + ps[0] / 100), base * (1 + ps[1] / 100)],
        `加價後為 ${base} × ${mult(ps[0])} = ${f((base * (100 + ps[0])) / 100)}元，再減價後為 ${f((base * (100 + ps[0])) / 100)} × ${mult(ps[1])} = ${end}元。`,
      )
    },
    () => {
      const p = pick([10, 20, 30, 50])
      const c = (p * p) / 100
      const s = scene(['某股票的價格', '某酒店的房租', '某原料的批發價', '某航線的機票價格'])
      const first = coin()
      return change(
        `${s}先${first ? `上升${p}%，其後下跌${p}%` : `下跌${p}%，其後上升${p}%`}。與原來相比，最終價格有何變化？`,
        -c,
        [0, c, -2 * c, -p],
        `${prodText(first ? [p, -p] : [-p, p])} = ${f(chain([p, -p]))}。兩次變動的基數不同，結果必定低於原來，即下跌${pct(c)}。`,
        { up: '上升', down: '下跌' },
      )
    },
    () => {
      const r = pick([10, 20, 50])
      const base = by(500, 5000, 500)
      const end = whole(base * chain([r, r]))
      const [s, u] = scene([
        ['某網上服務的登記用戶', '名'],
        ['某回收站的廢紙收集量', '公斤'],
        ['某社區中心的活動人次', '人次'],
      ])
      return num(
        `${s}今年為${base}${u}。若其後連續兩年每年都比上一年增長${r}%，兩年後是多少？`,
        end,
        [(base * (100 + 2 * r)) / 100, (base * (100 + r)) / 100, end - base],
        `${base} × ${mult(r)} × ${mult(r)} = ${end}。第二年的增長以第一年後的${f((base * (100 + r)) / 100)}為基數。`,
        { unit: u },
      )
    },
  ],
)

// ---------- percentage reasoning ----------

topic(
  'percent',
  [
    () => {
      const share = pick([20, 25, 40, 50, 60])
      const p = pick([20, 25, 50, 100, -20, -50])
      const q = pick([-50, -25, -20, 20, 25, 50, 100])
      need(p !== q)
      const x = (share * (100 + p)) / 100
      const y = ((100 - share) * (100 + q)) / 100
      const ans = tidy((x / (x + y)) * 100, 1)
      need(isInt(ans * 2) && Math.abs(ans - share) >= 3)
      const [all, a, b] = scene([
        ['某部門收到的申請', '網上申請', '親臨遞交的申請'],
        ['某圖書館的借閱量', '電子書', '紙本書'],
        ['某公司的訂單', '海外訂單', '本地訂單'],
      ])
      return percent(
        `去年${all}中，${a}佔${share}%，其餘為${b}。今年${a}${move(p)}，${b}${move(q)}。今年${a}佔總數的百分之幾？`,
        ans,
        [x, share + p, share, 100 - ans],
        `設去年總數為100，則今年${a}為 ${share} × ${mult(p)} = ${f(x)}，${b}為 ${100 - share} × ${mult(q)} = ${f(y)}。佔比 = ${f(x)} ÷ ${f(x + y)} = ${pct(ans)}。`,
        { max: 95 },
      )
    },
    () => {
      const w = pick([20, 25, 40, 60, 75, 80])
      const p = pick([10, 15, 20, 30, 40])
      const q = pick([-20, -10, -5, 5, 10])
      need(p !== q)
      const ans = tidy((w * p + (100 - w) * q) / 100, 1)
      need(ans !== 0 && ans !== (p + q) / 2)
      const [a, b, what] = scene([
        ['甲分處', '乙分處', '某機構處理的個案總數'],
        ['本地業務', '外地業務', '某公司的總收入'],
        ['日間課程', '夜間課程', '某學院的學員總數'],
      ])
      return change(
        `去年${a}佔${what}的${w}%，其餘來自${b}。今年${a}的部分${move(p)}，${b}的部分${move(q)}。今年${what}比去年有何變化？`,
        ans,
        [(p + q) / 2, p + q, ((100 - w) * p + w * q) / 100, ans * 2],
        `整體變動須按比重加權：${w}% × ${p}% + ${100 - w}% × (${q < 0 ? '−' : ''}${Math.abs(q)}%) = ${f(ans)}%，即${move(ans)}。`,
      )
    },
    () => {
      const w = pick([20, 25, 40, 50, 60, 75])
      const p = pick([5, 10, 20, 30, 40])
      const q = pick([-20, -10, 0, 5, 10, 15, 20, 30])
      need(q !== 0 && Math.abs(p - q) >= 10)
      const all = tidy((w * p + (100 - w) * q) / 100, 1)
      need(all > 0)
      solve(-100, 100, (t) => same(w * p + (100 - w) * t, all * 100), q)
      const [a, b, what] = scene([
        ['固定開支', '變動開支', '總開支'],
        ['本地訪客', '外地訪客', '訪客總數'],
        ['甲產品', '乙產品', '總銷量'],
      ])
      return change(
        `${what === '訪客總數' ? '某博物館' : '某公司'}去年的${what}只由${a}和${b}組成，其中${a}佔${w}%。今年${a}增加${p}%，${what}整體增加${f(all)}%。今年${b}有何變化？`,
        q,
        [all - p, 2 * all - p, all - (w * p) / 100, -q],
        `設去年總數為100，今年增加${f(all)}，其中${a}增加 ${w} × ${p}% = ${f((w * p) / 100)}。餘下 ${f(all - (w * p) / 100)} 來自${b}：${f(all - (w * p) / 100)} ÷ ${100 - w} = ${f(q)}%。`,
      )
    },
    () => {
      const p = pick([20, 25, 50, 60, -20, -25, -50])
      const q = pick([25, 60, -20, -50, -60, 100, 150])
      const r = tidy(chainPct([p, q]), 1)
      need(r !== 0 && r !== p + q && r > -80 && r < 100)
      const [what, up, down] = scene([
        ['月薪', '高', '低'],
        ['藏書量', '多', '少'],
        ['年度預算', '多', '少'],
      ])
      const names = what === '月薪' ? ['甲', '乙', '丙'] : what === '藏書量' ? ['甲館', '乙館', '丙館'] : ['甲部門', '乙部門', '丙部門']
      return change(
        `${names[0]}的${what}比${names[1]}${move(p, up, down)}，${names[1]}的${what}比${names[2]}${move(q, up, down)}。${names[0]}的${what}與${names[2]}相比如何？`,
        r,
        [p + q, -r, (100 / (100 + r) - 1) * 100, 0],
        `設${names[2]}為1，則${names[1]}為${mult(q)}，${names[0]}為 ${prodText([q, p])} = ${f(chain([p, q]))}，所以${names[0]}比${names[2]}${move(r, up, down)}。`,
        { up, down },
      )
    },
    () => {
      const n = by(200, 800, 40)
      const r1 = pick([60, 65, 70, 75, 80, 85])
      const d = pick([4, 5, 6, 8, 10])
      const extra = whole((n * d) / 100)
      const pass2 = whole((n * (r1 + d)) / 100)
      need(r1 + d < 100)
      const s = scene(['筆試', '體能測試', '電腦操作考核'])
      return num(
        `某次${s}的合格率為${r1}%。覆核後，有${extra}名原本不合格的考生改為合格，合格率升至${r1 + d}%。覆核後共有多少名考生合格？`,
        pass2,
        [n, (n * r1) / 100, n - pass2, extra * 10],
        `${extra}人相當於總人數的 ${r1 + d}% − ${r1}% = ${d}%，總人數 = ${extra} ÷ ${d}% = ${n}。覆核後合格人數 = ${n} × ${r1 + d}% = ${pass2}。`,
        { unit: '人' },
      )
    },
  ],
  [
    () => {
      const p = pick([25, 100, -20, -50, -60, 150, -75, 300])
      const back = (100 / (100 + p) - 1) * 100
      const [a, b] = people(2)
      const what = scene(['月薪', '藏書數目', '存款'])
      return percent(
        `${a}的${what}比${b}${move(p, '多', '少')}。那麼${b}的${what}比${a}${p > 0 ? '少' : '多'}百分之幾？`,
        Math.abs(back),
        [Math.abs(p), 100 - Math.abs(p), Math.abs(back) * 2, 100 + p],
        `設${b}為100，則${a}為${100 + p}，相差${Math.abs(p)}。以${a}為比較基數：${Math.abs(p)} ÷ ${100 + p} = ${pct(Math.abs(back))}。`,
        { max: p > 0 ? 95 : Infinity },
      )
    },
    () => {
      const p = pick([10, 20, 25, 50, -20, -25, -40])
      const base = by(1200, 9000, 400)
      const end = whole((base * (100 + p)) / 100)
      const [s, u] = scene([
        ['某款冷氣機的售價', '元'],
        ['某課程的學費', '元'],
        ['某活動的報名人數', '人'],
      ])
      return num(
        `${s}${move(p)}後為${end}${u}。調整前是多少？`,
        base,
        [(end * (100 - p)) / 100, (end * (100 + p)) / 100, base + (end - base) / 2],
        `調整後是原來的${100 + p}%，所以原來 = ${end} ÷ ${mult(p)} = ${base}。`,
        { unit: u },
      )
    },
    () => {
      const p = pick([20, 25, 40, 50, 60])
      const q = pick([10, 20, 25, 30, 40, 50])
      const n = by(200, 1200, 100)
      need(p !== q)
      const ans = whole((n * p * q) / 10000)
      const [a, b] = scene([
        ['女員工', '持有碩士學位'],
        ['前線人員', '懂葡語'],
        ['技術人員', '曾參加管理培訓'],
      ])
      return num(
        `某機構有${n}名員工，其中${p}%是${a}，而${a}中有${q}%${b}。該機構有多少名${b}的${a}？`,
        ans,
        [(n * q) / 100, (n * (100 - p) * q) / 10000, (n * p) / 100, ans * 2],
        `先求該類員工：${n} × ${p}% = ${(n * p) / 100}人，再求其中所佔人數：${(n * p) / 100} × ${q}% = ${ans}人。`,
        { unit: '人' },
      )
    },
    () => {
      const p = pick([15, 20, 25, 30, 35, 40])
      const q = pick([10, 15, 20, 25, 30])
      need(p + q < 90 && p !== q)
      const total = by(8000, 30000, 1000)
      const left = whole((total * (100 - p - q)) / 100)
      const who = person()
      return money(
        `${who}每月把收入的${p}%用於租金、${q}%用於膳食，餘下${left}元。${who}的每月收入是多少？`,
        total,
        [near((left * (100 + p + q)) / 100, 500), near((left * 100) / (100 - p), 500), (left * 100) / (p + q)],
        `餘下部分佔收入的 100% − ${p}% − ${q}% = ${100 - p - q}%，所以收入 = ${left} ÷ ${100 - p - q}% = ${total}元。`,
      )
    },
    () => {
      const d = pick([4, 5, 8, 10, 12, 15, 20])
      const n = by(150, 900, 50)
      const diff = whole((n * d) / 100)
      const [s, u] = scene([
        ['某熱線本月接獲的查詢', '宗'],
        ['某診所本月的診症人次', '人次'],
        ['某車隊本月的耗油量', '公升'],
      ])
      return num(
        `${s}比上月多${diff}${u}，增幅為${d}%。本月的數字是多少？`,
        n + diff,
        [n, n - diff, diff * 10 === n ? n + 2 * diff : diff * 10],
        `上月 = ${diff} ÷ ${d}% = ${n}，本月 = ${n} + ${diff} = ${n + diff}。`,
        { unit: u },
      )
    },
  ],
)

// ---------- ratio after change ----------

const PAIRS = [
  ['某部門', '男職員', '女職員'],
  ['某培訓班', '本地學員', '外地學員'],
  ['某圖書館', '中文書', '外文書'],
  ['某車隊', '電動車', '燃油車'],
  ['某服務中心', '全職員工', '兼職員工'],
]
const pairIntro = (s, a, b, r) => `${s}的${a}與${b}數量之比為${r.join(':')}`

topic(
  'ratio',
  [
    () => {
      const r = [int(2, 8), int(2, 8), int(2, 8)]
      need(r.reduce(gcd) === 1 && new Set(r).size >= 2)
      const ps = [pick([20, 25, 50, -20, -25]), pick([-50, -20, -25, 10, 20]), pick([0, 50, -10, 25, -40])]
      const n = normRatio(r.map((v, i) => v * (100 + ps[i])))
      need(Math.max(...n) <= 30 && n.join() !== r.join())
      const [s, names] = scene([
        ['某部門三個小組的人數', ['甲組', '乙組', '丙組']],
        ['某倉庫三類物資的存量', ['甲類', '乙類', '丙類']],
        ['某機構三項開支', ['租金', '薪金', '雜費']],
      ])
      const desc = names.map((nm, i) => `${nm}${move(ps[i])}`).join('，')
      return ratio(
        `${s}（${join(names)}）之比為${r.join(':')}。其後${desc}。變動後三者之比是多少？`,
        n,
        [normRatio(r.map((v, i) => v * (100 - ps[i]))), [n[1], n[0], n[2]], [n[0], n[2], n[1]], [n[2], n[1], n[0]]],
        `各項分別乘以變動後的倍數：${r.map((v, i) => `${v} × ${mult(ps[i])}`).join(' : ')} = ${r.map((v, i) => f((v * (100 + ps[i])) / 100)).join(' : ')}，化為最簡整數比即${n.join(':')}。`,
      )
    },
    () => {
      const r1 = smallRatio(2, 9)
      const k = int(3, 12)
      const [x, y] = r1.map((v) => v * k)
      const t = int(3, 15)
      need(x - t > 5)
      const r2 = normRatio([x - t, y + t])
      need(Math.max(...r2) <= 11 && x + y <= 150)
      solve(1, 400, (m) => (r1[0] * m - t) * r2[1] === (r1[1] * m + t) * r2[0], k)
      const [intro, a, b, u, v] = scene([
        ['某部門的職員分屬甲、乙兩組。', '甲組', '乙組', '人', '調往'],
        ['某批檔案分存於兩個檔案櫃。', '甲櫃', '乙櫃', '份', '移到'],
        ['某批貨物分存於甲、乙兩個倉庫。', '甲倉', '乙倉', '箱', '運往'],
      ])
      return num(
        `${intro}${a}與${b}的${u === '人' ? '人數' : '存量'}之比原為${r1.join(':')}。把${a}的${t}${u}${v}${b}後，比例變為${r2.join(':')}。${a}原有多少${u}？`,
        x,
        [y, x - t, x + y, y + t],
        `調動前後總數不變。${a}所佔比例由 ${r1[0]}/${sum(r1)} 變為 ${r2[0]}/${sum(r2)}，減少了總數的${fr(subf([r1[0], sum(r1)], [r2[0], sum(r2)]))}，即${t}${u}。總數 = ${x + y}，${a}原有 ${x + y} × ${r1[0]}/${sum(r1)} = ${x}。`,
        { unit: u },
      )
    },
    () => {
      const r1 = smallRatio(2, 9)
      const k = int(4, 15)
      const [x, y] = r1.map((v) => v * k)
      const t = int(4, 24)
      const r2 = normRatio([x, y + t])
      need(Math.max(...r2) <= 12 && x + y < 200)
      solve(1, 400, (m) => r1[0] * m * r2[1] === (r1[1] * m + t) * r2[0], k)
      const [s, a, b] = scene(PAIRS)
      const m = lcm(r1[0], r2[0])
      const [u1, u2] = [(r1[1] * m) / r1[0], (r2[1] * m) / r2[0]]
      return num(
        `${pairIntro(s, a, b, r1)}。其後${a}數目不變，${b}增加了${t}，兩者之比變為${r2.join(':')}。${a}的數量是多少？`,
        x,
        [y, y + t, x + t],
        `${a}不變，${m === r1[0] && m === r2[0] ? `比例由${m}:${u1}變為${m}:${u2}` : `把其份數統一為${m}，即由${m}:${u1}變為${m}:${u2}`}。${b}增加的${u2 - u1}份對應${t}，所以${a} = ${t} ÷ ${u2 - u1} × ${m} = ${x}。`,
      )
    },
    () => {
      const d = pick([3, 4, 5, 6, 8])
      const n = pick([1, 1, 2, 3])
      need(gcd(n, d) === 1 && n * 2 < d)
      const after = pick([[1, 1], [1, 1], [2, 1], [3, 2], [1, 2], [3, 4], [4, 3]])
      const X = after[0] * d
      const Y = after[1] * (d - n) - after[0] * n
      need(Y > 0)
      const ans = normRatio([X, Y])
      need(Math.max(...ans) <= 20 && ans[0] !== ans[1])
      check((X * (d - n)) * after[1] === (Y * d + X * n) * after[0], 'transfer ratio')
      const [a, b] = people(2)
      const what = scene(['藏書', '積分', '代用券'])
      const rel = after[0] === after[1] ? `兩人的${what}一樣多` : `${a}與${b}的${what}之比變為${after.join(':')}`
      return ratio(
        `${a}把自己${what}的${n}/${d}送給${b}後，${rel}。原來${a}與${b}的${what}之比是多少？`,
        ans,
        [[X, after[1] * (d - n)], [ans[1], ans[0]], [d * after[0], (d - n) * after[1]], [d, d - n]],
        `設${a}原有${d * after[0]}份，交出${n * after[0]}份後剩${(d - n) * after[0]}份，此時${b}有${(d - n) * after[1]}份，所以${b}原有 ${(d - n) * after[1]} − ${n * after[0]} = ${Y}份。原來之比 = ${X}:${Y}${ans[0] !== X ? ` = ${ans.join(':')}` : ''}。`,
      )
    },
    () => {
      const r1 = smallRatio(2, 8)
      const p = pick([10, 20, 25, 50, -20, -25, -50])
      const q = pick([10, 20, 25, 40, 50, 60, -20, -25, -40, -50])
      need(p !== q)
      const r2 = normRatio([r1[0] * (100 + p), r1[1] * (100 + q)])
      need(Math.max(...r2) <= 15)
      solve(-99, 300, (t) => r1[0] * (100 + p) * r2[1] === r1[1] * (100 + t) * r2[0], q)
      const [a, b] = scene([
        ['甲產品的銷量', '乙產品的銷量'],
        ['網上查詢宗數', '電話查詢宗數'],
        ['甲區用電量', '乙區用電量'],
      ])
      return change(
        `去年${a}與${b}之比為${r1.join(':')}。今年${a}${move(p)}，兩者之比變為${r2.join(':')}。今年${b}有何變化？`,
        q,
        [-q, p, (100 * (r2[1] - r1[1])) / r1[1], q - p],
        `設去年兩者為${r1[0]}和${r1[1]}。今年前者為 ${r1[0]} × ${mult(p)} = ${f((r1[0] * (100 + p)) / 100)}，按新比${r2.join(':')}，後者為 ${f((r1[1] * (100 + q)) / 100)}。與${r1[1]}相比即${move(q)}。`,
      )
    },
  ],
  [
    () => {
      const r = smallRatio(2, 9)
      const p = pick([10, 20, 25, 50, -20, -25])
      const q = pick([-50, -25, -20, -10, 20, 50])
      need(p !== q)
      const n = normRatio([r[0] * (100 + p), r[1] * (100 + q)])
      need(Math.max(...n) <= 25)
      const [s, a, b] = scene(PAIRS)
      return ratio(
        `${pairIntro(s, a, b, r)}。若${a}${move(p)}，${b}${move(q)}，新的比例是多少？`,
        n,
        [normRatio([r[0] * (100 + q), r[1] * (100 + p)]), [n[1], n[0]], r],
        `新比 = ${r[0]} × ${mult(p)} : ${r[1]} × ${mult(q)} = ${f((r[0] * (100 + p)) / 100)} : ${f((r[1] * (100 + q)) / 100)}，化簡得${n.join(':')}。`,
      )
    },
    () => {
      const r = smallRatio(2, 9)
      const k = int(4, 14)
      const t = int(3, 15)
      const [x, y] = r.map((v) => v * k)
      need(x > t + 5)
      const n = normRatio([x - t, y + t])
      need(Math.max(...n) <= 15)
      const [a, b, u, what] = scene([
        ['甲組', '乙組', '人', '人數'],
        ['甲倉', '乙倉', '箱', '存貨'],
        ['上午時段', '下午時段', '個', '預約名額'],
      ])
      return ratio(
        `${a}和${b}的${what}合共${x + y}${u}，兩者之比為${r.join(':')}。若從${a}調${t}${u}到${b}，新的比例是多少？`,
        n,
        [normRatio([x - t, y]), normRatio([x + t, Math.max(1, y - t)]), [n[1], n[0]], normRatio([x, y + t])],
        `原來分別為${x}和${y}。調動後為 ${x} − ${t} = ${x - t} 和 ${y} + ${t} = ${y + t}，比為${n.join(':')}。`,
      )
    },
    () => {
      const r = smallRatio(2, 9)
      const k = int(3, 12)
      const t = int(4, 20)
      const [x, y] = r.map((v) => v * k)
      const n = normRatio([x + t, y])
      need(Math.max(...n) <= 12)
      const [s, a, b] = scene(PAIRS)
      return ratio(
        `${pairIntro(s, a, b, r)}，合共${x + y}。其後${a}增加了${t}，${b}不變。新的比例是多少？`,
        n,
        [normRatio([x, y + t]), [r[0] + t, r[1]], [n[1], n[0]], normRatio([x + t, y + t])],
        `原來${a} = ${x + y} × ${r[0]}/${sum(r)} = ${x}，${b} = ${y}。增加後為 ${x + t}:${y}，化簡得${n.join(':')}。`,
      )
    },
    () => {
      const r = smallRatio(3, 9)
      const s = sum(r)
      const k = int(6, 20)
      const ans = s * k
      const wrongs = shuffle(range(ans - 25, ans + 25).filter((v) => v % s !== 0 && (v % r[0] === 0 || v % r[1] === 0)))
      const [place, a, b] = scene(PAIRS)
      check(wrongs.slice(0, 3).every((v) => v % s !== 0), 'ratio multiple')
      return txt(
        `${pairIntro(place, a, b, r)}。下列哪一個可能是兩者的總數？`,
        ans,
        wrongs,
        `總數相當於 ${r[0]} + ${r[1]} = ${s} 份，必須是${s}的倍數。${ans} = ${s} × ${k}，其餘各數都不能被${s}整除。`,
      )
    },
    () => {
      const r = smallRatio(2, 9)
      const k = by(200, 1500, 100)
      const diff = Math.abs(r[0] - r[1]) * k
      const [a, b] = people(2)
      const what = scene(['分配一筆獎金', '分配一筆津貼', '分攤一筆運費'])
      const big = r[0] > r[1] ? a : b
      const small = r[0] > r[1] ? b : a
      return money(
        `${a}與${b}按${r.join(':')}的比例${what}，${big}的份額比${small}多${diff}元。這筆款項總共多少元？`,
        sum(r) * k,
        [Math.max(...r) * k, Math.min(...r) * k, diff * sum(r), (sum(r) + 1) * k],
        `相差 ${Math.max(...r)} − ${Math.min(...r)} = ${Math.abs(r[0] - r[1])} 份，即${diff}元，每份${k}元。總額 = ${sum(r)} × ${k} = ${sum(r) * k}元。`,
      )
    },
  ],
)

// ---------- compound ratios ----------

function linkRatios() {
  const [a, b] = smallRatio(2, 7)
  const [c, d] = smallRatio(2, 7)
  need(b !== c)
  const m = lcm(b, c)
  const r = normRatio([(a * m) / b, m, (d * m) / c])
  need(Math.max(...r) <= 30)
  return { a, b, c, d, m, r }
}
const linkText = ({ a, b, c, d, m, r }) =>
  `把共同項統一為${b}和${c}的最小公倍數${m}：${a}:${b} = ${(a * m) / b}:${m}，${c}:${d} = ${m}:${(d * m) / c}，所以連比為${r.join(':')}`
const TRIOS = [
  ['甲、乙、丙三個部門的預算', ['甲', '乙', '丙'], '萬元'],
  ['甲、乙、丙三區的綠化面積', ['甲', '乙', '丙'], '公頃'],
  ['甲、乙、丙三條路線的每日班次', ['甲', '乙', '丙'], '班'],
]

topic(
  'compound',
  [
    () => {
      const L = linkRatios()
      const k = int(2, 12)
      const total = sum(L.r) * k
      need(total <= 600)
      const [s, n, u] = scene(TRIOS)
      const i = pick([0, 2])
      return num(
        `關於${s}：${n[0]}與${n[1]}之比為${L.a}:${L.b}，${n[1]}與${n[2]}之比為${L.c}:${L.d}。三者合共${total}${u}，${n[i]}是多少${u}？`,
        L.r[i] * k,
        [L.r[2 - i] * k, L.r[1] * k, (total * (i ? L.d : L.a)) / (L.a + L.b + L.d), (total * (i ? L.d : L.a)) / (L.a + L.b + L.c + L.d)],
        `${linkText(L)}。${n[i]} = ${total} × ${L.r[i]}/${sum(L.r)} = ${L.r[i] * k}。`,
        { unit: u },
      )
    },
    () => {
      const h = smallRatio(2, 7)
      const e = smallRatio(2, 7)
      const out = normRatio([h[0] * e[0], h[1] * e[1]])
      need(Math.max(...out) <= 25 && out.join() !== h.join() && out.join() !== e.join() && out[0] !== out[1])
      const [w, x, y, z] = scene([
        ['甲、乙兩個部門', '員工人數', '處理文件總數', '人均處理文件數目'],
        ['甲、乙兩個農場', '耕地面積', '總產量', '每公頃產量'],
        ['甲、乙兩間工場', '機器數目', '每日總產量', '每部機器的日產量'],
      ])
      return ratio(
        `${w}的${x}之比為${h.join(':')}，${y}之比為${out.join(':')}。甲與乙的${z}之比是多少？`,
        e,
        [normRatio([h[0] * out[0], h[1] * out[1]]), [e[1], e[0]], out, h],
        `${z} = ${y} ÷ ${x}，所以比為 ${out[0]}/${h[0]} : ${out[1]}/${h[1]} = ${out[0] * h[1]}:${out[1] * h[0]}${gcd(out[0] * h[1], out[1] * h[0]) > 1 ? ` = ${e.join(':')}` : ''}。`,
      )
    },
    () => {
      const c1 = int(2, 9)
      const c2 = int(2, 9)
      const t1 = pick([6, 8, 9, 10, 12])
      const t2 = pick([3, 4, 5, 6, 8])
      need(c1 !== c2 && t1 !== t2)
      const r = normRatio([c1 * t1, c2 * t2])
      need(r[0] !== r[1] && sum(r) <= 20 && rs([c1, c2]) !== r.join(':'))
      const k = by(1000, 6000, 500)
      const [a, b] = people(2)
      return money(
        `${a}出資${c1}萬元、為期${t1}個月，${b}出資${c2}萬元、為期${t2}個月，合營一項生意。利潤按「出資額 × 出資月數」的比例分配，總利潤為${sum(r) * k}元。${a}可分得多少？`,
        r[0] * k,
        [r[1] * k, near((sum(r) * k * c1) / (c1 + c2), 500), near((sum(r) * k * t1) / (t1 + t2), 500), (sum(r) * k) / 2],
        `分配比 = (${c1} × ${t1}) : (${c2} × ${t2}) = ${r.join(':')}。${a}分得 ${sum(r) * k} × ${r[0]}/${sum(r)} = ${r[0] * k}元。`,
        { max: sum(r) * k - k },
      )
    },
    () => {
      const [p, q, s] = sample([2, 3, 4, 5, 6], 3)
      const m = [p, q, s].reduce(lcm)
      const r = normRatio([m / p, m / q, m / s])
      need(Math.max(...r) <= 30)
      const form = scene([
        `若 ${p}x = ${q}y = ${s}z（x、y、z均為正數），x:y:z 等於多少？`,
        `甲做${p}天的工作量，等於乙做${q}天的工作量，也等於丙做${s}天的工作量。甲、乙、丙三人的工作效率之比是多少？`,
        `同一筆款項剛好可買${p}件甲商品，或${q}件乙商品，或${s}件丙商品。甲、乙、丙三種商品的單價之比是多少？`,
      ])
      return ratio(
        form,
        r,
        [normRatio([p, q, s]), [r[2], r[1], r[0]], normRatio([q * s, p * q, p * s]), [r[1], r[0], r[2]]],
        `所求的量與題中三個數成反比，即 1/${p} : 1/${q} : 1/${s}。同乘以公倍數${m}，得${r.join(':')}。`,
      )
    },
    () => {
      const w1 = int(4, 12)
      const h1 = pick([6, 8, 9, 10])
      const d1 = int(6, 20)
      const w2 = int(4, 15)
      const h2 = pick([5, 6, 8, 10])
      need(w1 !== w2 && h1 !== h2)
      const total = w1 * h1 * d1
      const d2 = whole(total / (w2 * h2))
      need(d2 >= 3 && d2 <= 40 && d2 !== d1)
      const job = scene(['整理一批檔案', '完成一項路面維修工程', '把一批問卷輸入系統'])
      return num(
        `${w1}名工作人員每天工作${h1}小時，需${d1}天${job}。若改由${w2}名效率相同的人員每天工作${h2}小時，需要多少天完成？`,
        d2,
        [(w1 * d1) / w2, (h1 * d1) / h2, near((d1 * w2 * h2) / (w1 * h1), 1), d2 + 2],
        `總工作量 = ${w1} × ${h1} × ${d1} = ${total}工時。所需天數 = ${total} ÷ (${w2} × ${h2}) = ${d2}天。`,
        { unit: '天' },
      )
    },
  ],
  [
    () => {
      const L = linkRatios()
      const [x, y, z] = scene([
        ['x', 'y', 'z'],
        ['甲', '乙', '丙'],
        ['P', 'Q', 'R'],
      ])
      const lead = x === '甲' ? '甲、乙、丙三人的得分中，' : '已知'
      return ratio(
        `${lead}${x}:${y} = ${L.a}:${L.b}，${y}:${z} = ${L.c}:${L.d}。${x}:${y}:${z} 等於多少？`,
        L.r,
        [[L.a, L.b, L.d], [L.a, L.c, L.d], [L.a, L.b + L.c, L.d], [L.r[2], L.r[1], L.r[0]]],
        `${linkText(L)}。`,
      )
    },
    () => {
      const r = sample([1, 2, 3, 4, 5, 6, 7], 3)
      need(r.reduce(gcd) === 1)
      const k = by(100, 900, 50)
      const i = r.indexOf(Math.max(...r))
      const [a, b, c] = people(3)
      const n = [a, b, c]
      return money(
        `一筆${sum(r) * k}元的津貼按${r.join(':')}的比例分給${a}、${b}和${c}。${n[i]}分得多少？`,
        r[i] * k,
        r.filter((_, j) => j !== i).map((v) => v * k).concat([(r[i] - Math.min(...r)) * k]),
        `總份數 = ${plus(r)} = ${sum(r)}，每份 ${sum(r) * k} ÷ ${sum(r)} = ${k}元。${n[i]}得 ${r[i]} × ${k} = ${r[i] * k}元。`,
        { max: sum(r) * k - k },
      )
    },
    () => {
      const h = smallRatio(2, 6)
      const e = smallRatio(2, 6)
      const out = normRatio([h[0] * e[0], h[1] * e[1]])
      need(Math.max(...out) <= 30 && out[0] !== out[1] && out.join() !== h.join() && out.join() !== e.join())
      const [w, x, y, z] = scene([
        ['甲、乙兩組', '人數', '人均處理個案數目', '處理個案總數'],
        ['甲、乙兩個單位', '面積', '每平方米租金', '總租金'],
        ['甲、乙兩人', '每日工作時數', '每小時工資', '每日工資'],
      ])
      return ratio(
        `${w}的${x}之比為${h.join(':')}，${y}之比為${e.join(':')}。甲與乙的${z}之比是多少？`,
        out,
        [normRatio([h[0] * e[1], h[1] * e[0]]), [h[0] + e[0], h[1] + e[1]], [out[1], out[0]]],
        `${z} = ${x} × ${y}，所以比為 (${h[0]} × ${e[0]}) : (${h[1]} × ${e[1]}) = ${out.join(':')}。`,
      )
    },
    () => {
      const w1 = int(4, 15)
      const d1 = int(6, 24)
      const extra = int(2, 8)
      const d2 = whole((w1 * d1) / (w1 + extra))
      need(d2 >= 3)
      const job = scene(['完成一項清潔工作', '點算全部庫存', '佈置一個大型會場'])
      return num(
        `${w1}名工人${job}需要${d1}天。若增加${extra}名效率相同的工人，可提早多少天完成？`,
        d1 - d2,
        [d2, extra, (w1 * d1) / extra > 60 ? d1 - d2 + 1 : (w1 * d1) / extra],
        `總工作量 = ${w1} × ${d1} = ${w1 * d1}人天。${w1 + extra}人需 ${w1 * d1} ÷ ${w1 + extra} = ${d2}天，提早 ${d1} − ${d2} = ${d1 - d2}天。`,
        { unit: '天' },
      )
    },
    () => {
      const L = linkRatios()
      const k = int(3, 10)
      const [n, u, what] = scene([
        [['甲', '乙', '丙'], '本', '藏書量'],
        [['甲組', '乙組', '丙組'], '人', '人數'],
      ])
      need(L.r[2] * k <= 200)
      return num(
        `${n[0]}與${n[1]}的${what}之比為${L.a}:${L.b}，${n[1]}與${n[2]}之比為${L.c}:${L.d}。已知${n[0]}有${L.r[0] * k}${u}，${n[2]}有多少${u}？`,
        L.r[2] * k,
        [L.r[1] * k, (L.r[0] * k * L.d) / L.a, (L.r[1] * k * L.d) / L.b],
        `${linkText(L)}。每份 = ${L.r[0] * k} ÷ ${L.r[0]} = ${k}，${n[2]} = ${L.r[2]} × ${k} = ${L.r[2] * k}。`,
        { unit: u },
      )
    },
  ],
)

// ---------- work rates ----------

const JOBS = ['掃描一批文件', '整理一批舊檔案', '輸入一批問卷數據', '核對一批申請表', '粉飾一幢大樓的外牆']
const TIMES = [4, 5, 6, 8, 9, 10, 12, 15, 16, 18, 20, 24, 30, 36, 40, 45, 60]

topic(
  'work',
  [
    () => {
      const [a, b] = sample(TIMES.slice(0, 11), 2)
      const t = int(1, 4)
      need(t < a)
      const rest = whole((((a - t) * b) / (a + b)) * 60)
      need(rest % 6 === 0 && rest >= 60)
      check(same(t / a + (rest / 60) * (1 / a + 1 / b), 1), 'work join')
      const [x, y] = people(2)
      return time(
        `要${scene(JOBS.slice(0, 4))}，${x}單獨做需${a}小時，${y}單獨做需${b}小時。${x}先單獨做${t}小時，然後${y}加入一起完成。從開始到完成共需多少時間？`,
        t * 60 + rest,
        [rest, (a * b * 60) / (a + b), t * 60 + (a * b * 60) / (a + b), 120 * t + rest],
        `${x}先完成 ${frac(t, a)}，餘下 ${frac(a - t, a)}。合作效率為每小時 1/${a} + 1/${b} = ${frac(a + b, a * b)}，餘下部分需${dur(rest)}，合共${dur(t * 60 + rest)}。`,
      )
    },
    () => {
      const [a, b] = sample(TIMES.slice(4), 2)
      const t = int(2, 6)
      const rest = whole((b * a - t * (a + b)) / a)
      need(rest >= 2 && rest < b)
      solve(0, 100, (r) => t * b + (t + r) * a === a * b, rest)
      return num(
        `一項工程由甲隊單獨完成需${a}天，由乙隊單獨完成需${b}天。兩隊先合作${t}天，其後甲隊撤離，餘下工程由乙隊單獨完成。乙隊還需多少天？`,
        rest,
        [rest + t, b - t, (b * a - t * (a + b)) / b, b - 2 * t],
        `合作${t}天完成 ${t} × (1/${a} + 1/${b}) = ${frac(t * (a + b), a * b)}，餘下 ${frac(rest, b)}。乙隊還需 ${frac(rest, b)} ÷ 1/${b} = ${rest}天。`,
        { unit: '天' },
      )
    },
    () => {
      const ts = sample([6, 8, 10, 12, 15, 20, 24, 30], 3).sort((p, q) => p - q)
      const L = ts.reduce(lcm)
      const rate = ts.map((t) => L / t)
      const t1 = int(1, 3)
      const left = L - t1 * sum(rate)
      need(left > 0)
      const rest = whole((left / (rate[1] + rate[2])) * 60)
      const total = t1 * 60 + rest
      need(rest % 6 === 0 && total <= 13 * 60 && rest >= 60)
      const start = pick([8, 9]) * 60
      const what = scene(['三部印刷機印製一批刊物', '三部抽水機抽乾一個水池', '三部掃描器掃描一批檔案'])
      return at(
        `用${what}，三部機器單獨運作分別需${ts[0]}、${ts[1]}和${ts[2]}小時。三部機器於${clock(start)}同時啟動，${t1}小時後效率最高的一部停止，其餘兩部繼續運作直至完成。工作在甚麼時候完成？`,
        start + total,
        [start + rest, start + (L / sum(rate)) * 60, start + t1 * 60 + (left / (rate[0] + rate[1])) * 60, start + total + 60],
        `設總工作量為${L}，三部機器每小時分別完成${join(rate)}。首${t1}小時完成${t1 * sum(rate)}，餘下${left}由後兩部以每小時${rate[1] + rate[2]}完成，需${dur(rest)}。共需${dur(total)}，即${clock(start + total)}完成。`,
      )
    },
    () => {
      const a = pick([3, 4, 5, 6, 8, 10, 12])
      const b = pick([4, 5, 6, 8, 9, 10, 12, 15, 18, 20, 24])
      need(b > a)
      const [n, d] = pick([[1, 2], [1, 3], [1, 4], [2, 3], [1, 5], [3, 4]])
      const full = (a * b) / (b - a)
      const ans = tidy((full * (d - n)) / d, 1)
      need(isInt(ans * 2) && ans <= 30)
      check(same(ans * (1 / a - 1 / b), (d - n) / d), 'tank')
      return num(
        `單開進水管，${a}小時可注滿一個空水池；單開排水管，${b}小時可排空滿池的水。現池中已有${n}/${d}池水，同時開啟兩管，多少小時後水池注滿？`,
        ans,
        [full, (full * n) / d, (a * (d - n)) / d, ((b - a) * (d - n)) / d],
        `兩管同開每小時淨注入 1/${a} − 1/${b} = ${frac(b - a, a * b)} 池。尚欠 ${frac(d - n, d)} 池，需時 ${frac(d - n, d)} ÷ ${frac(b - a, a * b)} = ${f(ans)}小時。`,
        { unit: '小時', dp: isInt(ans) ? 0 : 1, step: isInt(ans) ? 1 : 0.5 },
      )
    },
    () => {
      const [a, b, c] = sample([10, 12, 15, 20, 24, 30, 40, 60], 3)
      const ab = whole((a * b) / (a + b))
      const bc = whole((b * c) / (b + c))
      const ca = whole((c * a) / (c + a))
      const all = tidy((a * b * c) / (a * b + b * c + c * a), 1)
      const askAll = REP % 2 === 0
      const stem = `同一項工作，甲、乙合作需${ab}天，乙、丙合作需${bc}天，甲、丙合作需${ca}天。`
      const why = `三個合作效率相加等於三人效率總和的兩倍：(1/${ab} + 1/${bc} + 1/${ca}) ÷ 2 = ${fr(red([a * b + b * c + c * a, a * b * c]))}。`
      if (askAll)
        return num(`${stem}三人合作需多少天？`, all, [all / 2, (ab + bc + ca) / 3, (all * 3) / 2], `${why}所以三人合作需${f(all)}天。`, {
          unit: '天',
          dp: isInt(all) ? 0 : 1,
          max: Math.min(ab, bc, ca) + 2,
        })
      return num(`${stem}丙單獨完成需多少天？`, c, [a, b, bc + ca - ab, 2 * ca], `${why}減去甲、乙的效率 1/${ab}，得丙的效率 1/${c}，即需${c}天。`, { unit: '天' })
    },
    () => {
      const a = int(5, 15)
      const b = int(6, 20)
      need(a !== b)
      const L = lcm(a, b)
      const [ra, rb] = [L / a, L / b]
      const cyc = Math.floor((L - 1) / (ra + rb))
      const left = L - cyc * (ra + rb)
      let days = 2 * cyc
      if (left <= ra) days += 1
      else days += 2
      need(cyc >= 1 && (left === ra || left === ra + rb))
      let sim = 0
      let done = 0
      while (done < L) done += sim++ % 2 === 0 ? ra : rb
      check(sim === days, 'alternate')
      return num(
        `一項工作由甲單獨完成需${a}天，由乙單獨完成需${b}天。現由甲先做一天、乙接着做一天，如此輪流，每人每次做一整天。這項工作在第幾天剛好完成？`,
        days,
        [(2 * a * b) / (a + b), (a + b) / 2, days + 1, days - 1, (a * b) / (a + b)],
        `設總工作量為${L}，甲每天完成${ra}，乙每天完成${rb}，每兩天完成${ra + rb}。${cyc}輪（${2 * cyc}天）後完成${cyc * (ra + rb)}，餘下${left}在第${days}天剛好完成。`,
        { show: (v) => `第${v}天`, step: 1 },
      )
    },
  ],
  [
    () => {
      const [a, b] = sample(TIMES, 2)
      need(Math.max(a, b) <= 3 * Math.min(a, b))
      const t = tidy((a * b) / (a + b), 1)
      need(isInt(t * 2) && t >= 2)
      const u = a > 12 || b > 12 ? '天' : '小時'
      return num(
        `要${scene(JOBS)}，甲單獨做需${a}${u}，乙單獨做需${b}${u}。兩人合作需多少${u}？`,
        t,
        [(a + b) / 2, (a + b) / 4, Math.abs(a - b), Math.min(a, b) / 2],
        `合作效率 = 1/${a} + 1/${b} = ${frac(a + b, a * b)}，所需時間 = 1 ÷ ${frac(a + b, a * b)} = ${f(t)}${u}。`,
        { unit: u, dp: isInt(t) ? 0 : 1 },
      )
    },
    () => {
      const [a, b] = sample(TIMES.slice(3), 2)
      const t = whole((a * b) / (a + b))
      const [x, y] = people(2)
      return num(
        `${x}和${y}合作${t}天可完成一項普查工作。若由${x}單獨完成需${a}天，${y}單獨完成需多少天？`,
        b,
        [a - t, 2 * t, a + t, Math.abs(a - 2 * t)],
        `${y}的效率 = 1/${t} − 1/${a} = 1/${b}，所以單獨完成需${b}天。`,
        { unit: '天' },
      )
    },
    () => {
      const [a, b] = sample([6, 8, 10, 12, 15, 20, 24, 30], 2)
      const t = int(2, 5)
      const done = red([t * (a + b), a * b])
      need(val(done) < 0.9 && done[1] <= 60)
      const left = subf(ONE, done)
      return prob(
        `要${scene(JOBS)}，甲單獨做需${a}天，乙單獨做需${b}天。兩人合作${t}天後，還剩下全部工作的幾分之幾？`,
        left,
        [done, [a - t, a], [b - t, b], [1, 2]],
        `合作${t}天完成 ${t} × (1/${a} + 1/${b}) = ${fr(done)}，剩下 1 − ${fr(done)} = ${fr(left)}。`,
      )
    },
    () => {
      const a = pick([2, 3, 4, 5, 6, 8, 10, 12])
      const b = pick([3, 4, 6, 8, 9, 10, 12, 15, 20, 24, 30])
      need(b > a)
      const t = whole((a * b) / (b - a))
      need(t <= 40)
      return num(
        `一個空水缸有進水管和排水管各一條。單開進水管${a}小時可注滿，單開排水管${b}小時可把滿缸水排空。若兩管同時開啟，需多少小時注滿空缸？`,
        t,
        [b - a, (a * b) / (a + b), a + b, (a + b) / 2],
        `每小時淨注入 1/${a} − 1/${b} = ${frac(b - a, a * b)} 缸，所以需${t}小時。`,
        { unit: '小時' },
      )
    },
    () => {
      const [n, d] = pick([[1, 3], [2, 5], [3, 8], [2, 7], [3, 7], [1, 4], [3, 10], [2, 9], [4, 9]])
      const k = int(2, 6)
      const job = scene(['一條行人路的鋪設工程', '一批檔案的數碼化工作', '一項樹木普查'])
      return num(
        `${job}進行了${n * k}天，完成了全部的${n}/${d}。照此進度，餘下部分還需多少天完成？`,
        (d - n) * k,
        [d * k, (d - n) * k + n, d * k - n, (d + n) * k],
        `全部需 ${n * k} ÷ ${n}/${d} = ${d * k}天，餘下部分需 ${d * k} − ${n * k} = ${(d - n) * k}天。`,
        { unit: '天' },
      )
    },
  ],
)

// ---------- speed ----------

const HARMONIC = [
  [30, 60], [40, 60], [60, 90], [60, 120], [20, 30], [12, 24], [10, 15], [60, 40], [80, 120], [90, 60], [30, 20], [45, 90], [120, 80], [15, 10], [24, 40], [36, 45],
]
const vehicle = (v) => (v <= 15 ? '踏單車' : v <= 45 ? '駕駛電單車' : '駕車')

topic(
  'speed',
  [
    () => {
      const [u, v] = pick(HARMONIC)
      const avg = whole((2 * u * v) / (u + v))
      const d = lcm(u, v) * int(1, 2)
      check(same((2 * d) / (d / u + d / v), avg), 'harmonic')
      const who = person()
      return num(
        `${who}${vehicle(Math.max(u, v))}由甲地前往乙地，時速${u}公里；回程沿原路返回，時速${v}公里。來回全程的平均時速是多少公里？`,
        avg,
        [(u + v) / 2, avg - 2, (u + 2 * v) / 3, avg + 3],
        `設單程為${lcm(u, v)}公里，去程需${f(lcm(u, v) / u)}小時，回程需${f(lcm(u, v) / v)}小時。平均速度 = 總路程 ÷ 總時間 = ${2 * lcm(u, v)} ÷ ${f(lcm(u, v) / u + lcm(u, v) / v)} = ${avg}。`,
        { unit: '公里', step: 2 },
      )
    },
    () => {
      const [p, n, d] = pick([[25, 5, 4], [20, 6, 5], [50, 3, 2], [60, 8, 5], [-20, 4, 5], [-25, 3, 4], [-50, 1, 2]])
      const v = by(30, 90, 10)
      const t = pick([2, 3, 4, 5, 6])
      const t2 = (t * d) / n
      const diff = whole(Math.abs(t - t2) * 60)
      need(diff % 10 === 0 && diff <= 150)
      const dist = v * t
      return num(
        `一輛貨車由甲城開往乙城。若車速${move(p, '提高', '降低')}，便會比原定時間${p > 0 ? '早' : '遲'}${dur(diff)}到達。已知原定時速為${v}公里，兩城相距多少公里？`,
        dist,
        [(v * diff * 100) / (Math.abs(p) * 60), v * t2, (dist * n) / d, dist + v],
        `速度變為原來的${frac(n, d)}，時間便變為原來的${frac(d, n)}，相差原定時間的${frac(Math.abs(n - d), n)}。原定時間 = ${dur(diff)} ÷ ${frac(Math.abs(n - d), n)} = ${t}小時，路程 = ${v} × ${t} = ${dist}公里。`,
        { unit: '公里' },
      )
    },
    () => {
      const v1 = pick([40, 50, 60, 80])
      const v2 = v1 + pick([10, 20, 30, 40])
      const t = int(20, 50)
      const early = int(3, 15)
      const dist = v2 * (t - early)
      const late2 = whole(dist / v1 - t)
      need(late2 >= 3 && late2 <= 20 && dist % 100 === 0)
      solve(early + 1, 300, (T) => v1 * (T + late2) === v2 * (T - early), t)
      const who = person()
      return num(
        `${who}步行上班。若每分鐘走${v1}米，會遲到${late2}分鐘；若每分鐘走${v2}米，會早到${early}分鐘。${who}的家與辦公室相距多少米？`,
        dist,
        [v1 * t, v2 * t, dist - 2 * v1 * early, dist + 2 * v2 * early],
        `設準時到達需t分鐘：${v1}(t + ${late2}) = ${v2}(t − ${early})，解得 t = ${t}。距離 = ${v2} × ${t - early} = ${dist}米。`,
        { unit: '米' },
      )
    },
    () => {
      const v = int(12, 30)
      const w = int(2, 6)
      const t1 = int(2, 6)
      const dist = (v + w) * t1
      const t2 = whole(dist / (v - w))
      need(t2 > t1 && t2 <= 12)
      return num(
        `一艘船順流航行${dist}公里需${t1}小時，逆流航行同一段航程需${t2}小時。水流速度是每小時多少公里？`,
        w,
        [2 * w, v, (v + w) / 2, t2 - t1],
        `順流速度 = ${dist} ÷ ${t1} = ${v + w}，逆流速度 = ${dist} ÷ ${t2} = ${v - w}。水流速度 = (${v + w} − ${v - w}) ÷ 2 = ${w}公里/小時。`,
        { unit: '公里', step: 1 },
      )
    },
    () => {
      const [u, v] = pick(HARMONIC.filter(([p, q]) => p < q))
      const avg = whole((2 * u * v) / (u + v))
      const d = lcm(u, v)
      return num(
        `${person()}${vehicle(v)}往返甲、乙兩地，去程時速為${u}公里。若要令來回全程的平均時速達到${avg}公里，回程時速須為多少公里？`,
        v,
        [2 * avg - u, avg + u, (avg * avg) / u, 2 * avg - u + 10],
        `設單程為${d}公里。全程${2 * d}公里以平均時速${avg}公里計需${f((2 * d) / avg)}小時，去程已用${f(d / u)}小時，回程只剩${f(d / v)}小時，所以時速 = ${d} ÷ ${f(d / v)} = ${v}公里。`,
        { unit: '公里' },
      )
    },
  ],
  [
    () => {
      const [p, r] = pick([[25, 20], [100, 50], [60, 37.5], [150, 60], [-20, 25], [-50, 100], [-60, 150]])
      const s = scene(['一列火車由甲城開往乙城', '一艘渡輪往來兩個碼頭之間', '一輛旅遊巴接載旅客前往機場'])
      return percent(
        `${s}。若行駛速度${move(p, '提高', '降低')}，走同一段路程所需的時間會${p > 0 ? '減少' : '增加'}百分之幾？`,
        r,
        [Math.abs(p), 100 - r, r / 2, Math.abs(p) / 2],
        `路程不變時，時間與速度成反比。新時間 = 原時間 ÷ ${mult(p)} = 原時間的${pct(p > 0 ? 100 - r : 100 + r)}，即${p > 0 ? '減少' : '增加'}${pct(r)}。`,
        { max: p > 0 ? 95 : Infinity },
      )
    },
    () => {
      const v = pick([36, 45, 48, 54, 60, 72, 80, 90])
      const m = pick([15, 20, 25, 40, 45, 50, 75, 80])
      const d = whole((v * m) / 60)
      need(d !== m)
      const s = scene(['一輛巴士', '一輛的士', '一輛救護車'])
      return num(
        `${s}以時速${v}公里行駛${d}公里，需時多少分鐘？`,
        m,
        [(d / v) * 100, (v / d) * 60 > 200 ? m + 10 : (v / d) * 60, m / 2, d],
        `需時 ${d} ÷ ${v} = ${frac(d, v)}小時 = ${frac(d, v)} × 60 = ${m}分鐘。`,
        { unit: '分鐘', step: 5 },
      )
    },
    () => {
      const r = smallRatio(2, 7)
      const [a, b] = people(2)
      return ratio(
        `${a}與${b}走完同一段路所需時間之比為${r.join(':')}。兩人的速度之比是多少？`,
        [r[1], r[0]],
        [r, [r[1] * r[1], r[0] * r[0]], [r[1] + 1, r[0]], [sum(r), r[0]]],
        `路程相同時，速度與時間成反比，所以速度之比 = 1/${r[0]} : 1/${r[1]} = ${r[1]}:${r[0]}。`,
      )
    },
    () => {
      const v1 = by(30, 60, 5)
      const v2 = v1 + by(10, 40, 5)
      const t1 = int(1, 4)
      const t2 = int(1, 4)
      need(t1 !== t2)
      const avg = whole((v1 * t1 + v2 * t2) / (t1 + t2))
      return num(
        `一輛長途巴士先以時速${v1}公里行駛${t1}小時，再以時速${v2}公里行駛${t2}小時。全程的平均時速是多少公里？`,
        avg,
        [(v1 + v2) / 2, (v1 * t2 + v2 * t1) / (t1 + t2), avg + 4],
        `總路程 = ${v1} × ${t1} + ${v2} × ${t2} = ${v1 * t1 + v2 * t2}公里，總時間 = ${t1 + t2}小時。平均時速 = ${v1 * t1 + v2 * t2} ÷ ${t1 + t2} = ${avg}公里。`,
        { unit: '公里', step: 2 },
      )
    },
    () => {
      const v = by(40, 80, 10)
      const [p, n, d] = pick([[25, 5, 4], [20, 6, 5], [50, 3, 2], [-20, 4, 5], [-25, 3, 4]])
      const t = n * pick([30, 40, 60])
      const t2 = d * (t / n)
      need(t <= 360)
      return time(
        `某段路程原需行駛${dur(t)}。若平均車速由時速${v}公里${p > 0 ? '提高' : '降低'}${Math.abs(p)}%，走完同一段路需時多少？`,
        t2,
        [(t * (100 - p)) / 100, near((t * (100 + p)) / 100, 10), t - (t - t2) / 2],
        `速度變為原來的${mult(p)}倍，時間 = ${t}分鐘 ÷ ${mult(p)} = ${t2}分鐘，即${dur(t2)}。`,
        { step: 10 },
      )
    },
  ],
)

// ---------- meeting and overtaking ----------

topic(
  'meeting',
  [
    () => {
      const v1 = by(40, 80, 5)
      const v2 = by(40, 90, 5)
      need(v1 !== v2)
      const h = pick([1, 2])
      const t = int(2, 5)
      const dist = v1 * h + (v1 + v2) * t
      const start = pick([7, 8, 9]) * 60
      return at(
        `甲、乙兩地相距${dist}公里。貨車於${clock(start)}從甲地開往乙地，時速${v1}公里；${h}小時後，客車從乙地開往甲地，時速${v2}公里。兩車在甚麼時候相遇？`,
        start + (h + t) * 60,
        [start + t * 60, start + (dist / (v1 + v2)) * 60, start + (h + dist / (v1 + v2)) * 60, start + (h + t) * 60 + 30],
        `貨車先走 ${v1} × ${h} = ${v1 * h}公里，餘下${dist - v1 * h}公里。相遇需 ${dist - v1 * h} ÷ (${v1} + ${v2}) = ${t}小時，即客車開出後${t}小時，${clock(start + (h + t) * 60)}。`,
        { step: 30 },
      )
    },
    () => {
      const v1 = by(30, 60, 5)
      const v2 = v1 + by(10, 30, 5)
      const lead = pick([20, 30, 40, 45, 60, 90])
      const gap = (v1 * lead) / 60
      const t = whole((gap / (v2 - v1)) * 60)
      need(t % 5 === 0 && t <= 240 && fits(gap, 1))
      const [a, b] = scene([
        ['貨車', '私家車'],
        ['旅遊巴', '電單車'],
        ['工程車', '巡邏車'],
      ])
      return time(
        `${a}以時速${v1}公里開出，${dur(lead)}後${b}從同一地點沿同一路線以時速${v2}公里追趕。${b}開出後多久追上${a}？`,
        t,
        [t + lead, near((gap / (v1 + v2)) * 60, 10), near((gap / v2) * 60, 10), t - lead],
        `${a}領先 ${v1} × ${frac(lead, 60)} = ${f(gap)}公里。追及時間 = ${f(gap)} ÷ (${v2} − ${v1}) 小時 = ${dur(t)}。`,
        { step: 10 },
      )
    },
    () => {
      const L = pick([300, 400, 600, 800, 1200])
      const v1 = by(150, 300, 10)
      const v2 = v1 - by(30, 100, 10)
      const k = int(2, 4)
      const t = whole((k * L) / (v1 - v2))
      need(t <= 60)
      const [a, b] = people(2)
      return num(
        `環形跑道全長${L}米。${a}和${b}同時從同一點出發，同向跑步，速度分別為每分鐘${v1}米和${v2}米。出發後多少分鐘，${a}第${k}次追上${b}？`,
        t,
        [t / k, ((k + 1) * L) / (v1 - v2), (k * L) / (v1 + v2), ((k - 1) * L) / (v1 - v2)],
        `同向而行，每追上一次，快者便多走一圈。第${k}次追上時多走 ${k} × ${L} = ${k * L}米，需時 ${k * L} ÷ (${v1} − ${v2}) = ${t}分鐘。`,
        { unit: '分鐘' },
      )
    },
    () => {
      const v1 = by(60, 90, 5)
      const v2 = v1 - by(10, 25, 5)
      const t = int(2, 5)
      const off = whole(((v1 - v2) * t) / 2)
      const dist = (v1 + v2) * t
      return num(
        `甲、乙兩車同時從兩地相向而行，甲車時速${v1}公里，乙車時速${v2}公里。兩車在離中點${off}公里處相遇。兩地相距多少公里？`,
        dist,
        [dist / 2, dist * 2, (v1 + v2) * (t + 1), v1 * t],
        `相遇點離中點${off}公里，即甲車比乙車多走${2 * off}公里，行駛了 ${2 * off} ÷ (${v1} − ${v2}) = ${t}小時。全程 = (${v1} + ${v2}) × ${t} = ${dist}公里。`,
        { unit: '公里' },
      )
    },
    () => {
      const a = by(20, 60, 5)
      const b = by(10, 50, 5)
      const dist = 3 * a - b
      need(a < dist && b < dist && a !== b && 2 * a > dist && 2 * a !== dist)
      const posA = (s) => (s <= dist ? s : 2 * dist - s)
      check(posA(3 * a) === dist - b && 3 * (dist - a) > dist && 3 * (dist - a) < 2 * dist, 'second meeting')
      return num(
        `甲車從東站、乙車從西站同時出發相向而行，各自到達另一站後立即折返，速度保持不變。兩車第一次在距東站${a}公里處相遇，第二次在距西站${b}公里處相遇。兩站相距多少公里？`,
        dist,
        // 3a + b would also fit if an overtaking counted as a meeting.
        [2 * a + b, 3 * a + 2 * b, a + b, 3 * a],
        `第一次相遇時兩車合走1個全程，甲車走了${a}公里；第二次相遇時合走3個全程，甲車共走 3 × ${a} = ${3 * a}公里，即1個全程加折返的${b}公里。全程 = ${3 * a} − ${b} = ${dist}公里。`,
        { unit: '公里', min: Math.max(a, b) + 5 },
      )
    },
  ],
  [
    () => {
      const v1 = by(40, 80, 5)
      const v2 = by(40, 90, 5)
      need(v1 !== v2)
      const t = pick([2, 3, 4, 1.5, 2.5])
      const dist = whole((v1 + v2) * t)
      return num(
        `兩地相距${dist}公里，甲、乙兩車同時從兩地相向開出，時速分別為${v1}公里和${v2}公里。多少小時後兩車相遇？`,
        t,
        [dist / v1, dist / v2, t * 2, t + 1],
        `相向而行，兩車每小時共靠近 ${v1} + ${v2} = ${v1 + v2}公里。相遇時間 = ${dist} ÷ ${v1 + v2} = ${f(t)}小時。`,
        { unit: '小時', dp: isInt(t) ? 0 : 1, step: 0.5 * (isInt(t) ? 2 : 1) },
      )
    },
    () => {
      const v1 = by(50, 80, 5)
      const v2 = v1 + by(10, 40, 5)
      const t = int(4, 15)
      const gap = (v2 - v1) * t
      const [a, b] = people(2)
      return num(
        `${a}以每分鐘${v1}米的速度步行，${b}在其後方${gap}米處，以每分鐘${v2}米的速度同向追趕。${b}需多少分鐘追上${a}？`,
        t,
        [gap / v2, gap / v1, gap / (v1 + v2), t + 3],
        `每分鐘拉近 ${v2} − ${v1} = ${v2 - v1}米，追及時間 = ${gap} ÷ ${v2 - v1} = ${t}分鐘。`,
        { unit: '分鐘' },
      )
    },
    () => {
      const L = pick([400, 600, 800, 900, 1200])
      const v1 = by(120, 250, 10)
      const v2 = by(100, 200, 10)
      need(v1 !== v2)
      const opposite = REP % 2 === 0
      const [fast, slow] = v1 > v2 ? [v1, v2] : [v2, v1]
      const rel = opposite ? fast + slow : fast - slow
      const t = whole(L / rel)
      need(t >= 2 && t <= 40)
      return num(
        `環形步道全長${L}米，甲、乙兩人同時同地出發，${opposite ? '反向' : '同向'}而行，速度分別為每分鐘${fast}米和${slow}米。多少分鐘後兩人第一次重遇？`,
        t,
        [L / (opposite ? fast - slow : fast + slow), L / fast, L / slow, 2 * t],
        `${opposite ? `反向而行，合速度 = ${fast} + ${slow}` : `同向而行，速度差 = ${fast} − ${slow}`} = ${rel}米/分鐘。重遇時${opposite ? '兩人合走' : '快者多走'}一圈，需 ${L} ÷ ${rel} = ${t}分鐘。`,
        { unit: '分鐘' },
      )
    },
    () => {
      const v1 = by(40, 70, 5)
      const v2 = v1 + by(10, 25, 5)
      const t = int(2, 4)
      const dist = (v1 + v2) * t
      return num(
        `兩城相距${dist}公里。兩車同時從兩城相向開出，${t}小時後相遇。已知其中一車時速${v1}公里，另一車的時速是多少公里？`,
        v2,
        [v1 + v2, dist / t - v1 / 2, dist / 2 / t, v2 + 10],
        `兩車速度和 = ${dist} ÷ ${t} = ${v1 + v2}公里/小時，另一車時速 = ${v1 + v2} − ${v1} = ${v2}公里。`,
        { unit: '公里', step: 5 },
      )
    },
    () => {
      const r = smallRatio(2, 7)
      const k = by(10, 40, 5)
      const dist = sum(r) * k
      return num(
        `甲、乙兩車的速度之比為${r.join(':')}，同時從相距${dist}公里的兩地相向開出。相遇時甲車行駛了多少公里？`,
        r[0] * k,
        [r[1] * k, dist / 2, Math.abs(r[0] - r[1]) * k],
        `行駛時間相同，路程之比等於速度之比。甲車行駛 ${dist} × ${r[0]}/${sum(r)} = ${r[0] * k}公里。`,
        { unit: '公里', max: dist - 5 },
      )
    },
  ],
)

// ---------- train crossing ----------

const kmh = (v) => (v * 18) / 5
const secs = (s) => (s < 60 ? `${s}秒` : s % 60 ? `${Math.floor(s / 60)}分${s % 60}秒` : `${s / 60}分鐘`)
const secItem = (q, a, m, e, o = {}) => num(q, a, m, e, { show: secs, step: a > 60 ? 6 : 2, ...o })
const CROSS = ['隧道', '大橋', '月台']

topic(
  'train',
  [
    () => {
      const v = pick([15, 20, 25, 30, 40])
      const len = by(150, 400, 50)
      const t = by(60, 150, 6)
      const tun = v * t - len
      need(tun >= 800 && tun % 100 === 0)
      return secItem(
        `一列長${len}米的火車以時速${kmh(v)}公里勻速駛過一條長${f(tun / 1000)}公里的隧道。從車頭進入隧道到車尾離開隧道，需時多久？`,
        t,
        [(tun / v), (tun - len) / v, (tun + 2 * len) / v, t + 10],
        `時速${kmh(v)}公里 = 每秒${v}米。行駛距離 = 隧道長 + 車長 = ${tun} + ${len} = ${tun + len}米，需時 ${tun + len} ÷ ${v} = ${t}秒。`,
      )
    },
    () => {
      const v = pick([12, 15, 16, 18, 20, 24, 25, 30])
      const t1 = int(8, 20)
      const len = v * t1
      need(len >= 120 && len <= 450)
      const t2 = t1 + by(15, 50, 5)
      const br = v * (t2 - t1)
      return num(
        `一列火車勻速行駛，經過路邊一根電燈柱需${t1}秒；以同一速度完全駛過一座長${br}米的大橋需${t2}秒。這列火車長多少米？`,
        len,
        [near((br / t2) * t1, 10), len - 2 * v, v * t2 > 2 * len ? len + 4 * v : v * t2, len + v * 2],
        `兩次相差的${t2 - t1}秒正好行駛一個橋長，車速 = ${br} ÷ ${t2 - t1} = ${v}米/秒。車長 = ${v} × ${t1} = ${len}米。`,
        { unit: '米' },
      )
    },
    () => {
      const along = REP % 2 === 1
      const v1 = int(18, 30)
      const v2 = along ? v1 - int(5, 12) : int(12, 25)
      const l1 = by(120, 300, 20)
      const l2 = by(120, 300, 20)
      need(l1 !== l2 && v1 !== v2)
      const rel = along ? v1 - v2 : v1 + v2
      const t = whole((l1 + l2) / rel)
      need(t >= 6 && t <= 80)
      return secItem(
        `甲列車長${l1}米，每秒行駛${v1}米；乙列車長${l2}米，每秒行駛${v2}米。兩車在平行軌道上${along ? '同向行駛，甲車從後超越乙車。從甲車車頭追上乙車車尾，到甲車車尾離開乙車車頭' : '相向而行。從兩車車頭相遇到車尾分離'}，需時多久？`,
        t,
        [(l1 + l2) / (along ? v1 + v2 : v1 - v2), l1 / rel, (l1 + l2) / v1, l2 / rel],
        `${along ? '同向超車' : '相向錯車'}的相對速度 = ${v1} ${along ? '−' : '+'} ${v2} = ${rel}米/秒，相對路程 = 兩車長度之和 = ${l1 + l2}米。需時 ${l1 + l2} ÷ ${rel} = ${t}秒。`,
      )
    },
    () => {
      const v = pick([15, 20, 25, 30])
      const t1 = int(8, 16)
      const len = v * t1
      const t2 = by(20, 60, 5)
      const tun = v * t2 + len
      need(tun % 50 === 0)
      return num(
        `一列長${len}米的火車完全在隧道內（從車尾進入到車頭駛出）的時間為${t2}秒，而從車頭進入到車尾離開隧道共需${t2 + 2 * t1}秒。隧道長多少米？`,
        tun,
        [v * t2, v * t2 - len, v * (t2 + 2 * t1)],
        `兩段時間相差${2 * t1}秒，對應2個車長，車速 = ${2 * len} ÷ ${2 * t1} = ${v}米/秒。完全在隧道內時行駛了隧道長減車長，所以隧道長 = ${v} × ${t2} + ${len} = ${tun}米。`,
        { unit: '米' },
      )
    },
    () => {
      const w = pick([1, 2])
      const v = int(12, 25)
      const t = int(8, 20)
      const along = REP % 2 === 0
      const rel = along ? v - w : v + w
      const len = rel * t
      need(len >= 120 && len <= 400)
      return num(
        `一名行人沿鐵路旁以每秒${w}米的速度步行。一列每秒行駛${v}米的火車${along ? '從他身後同向駛過' : '迎面駛過'}，由車頭到車尾經過他身旁共${t}秒。火車長多少米？`,
        len,
        [v * t, (along ? v + w : v - w) * t, len + (along ? -2 : 2) * t * w],
        `相對速度 = ${v} ${along ? '−' : '+'} ${w} = ${rel}米/秒，車長 = ${rel} × ${t} = ${len}米。`,
        { unit: '米', step: t },
      )
    },
  ],
  [
    () => {
      const v = pick([10, 12, 15, 20, 25])
      const len = by(100, 300, 20)
      const t = int(20, 60)
      const br = v * t - len
      need(br > len && br % 50 === 0)
      const c = scene(CROSS)
      return secItem(
        `一列長${len}米的列車以每秒${v}米的速度完全通過長${br}米的${c}（由車頭進入至車尾離開），需時多久？`,
        t,
        [br / v, (br - len) / v, (br + 2 * len) / v],
        `行駛距離 = ${c}長 + 車長 = ${br} + ${len} = ${br + len}米，需時 ${br + len} ÷ ${v} = ${t}秒。`,
      )
    },
    () => {
      const v = pick([10, 15, 20, 25, 30])
      const t = int(8, 18)
      const len = v * t
      need(len <= 400)
      return num(
        `一列火車以時速${kmh(v)}公里行駛，從車頭到車尾經過站在月台上的一名職員需${t}秒。火車長多少米？`,
        len,
        [kmh(v) * t, (kmh(v) * t) / 6, len * 2, len / 2],
        `時速${kmh(v)}公里 = ${kmh(v) * 1000} ÷ 3600 = ${v}米/秒。車長 = ${v} × ${t} = ${len}米。`,
        { unit: '米' },
      )
    },
    () => {
      const v = pick([12, 15, 16, 20, 24, 25])
      const len = by(120, 360, 20)
      const t = int(25, 60)
      const br = v * t - len
      need(br > len && br % 20 === 0)
      return num(
        `一列長${len}米的火車以每秒${v}米的速度行駛，從車頭駛上大橋到車尾離開大橋共用${t}秒。大橋長多少米？`,
        br,
        [v * t, v * t + len, br - len],
        `${t}秒內行駛 ${v} × ${t} = ${v * t}米，這是橋長與車長之和。橋長 = ${v * t} − ${len} = ${br}米。`,
        { unit: '米' },
      )
    },
    () => {
      const v = pick([10, 15, 20, 25, 30])
      const len = by(100, 300, 50)
      const t = by(20, 60, 5)
      const tun = v * t - len
      need(tun > len && tun % 50 === 0)
      return num(
        `一列長${len}米的火車用${t}秒完全通過一條長${tun}米的隧道。火車的時速是多少公里？`,
        kmh(v),
        [near((tun / t) * 3.6, 2), near(((tun - len) / t) * 3.6, 2), v, near(((tun + 2 * len) / t) * 3.6, 2)],
        `車速 = (${tun} + ${len}) ÷ ${t} = ${v}米/秒 = ${v} × 3.6 = ${kmh(v)}公里/小時。`,
        { unit: '公里', step: 6 },
      )
    },
    () => {
      const v = pick([15, 20, 25])
      const len = by(100, 300, 50)
      const t = int(20, 50)
      const tun = v * t + len
      need(tun % 50 === 0)
      return secItem(
        `一列長${len}米的火車以每秒${v}米駛經長${tun}米的隧道。整列火車完全處於隧道內的時間有多久？`,
        t,
        [tun / v, (tun + len) / v, (tun - 2 * len) / v],
        `由車尾進入到車頭駛出，火車行駛的距離 = 隧道長 − 車長 = ${tun - len}米，時間 = ${tun - len} ÷ ${v} = ${t}秒。`,
      )
    },
  ],
)

// ---------- age ----------

const KIN = [
  ['父親', '兒子'],
  ['母親', '女兒'],
  ['叔叔', '姪女'],
  ['爸爸', '女兒'],
]

topic(
  'age',
  [
    () => {
      const [p, c] = scene(KIN)
      const y = int(6, 16)
      const m1 = int(4, 7)
      const m2 = int(2, m1 - 1)
      const t1 = int(2, 6)
      const t2 = int(3, 15)
      const diff = (m1 - 1) * (y - t1)
      const now = y + diff
      need(y - t1 >= 2 && now + t2 === m2 * (y + t2) && diff >= 22 && diff <= 40 && now <= 60)
      solve(t1 + 1, 60, (s) => s + diff - t1 === m1 * (s - t1) && s + diff + t2 === m2 * (s + t2), y)
      return num(
        `${t1}年前，${p}的年齡是${c}的${m1}倍；${t2}年後，${p}的年齡是${c}的${m2}倍。${p}今年多少歲？`,
        now,
        [now - t1, now + t2, m1 * y, m2 * y],
        `設${c}今年x歲，年齡差不變：${m1 - 1}(x − ${t1}) = ${m2 - 1 === 1 ? `x + ${t2}` : `${m2 - 1}(x + ${t2})`}，解得 x = ${y}，相差${diff}歲。${p}今年${now}歲。`,
        { unit: '歲', step: 2 },
      )
    },
    () => {
      const [p, c] = scene(KIN)
      const r1 = smallRatio(2, 9).sort((a, b) => b - a)
      const k = int(3, 9)
      const [a, b] = r1.map((v) => v * k)
      const t = int(3, 12)
      const r2 = normRatio([a + t, b + t])
      need(a - b >= 22 && a - b <= 40 && a <= 60 && b >= 5 && Math.max(...r2) <= 11)
      solve(1, 50, (m) => (r1[0] * m + t) * r2[1] === (r1[1] * m + t) * r2[0], k)
      return num(
        `今年${p}與${c}的年齡之比為${r1.join(':')}，${t}年後變為${r2.join(':')}。${c}今年多少歲？`,
        b,
        [b + t, a, b - t, r2[1] * k],
        `設今年兩人分別為${r1[0]}k和${r1[1]}k歲：(${r1[0]}k + ${t}) : (${r1[1]}k + ${t}) = ${r2.join(':')}，解得 k = ${k}。${c}今年 ${r1[1]} × ${k} = ${b}歲。`,
        { unit: '歲' },
      )
    },
    () => {
      const n = pick([3, 4])
      const t = int(5, 10)
      const young = int(1, t - 2)
      const past = int(60, 110)
      const now = past + (n - 1) * t + young
      return num(
        `一家${n}口今年的年齡總和是${now}歲，${t}年前全家的年齡總和是${past}歲（當時最年幼的孩子尚未出生，其餘成員不變）。最年幼的孩子今年多少歲？`,
        young,
        [young + 2, t - young, young + 1, now - past - (n - 2) * t],
        `其餘${n - 1}人在${t}年間共增加 ${(n - 1) * t}歲，今年合共 ${past} + ${(n - 1) * t} = ${past + (n - 1) * t}歲。最年幼的孩子 = ${now} − ${past + (n - 1) * t} = ${young}歲。`,
        { unit: '歲', step: 1, max: 20 },
      )
    },
    () => {
      const a = int(4, 12)
      const b = int(3, a - 1)
      const c = int(2, b - 1)
      const kids = [a, b, c]
      const t = int(4, 14)
      const par = sum(kids) + (kids.length - 1) * t
      need(par - a >= 22 && par <= 50)
      solve(0, 60, (x) => par + x === sum(kids) + kids.length * x, t)
      return num(
        `${REP % 2 ? '父親' : '母親'}今年${par}歲，三名子女分別是${join(kids)}歲。多少年後，子女的年齡總和剛好等於${REP % 2 ? '父親' : '母親'}的年齡？`,
        t,
        [par - sum(kids), (par - sum(kids)) / kids.length, t + 2, t * 2],
        `現時子女年齡總和為${sum(kids)}歲，比${REP % 2 ? '父親' : '母親'}少${par - sum(kids)}歲。每過一年差距縮小${kids.length - 1}歲，所以需 ${par - sum(kids)} ÷ ${kids.length - 1} = ${t}年。`,
        { unit: '年' },
      )
    },
    () => {
      const d = int(4, 15)
      const young = int(d + 3, 35)
      const old = young + d
      need(old < 70 && young >= 18)
      solve(d + 1, 100, (y) => y - d === young - d && y + 2 * d === old + d, young)
      const [x, y] = people(2)
      return num(
        `${x}對${y}說：「當我像你現在這麼大時，你只有${young - d}歲。」${y}回答：「當我到了你現在的年紀時，你就${old + d}歲了。」${x}今年多少歲？`,
        old,
        [young, (young - d + old + d) / 2, old + d - d / 2, old + 3],
        `${young - d}歲與${old + d}歲之間相隔3個年齡差，年齡差 = (${old + d} − ${young - d}) ÷ 3 = ${d}歲。${x}今年 ${old + d} − ${d} = ${old}歲。`,
        { unit: '歲' },
      )
    },
  ],
  [
    () => {
      const [p, c] = scene(KIN)
      const y = int(5, 15)
      const m = int(2, 4)
      const t = int(2, 12)
      const a = m * (y + t) - t
      need(a - y >= 22 && a - y <= 40 && a <= 60)
      solve(0, 80, (x) => a + x === m * (y + x), t)
      return num(
        `${p}今年${a}歲，${c}今年${y}歲。多少年後${p}的年齡是${c}的${m}倍？`,
        t,
        [y + t, (a - m * y) / m, t + 2, (a - y) / m],
        `年齡差 ${a - y}歲保持不變。屆時${c}的年齡 = ${a - y} ÷ (${m} − 1) = ${y + t}歲，即 ${y + t} − ${y} = ${t}年後。`,
        { unit: '年' },
      )
    },
    () => {
      const [p, c] = scene(KIN)
      const y = int(6, 16)
      const m = int(3, 5)
      const a = m * y
      need(a - y >= 22 && a - y <= 40)
      const t = int(2, 10)
      return num(
        `${t}年前，${p}和${c}的年齡總和是${a + y - 2 * t}歲。今年${p}的年齡是${c}的${m}倍。${c}今年多少歲？`,
        y,
        [(a + y - 2 * t) / (m + 1), (a + y - t) / (m + 1), y - t, (a + y) / m],
        `今年兩人總和 = ${a + y - 2 * t} + 2 × ${t} = ${a + y}歲。${c}佔其中1份（共${m + 1}份），即 ${a + y} ÷ ${m + 1} = ${y}歲。`,
        { unit: '歲' },
      )
    },
    () => {
      const born = int(1965, 2000)
      const bm = int(1, 12)
      const em = int(1, 12)
      need(bm !== em)
      const age = int(22, 40)
      const ey = born + age + (em < bm ? 1 : 0)
      need(ey <= 2026)
      const ev = scene(['取得專業資格', '入職現時的部門', '購入首個住宅單位'])
      return num(
        `${person()}生於${born}年${bm}月，並於${ey}年${em}月${ev}。該人當時的實足年齡是多少歲？`,
        age,
        [age + 1, age - 1, age + 2],
        `${ey} − ${born} = ${ey - born}。${em}月${em < bm ? `尚未到${bm}月的生日，須減1，所以是${age}歲` : `已過${bm}月的生日，所以是${age}歲`}。`,
        { unit: '歲', step: 1 },
      )
    },
    () => {
      const [p, c] = scene(KIN)
      const y = int(8, 18)
      const m = int(4, 7)
      const t = int(2, 6)
      const a = m * (y - t) + t
      need(y - t >= 3 && a - y >= 22 && a - y <= 40)
      solve(1, t + 20, (x) => a - x === m * (y - x), t)
      return num(
        `${p}今年${a}歲，${c}今年${y}歲。多少年前${p}的年齡是${c}的${m}倍？`,
        t,
        [y - t, (m * y - a) / m, t + 1, t * 2],
        `年齡差為${a - y}歲。當時${c}的年齡 = ${a - y} ÷ ${m - 1} = ${y - t}歲，即 ${y} − ${y - t} = ${t}年前。`,
        { unit: '年', step: 1 },
      )
    },
    () => {
      const n = int(3, 6)
      const avg = int(24, 40)
      const t = int(3, 9)
      const s = scene(['某工作小組', '某支參賽隊伍', '某合唱團'])
      return num(
        `${s}有${n}名成員，今年的平均年齡是${avg}歲。${t}年後，這${n}人的年齡總和是多少歲？`,
        n * (avg + t),
        [n * avg + t, n * avg, n * (avg + t) + t, n * avg - n * t],
        `今年總和 = ${n} × ${avg} = ${n * avg}歲。${t}年後每人增加${t}歲，共增加${n * t}歲，總和為${n * (avg + t)}歲。`,
        { unit: '歲', step: t },
      )
    },
  ],
)

// ---------- weighted averages ----------

const half = (x) => {
  need(isInt(x * 2))
  return x
}
const avgOpt = (a, unit = '分', o = {}) => ({ unit, dp: isInt(a) ? 0 : 1, step: isInt(a) ? 2 : 1, ...o })

topic(
  'average',
  [
    () => {
      const m1 = int(60, 75)
      const m2 = m1 + int(6, 15)
      const r = smallRatio(1, 5)
      const all = tidy((m1 * r[0] + m2 * r[1]) / sum(r), 1)
      const k = int(4, 12)
      const n = sum(r) * k
      return num(
        `某次考核中，甲組平均${m1}分，乙組平均${m2}分，兩組合計${n}人，總平均分為${f(all)}分。甲組有多少人？`,
        r[0] * k,
        [r[1] * k, n / 2, r[0] * k + k],
        `人數之比等於與總平均分差距的反比：甲:乙 = (${m2} − ${f(all)}) : (${f(all)} − ${m1}) = ${r.join(':')}。甲組 = ${n} × ${r[0]}/${sum(r)} = ${r[0] * k}人。`,
        { unit: '人', max: n - 1 },
      )
    },
    () => {
      const n = pick([5, 7, 9])
      const h = (n + 1) / 2
      const a = int(60, 85)
      const b = int(60, 85)
      const all = int(65, 82)
      const mid = h * (a + b) - n * all
      need(a !== b && all !== a && all !== b && mid > 40 && mid < 100 && mid !== all)
      const [s, c, u] = scene([
        [`${person()}參加了${n}次測驗`, '次', '分'],
        [`某櫃枱記錄了連續${n}天處理的個案數目`, '天', '宗'],
      ])
      return num(
        `${s}。前${h}${c}平均為${a}${u}，後${h}${c}平均為${b}${u}，全部${n}${c}平均為${all}${u}。第${h}${c}是多少${u}？`,
        mid,
        [a + b - all, h * (a + b) - (n + 1) * all, (h - 1) * (a + b) - (n - 1) * all],
        `前${h}${c}與後${h}${c}都包含第${h}${c}，所以第${h}${c} = ${h} × ${a} + ${h} × ${b} − ${n} × ${all} = ${mid}。`,
        { unit: u },
      )
    },
    () => {
      const n = int(4, 9)
      const a = int(68, 80)
      const target = a + int(2, 6)
      const s = target + int(4, 12)
      need(s <= 100)
      const k = whole((n * (target - a)) / (s - target))
      need(k >= 2 && k <= 10)
      solve(1, 100, (x) => n * a + x * s === (n + x) * target, k)
      return num(
        `${person()}首${n}次考核的平均分是${a}分。若其後每次考核都得${s}分，最少還要考核多少次，才能令全部考核的平均分達到${target}分？`,
        k,
        [(n * (target - a)) / (s - a), (n * (target - a)) / (s - target) + 1, n, k - 1],
        `首${n}次共欠 ${n} × (${target} − ${a}) = ${n * (target - a)}分，其後每次多出 ${s} − ${target} = ${s - target}分，所以需 ${n * (target - a)} ÷ ${s - target} = ${k}次。`,
        { unit: '次', step: 1 },
      )
    },
    () => {
      const n = int(5, 12)
      const a = int(28, 45)
      const d = pick([1, 1.5, 2, 2.5, 3])
      const out = int(40, 62)
      const inn = whole(out - n * d)
      need(inn >= 20)
      return num(
        `某部門${n}名職員的平均年齡為${a}歲。一名${out}歲的職員離職，由一名新職員接替後，平均年齡下降${f(d)}歲。新職員多少歲？`,
        inn,
        [a - n * d, out - (n - 1) * d, out - (n + 1) * d, a - d],
        `人數不變，總年齡減少 ${n} × ${f(d)} = ${f(n * d)}歲。新職員年齡 = ${out} − ${f(n * d)} = ${inn}歲。`,
        { unit: '歲', min: 18 },
      )
    },
    () => {
      const ns = [by(10, 50, 10), by(10, 50, 10), by(10, 50, 10)]
      need(new Set(ns).size === 3)
      const ms = [int(60, 90), int(60, 90), int(60, 90)]
      const all = tidy(sum(ns.map((n, i) => n * ms[i])) / sum(ns), 1)
      need(Math.abs(all - sum(ms) / 3) >= 1)
      solve(0, 100, (x) => same(ns[0] * ms[0] + ns[1] * ms[1] + ns[2] * x, all * sum(ns)), ms[2])
      const names = ['甲班', '乙班', '丙班']
      return num(
        `下表為某培訓課程三班學員的考核成績：\n${table(['班別', '人數', '平均分'], names.map((nm, i) => [nm, ns[i], i < 2 ? ms[i] : '？']))}\n已知全體學員的平均分為${f(all)}分，丙班的平均分是多少？`,
        ms[2],
        [3 * all - ms[0] - ms[1], ms[2] + 3, ms[2] - 4],
        `總分 = ${sum(ns)} × ${f(all)} = ${f(sum(ns) * all)}。丙班總分 = ${f(sum(ns) * all)} − ${ns[0]} × ${ms[0]} − ${ns[1]} × ${ms[1]} = ${ns[2] * ms[2]}，平均分 = ${ns[2] * ms[2]} ÷ ${ns[2]} = ${ms[2]}。`,
        { unit: '分', max: 100 },
      )
    },
    () => {
      const v = [int(20, 60), int(20, 60), int(20, 60)]
      need(new Set(v).size === 3)
      const [x, y, z] = people(3)
      const ab = (v[0] + v[1]) / 2
      const bc = (v[1] + v[2]) / 2
      const ca = (v[2] + v[0]) / 2
      return num(
        `三名職員本週處理的檔案數目如下：${x}與${y}平均${f(ab)}份，${y}與${z}平均${f(bc)}份，${z}與${x}平均${f(ca)}份。${y}處理了多少份？`,
        v[1],
        [v[0], v[2], (ab + bc) / 2, ab + bc - ca],
        `三個平均數之和正好是三人的總數：${f(ab)} + ${f(bc)} + ${f(ca)} = ${sum(v)}。${y} = ${sum(v)} − 2 × ${f(ca)} = ${v[1]}份。`,
        { unit: '份' },
      )
    },
  ],
  [
    () => {
      const n1 = by(10, 40, 5)
      const n2 = by(10, 40, 5)
      need(n1 !== n2)
      const m1 = int(60, 75)
      const m2 = m1 + int(4, 16)
      const all = half((n1 * m1 + n2 * m2) / (n1 + n2))
      need(all !== (m1 + m2) / 2)
      const [a, b] = scene([
        ['男學員', '女學員'],
        ['日班學員', '夜班學員'],
        ['甲組考生', '乙組考生'],
      ])
      return num(
        `某次測驗中，${n1}名${a}平均得${m1}分，${n2}名${b}平均得${m2}分。全體的平均分是多少？`,
        all,
        [(m1 + m2) / 2, (n2 * m1 + n1 * m2) / (n1 + n2), all + 1.5],
        `總分 = ${n1} × ${m1} + ${n2} × ${m2} = ${n1 * m1 + n2 * m2}，平均分 = ${n1 * m1 + n2 * m2} ÷ ${n1 + n2} = ${f(all)}。`,
        avgOpt(all),
      )
    },
    () => {
      const w = pick([[50, 30, 20], [60, 30, 10], [40, 40, 20], [50, 20, 30], [40, 30, 30], [70, 20, 10]])
      const s = [int(60, 95), int(60, 95), int(60, 95)]
      const all = half(sum(w.map((x, i) => x * s[i])) / 100)
      need(Math.abs(all - sum(s) / 3) >= 1)
      return num(
        `某招聘的總成績按以下比重計算：筆試${w[0]}%、面試${w[1]}%、履歷評審${w[2]}%。${person()}三項分別得${s[0]}分、${s[1]}分和${s[2]}分，其總成績是多少分？`,
        all,
        [sum(s) / 3, (w[2] * s[0] + w[1] * s[1] + w[0] * s[2]) / 100, all - 2],
        `加權平均 = ${w.map((x, i) => `${s[i]} × ${x}%`).join(' + ')} = ${f(all)}分。`,
        avgOpt(all),
      )
    },
    () => {
      const n = int(4, 8)
      const a = int(65, 82)
      const d = int(1, 4)
      const s = a + (n + 1) * d
      need(s <= 100)
      return num(
        `${person()}首${n}次測驗平均得${a}分。第${n + 1}次測驗要得多少分，才能令平均分提高${d}分？`,
        s,
        [a + n * d, a + d, a + (n + 2) * d, (n + 1) * d + a - n],
        `${n + 1}次的總分須為 ${n + 1} × ${a + d} = ${(n + 1) * (a + d)}，減去首${n}次的${n * a}分，得${s}分。`,
        { unit: '分', max: 100 },
      )
    },
    () => {
      const [x, y, z] = people(3)
      const a = int(65, 80)
      const d1 = int(2, 8)
      const d2 = d1 + int(4, 12)
      const mid = a
      const top = a + d1
      const low = top - d2
      const avg = whole((top + mid + low) / 3)
      return num(
        `${x}、${y}和${z}參加同一測驗，平均得${avg}分。${x}得分最高，比第二名的${y}高${d1}分，比第三名的${z}高${d2}分。${y}得多少分？`,
        mid,
        [top, low, avg - d1, avg + d1],
        `設${x}得t分：t + (t − ${d1}) + (t − ${d2}) = ${3 * avg}，t = ${top}。${y}得 ${top} − ${d1} = ${mid}分。`,
        { unit: '分', max: 100 },
      )
    },
    () => {
      const n = pick([5, 8, 10, 20, 25])
      const a = int(60, 80)
      const right = int(70, 98)
      const wrong = right - int(3, 9) * 5
      const fixed = tidy(a + (right - wrong) / n, 1)
      need(fixed - a >= 1)
      return num(
        `計算${n}名考生的平均分時，誤把其中一人的${right}分記成${wrong}分，得出平均分${a}分。正確的平均分是多少？`,
        fixed,
        [a - (right - wrong) / n, a + (right - wrong) / 10, a + (right - wrong) / (n * 2)],
        `總分少計了 ${right} − ${wrong} = ${right - wrong}分，平均分應增加 ${right - wrong} ÷ ${n} = ${f(fixed - a)}分，即${f(fixed)}分。`,
        avgOpt(fixed),
      )
    },
  ],
)

// ---------- mean and median extremes ----------

/** Exhaustive search over non-decreasing integer lists of length n with given sum and bounds. */
function extreme(n, total, lo, hi, ok, score, better, gap = 0) {
  let best = null
  const cur = []
  const walk = (i, from, left) => {
    if (i === n) {
      if (left === 0 && ok(cur)) {
        const s = score(cur)
        if (best === null || better(s, best)) best = s
      }
      return
    }
    const rest = n - i
    for (let v = Math.max(from, left - (rest - 1) * hi); v <= Math.min(hi, Math.floor(left / rest)); v++) {
      cur.push(v)
      walk(i + 1, v + gap, left - v)
      cur.pop()
    }
  }
  walk(0, lo, total)
  return best
}
/** Can n integers >= lo with median `med` and maximum `top` sum to `total`? */
const feasible = (n, total, lo, med, top) => {
  const h = (n - 1) / 2
  const least = h * lo + h * med + top
  const most = (h + 1) * med + h * top
  return top >= med && least <= total && total <= most
}
const medianOf = (list) => {
  const s = [...list].sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}
const COUNTS = [
  ['名職員', '本週處理的個案數目', '宗'],
  ['支隊伍', '在比賽中的得分', '分'],
  ['個櫃枱', '今天接待的市民人數', '人'],
  ['個分處', '本月收到的投訴數目', '宗'],
]

topic(
  'median',
  [
    () => {
      const n = pick([5, 7])
      const h = (n - 1) / 2
      const med = int(10, 30)
      const total = n * med - int(h + 2, h * (med - 3))
      const mean = tidy(total / n, 1)
      const rest = total - (h + 1) * med
      const ans = Math.floor(rest / h)
      need(ans >= 2 && ans < med - 1)
      if (n === 5) check(extreme(5, total, 0, med, (l) => l[2] === med, (l) => l[0], (a, b) => a > b) === ans, 'maximin')
      else check(h * ans <= rest && h * (ans + 1) > rest, 'maximin7')
      const [who, what, u] = scene(COUNTS)
      return num(
        `${n}${who}${what}均為整數，平均數是${f(mean)}，中位數是${med}。其中最小的一個數值最大可能是多少？`,
        ans,
        [ans + 1, Math.floor((total - h * med) / (h + 1)), Math.floor(2 * mean - med), Math.floor((total - med) / (n - 1))],
        `總和 = ${n} × ${f(mean)} = ${total}。要令最小值盡量大，中位數及其後共${h + 1}個數都取${med}，前面${h}個數合共 ${total} − ${h + 1} × ${med} = ${rest}。平均分配後最小值最大為${ans}。`,
        { unit: u, step: 1 },
      )
    },
    () => {
      const n = pick([5, 7, 9])
      const h = (n - 1) / 2
      const med = int(15, 40)
      const lo = pick([1, 2, 5, 10])
      const mean = med - int(1, 6)
      const total = n * mean
      const ans = total - h * lo - h * med
      need(ans > med + 3 && ans < total)
      check(feasible(n, total, lo, med, ans) && !feasible(n, total, lo, med, ans + 1), 'maximax')
      const [who, what, u] = scene(COUNTS)
      return num(
        `${n}${who}${what}均為不小於${lo}的整數，平均數是${mean}，中位數是${med}。其中最大的一個數值最大可能是多少？`,
        ans,
        [total - h * lo - (h + 1) * med, total - (n - 1) * med, total - (h - 1) * lo - (h + 1) * med, ans + med - mean],
        `總和 = ${total}。要令最大值盡量大，其餘各數盡量小：前${h}個取${lo}，中位數起的${h}個取${med}。最大值 = ${total} − ${h} × ${lo} − ${h} × ${med} = ${ans}。`,
        { unit: u, min: med },
      )
    },
    () => {
      const n = pick([5, 7])
      const h = (n - 1) / 2
      const med = int(8, 25)
      const total = n * med + int(h + 3, h * 15)
      const mean = tidy(total / n, 1)
      const rest = total - (h + 1) * med
      const ans = Math.ceil(rest / h)
      if (n === 5) check(extreme(5, total, med, total, (l) => l[2] === med, (l) => l[4], (a, b) => a < b) === ans, 'minimax')
      else check(h * ans >= rest && h * (ans - 1) < rest, 'minimax7')
      const [who, what, u] = scene(COUNTS)
      return num(
        `${n}${who}${what}均為整數，平均數是${f(mean)}，中位數是${med}。其中最大的一個數值最小可能是多少？`,
        ans,
        [ans - 1, Math.ceil((total - h * med) / (h + 1)), Math.ceil(2 * mean - med), rest - (h - 1) * med],
        `總和 = ${total}。要令最大值盡量小，中位數及之前的${h + 1}個數都取${med}，餘下${h}個數合共 ${rest}，盡量平均分配，最大值最小為${ans}。`,
        { unit: u, step: 1 },
      )
    },
    () => {
      const n = 5
      const med = int(8, 16)
      const mean = med + int(1, 3)
      const total = n * mean
      const ans = total - 1 - 2 - med - (med + 1)
      need(ans > med + 2)
      check(extreme(5, total, 1, ans + 3, (l) => l[2] === med, (l) => l[4], (a, b) => a > b, 1) === ans, 'distinct max')
      return num(
        `5個互不相同的正整數，平均數是${mean}，中位數是${med}。其中最大的數最大可能是多少？`,
        ans,
        [total - 2 - 2 * med, ans - 2, total - 4 - 2 * med + med, ans + 4],
        `總和 = ${total}。其餘四數盡量小且互不相同，取1、2、${med}、${med + 1}。最大數 = ${total} − ${4 + 2 * med} = ${ans}。`,
      )
    },
    () => {
      const n = pick([10, 20, 25, 40])
      const pass = pick([50, 60])
      const low = by(10, 40, 5)
      const high = by(80, 100, 5)
      const mean = pass + pick([1, 2, 3])
      const ans = n * mean - low - high - (n - 3) * pass
      need(ans > pass + 3 && ans < high)
      return num(
        `${n}名考生參加測驗，合格分數為${pass}分，只有1人不合格。已知最低分為${low}分，最高分為${high}分，平均分為${mean}分，且分數均為整數。第二高的分數最高可能是多少？`,
        ans,
        [high, ans - 5, ans + 5, Math.round((n * mean - low - high) / (n - 2))],
        `總分 = ${n * mean}。其餘${n - 3}名合格考生都只取${pass}分時，第二高分最大：${n * mean} − ${low} − ${high} − ${n - 3} × ${pass} = ${ans}。`,
        { unit: '分', max: high, min: pass },
      )
    },
    () => {
      const n = int(20, 50)
      const mean = int(70, 80)
      const bar = mean + int(5, 12)
      const cap = 100
      const low = pick([40, 50, 60])
      const ans = Math.floor((n * (mean - low)) / (bar - low))
      need(ans < n && ans > 3 && (n * (mean - low)) % (bar - low) !== 0)
      const brute = Math.max(...range(0, n).filter((k) => k * bar + (n - k) * low <= n * mean && k * cap + (n - k) * (bar - 1) >= n * mean))
      check(brute === ans, 'threshold count')
      return num(
        `${n}名學員的測驗平均分為${mean}分，每人得分都是${low}至100之間的整數。最多有多少人取得${bar}分或以上？`,
        ans,
        [ans + 1, Math.floor((n * mean) / bar), Math.floor((n * (mean - low)) / (cap - low)), n - ans],
        `總分比全部取${low}分多出 ${n} × ${mean - low} = ${n * (mean - low)}分。每有一人達${bar}分最少要用去${bar - low}分，${n * (mean - low)} ÷ ${bar - low} 的整數部分為${ans}。`,
        { unit: '人', max: n },
      )
    },
  ],
  [
    () => {
      const n = pick([6, 7, 8])
      const list = range(1, n).map(() => int(10, 60))
      const med = medianOf(list)
      const mean = sum(list) / n
      const naive = n % 2 ? list[n >> 1] : (list[n / 2 - 1] + list[n / 2]) / 2
      need(med !== naive && Math.abs(med - mean) >= 1)
      const s = [...list].sort((a, b) => a - b)
      const [who, what, u] = scene(COUNTS)
      return num(
        `${n}${who}${what}依次為：${join(list)}。這組數據的中位數是多少？`,
        med,
        [naive, Math.round(mean), s[n >> 1], s[(n >> 1) - 1]],
        `先由小至大排列：${join(s)}。${n % 2 ? `正中間的第${(n + 1) / 2}個數是${med}` : `中位數是中間兩數的平均：(${s[n / 2 - 1]} + ${s[n / 2]}) ÷ 2 = ${f(med)}`}。`,
        { unit: u, dp: isInt(med) ? 0 : 1, step: 1 },
      )
    },
    () => {
      const n = pick([4, 5, 6])
      const mean = int(12, 30)
      const lo = int(1, 6)
      const ans = n * mean - (n - 1) * lo
      const [who, what, u] = scene(COUNTS)
      return num(
        `${n}${who}${what}平均為${mean}，且每一個都不小於${lo}。其中最大的一個最大可能是多少？`,
        ans,
        [n * mean, n * mean - n * lo, n * mean - lo, ans - mean],
        `總和 = ${n} × ${mean} = ${n * mean}。其餘${n - 1}個都取${lo}時，最大者 = ${n * mean} − ${n - 1} × ${lo} = ${ans}。`,
        { unit: u },
      )
    },
    () => {
      const n = 5
      const med = int(12, 30)
      const mean = med + int(-2, 4)
      const total = 5 * mean
      const ans = total - 2 * med
      need(mean !== med)
      check(feasible(5, total, 0, med, ans) && !feasible(5, total, 0, med, ans + 1), 'max5')
      return num(
        `5個非負整數的平均數是${mean}，中位數是${med}。其中最大的數最大可能是多少？`,
        ans,
        [total - 3 * med, total - med, total - 4 * med, total - 2 * mean],
        `總和 = ${total}。其餘四數盡量小，依次取0、0、${med}、${med}，最大數 = ${total} − ${2 * med} = ${ans}。`,
        { min: med },
      )
    },
    () => {
      const n = pick([5, 6, 8, 10])
      const mean = int(20, 60)
      const k = int(2, 4)
      const c = int(3, 9)
      const ans = k * mean + c
      return num(
        `一組共${n}個數據的平均數是${mean}。若把每個數據都乘以${k}再加${c}，新數據的平均數是多少？`,
        ans,
        [k * mean, k * (mean + c), k * mean + n * c, mean + c],
        `每個數據作相同的線性變換，平均數也作同樣變換：${mean} × ${k} + ${c} = ${ans}。`,
      )
    },
    () => {
      const n = pick([4, 5, 6])
      const mean = int(10, 40)
      const total = n * mean + int(0, n - 1)
      const ans = Math.ceil((total + (n * (n - 1)) / 2) / n)
      const top = (m) => sum(range(m - n + 1, m))
      check(range(mean, mean + n).find((m) => top(m) >= total) === ans, 'distinct minimax')
      return num(
        `${n}個互不相同的整數，總和為${total}。其中最大的數最小可能是多少？`,
        ans,
        [mean, ans + 1, mean + n - 1, ans - 1 === mean ? ans + 2 : ans - 1],
        `要令最大數盡量小，各數應盡量靠近它。以${ans - 1}為最大數時，${n}個數之和最多為${top(ans - 1)}，不足${total}；以${ans}為最大數時最多可達${top(ans)}，所以答案是${ans}。`,
        { step: 1 },
      )
    },
  ],
)

// ---------- independent probability ----------

const FR = [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [1, 6], [5, 6], [3, 8], [5, 8]]
/** Enumerates every outcome of independent events and sums those passing pred(mask). */
function outcomes(ps, pred) {
  let acc = [0, 1]
  for (let mask = 0; mask < 1 << ps.length; mask++) {
    const hits = ps.map((_, i) => Boolean(mask & (1 << i)))
    if (pred(hits)) acc = addf(acc, prodF(ps.map((p, i) => (hits[i] ? p : not(p)))))
  }
  return acc
}
const DICE = range(1, 6).flatMap((a) => range(1, 6).map((b) => [a, b]))
const EVENTS = [
  ['通過考核', '通過'],
  ['成功接通客戶電話', '成功'],
  ['在限期內完成報告', '完成'],
  ['射中目標', '射中'],
]

topic(
  'probability',
  [
    () => {
      const ps = sample(FR.slice(0, 9), 3)
      const parts = ps.map((p, i) => prodF(ps.map((q, j) => (i === j ? q : not(q)))))
      const ans = parts.reduce(addf)
      need(ans[1] <= 60)
      checkF(ans, outcomes(ps, (h) => h.filter(Boolean).length === 1), 'exactly one')
      const [ev, v] = scene(EVENTS)
      return prob(
        `甲、乙、丙三人各自獨立嘗試，${ev}的概率分別為${join(ps.map(fr))}。三人中恰好有一人${v}的概率是多少？`,
        ans,
        [prodF(ps), not(prodF(ps.map(not))), parts[0], outcomes(ps, (h) => h.filter(Boolean).length === 2)],
        `恰好一人${v}有三種互斥情況：${parts.map(fr).join('、')}（每種為一人${v}、另外兩人沒有${v}的概率之積），相加得${fr(ans)}。`,
      )
    },
    () => {
      const p = pick([[1, 2], [1, 3], [2, 3], [1, 4], [3, 4]])
      const n = pick([3, 4])
      const k = int(2, n - 1)
      const one = mulf(powF(p, k), powF(not(p), n - k))
      const ans = mulf([nCr(n, k), 1], one)
      need(ans[1] <= 256)
      checkF(ans, outcomes(Array(n).fill(p), (h) => h.filter(Boolean).length === k), 'binomial')
      const [ev, v] = scene([
        ['每次投籃命中', '命中'],
        ['每宗申請獲批', '獲批'],
        ['每次檢測呈陽性', '呈陽性'],
      ])
      return prob(
        `已知${ev}的概率為${fr(p)}，各次結果互相獨立。在${n}次中恰好有${k}次${v}的概率是多少？`,
        ans,
        [one, powF(p, k), mulf([n, 1], one), [k, n]],
        `某一特定次序的概率 = (${fr(p)})${sup(k)} × (${fr(not(p))})${n - k > 1 ? sup(n - k) : ''} = ${fr(one)}，共有${nCr(n, k)}種次序，所以概率 = ${nCr(n, k)} × ${fr(one)} = ${fr(ans)}。`,
      )
    },
    () => {
      const a = int(3, 9)
      const b = int(2, 8)
      need(a !== b)
      const either = (10 * a + 10 * b - a * b) / 100
      const one = (10 * a + 10 * b - 2 * a * b) / 100
      solve(1, 9, (t) => same(1 - ((10 - a) * (10 - t)) / 100, either), b)
      const [s, v] = scene([
        ['甲、乙兩部後備發電機各自獨立運作', '成功啟動'],
        ['甲、乙兩名譯員各自獨立審閱同一份譯稿', '發現該錯誤'],
      ])
      return dec(
        `${s}。已知甲${v.replace('該錯誤', '稿中某個錯誤')}的概率為${f(a / 10)}，至少一方${v}的概率為${f(either)}。恰好一方${v}的概率是多少？`,
        one,
        [either - a / 10, (a * b) / 100, b / 10, (a * (10 - b)) / 100],
        `兩者都沒有${v}的概率為${f(1 - either)}，所以乙沒有${v}的概率 = ${f(1 - either)} ÷ ${f((10 - a) / 10)} = ${f((10 - b) / 10)}，乙${v}的概率為${f(b / 10)}。恰好一方的概率 = ${f(a / 10)} × ${f((10 - b) / 10)} + ${f((10 - a) / 10)} × ${f(b / 10)} = ${f(one)}。`,
      )
    },
    () => {
      const [p, q] = sample([[1, 2], [1, 3], [2, 3], [1, 4], [2, 5], [1, 5], [3, 4]], 2)
      const [x, y] = people(2)
      const second = mulf(not(p), q)
      const third = prodF([not(p), not(q), p])
      const askThird = REP % 2 === 1
      const ans = askThird ? third : second
      need(ans[1] <= 150)
      return prob(
        `${x}和${y}輪流嘗試解開同一道謎題，${x}先開始，先解開者勝，遊戲隨即結束。每次嘗試中兩人解開的概率分別為${fr(p)}和${fr(q)}，各次互相獨立。遊戲恰好在第${askThird ? 3 : 2}次嘗試（由${askThird ? x : y}進行）結束的概率是多少？`,
        ans,
        askThird ? [mulf(p, p), mulf(not(q), p), prodF([not(p), not(q), not(p)]), mulf(not(p), p)] : [q, mulf(p, q), mulf(not(p), not(q)), mulf(p, not(q))],
        askThird
          ? `須首兩次都失敗而第三次成功：${fr(not(p))} × ${fr(not(q))} × ${fr(p)} = ${fr(ans)}。`
          : `須${x}第一次失敗而${y}接着成功：${fr(not(p))} × ${fr(q)} = ${fr(ans)}。`,
      )
    },
    () => {
      const r = pick([2, 3, 4, 5, 6])
      const a = pick([3, 4, 5, 6, 8])
      const b = pick([1, 2, 3])
      need(a > b && r !== 5)
      const ans = (r * a + (10 - r) * b) / 100
      const [c1, c2, ev] = scene([
        ['明天下雨', '不下雨', '航班延誤'],
        ['交通擠塞', '交通暢順', '遲到'],
        ['系統處於繁忙時段', '處於非繁忙時段', '出現故障'],
      ])
      return dec(
        `${c1 === '交通擠塞' ? '某天' : ''}${c1}的概率為${f(r / 10)}。若${c1.replace('明天', '')}，${ev}的概率為${f(a / 10)}；若${c2}，${ev}的概率為${f(b / 10)}。整體而言，${ev}的概率是多少？`,
        ans,
        [(a + b) / 20, (r * a) / 100, ((10 - r) * a + r * b) / 100, (a + b) / 10],
        `分兩種情況計算再相加：${f(r / 10)} × ${f(a / 10)} + ${f((10 - r) / 10)} × ${f(b / 10)} = ${f(ans)}。`,
      )
    },
  ],
  [
    () => {
      const a = int(3, 9)
      const b = int(2, 8)
      need(a !== b)
      const [ev, v] = scene(EVENTS)
      const [x, y] = people(2)
      return dec(
        `${x}${ev}的概率為${f(a / 10)}，${y}為${f(b / 10)}，兩人互不影響。兩人都${v}的概率是多少？`,
        (a * b) / 100,
        [(a + b) / 20, ((10 - a) * (10 - b)) / 100, 1 - ((10 - a) * (10 - b)) / 100, (a + b) / 10],
        `兩個獨立事件同時發生，概率相乘：${f(a / 10)} × ${f(b / 10)} = ${f((a * b) / 100)}。`,
      )
    },
    () => {
      const [p, q] = sample(FR, 2)
      const ans = addf(mulf(p, not(q)), mulf(not(p), q))
      checkF(ans, outcomes([p, q], (h) => h[0] !== h[1]), 'xor')
      const [ev, v] = scene(EVENTS)
      return prob(
        `甲、乙兩人${ev}的概率分別為${fr(p)}和${fr(q)}，且互相獨立。兩人中恰好有一人${v}的概率是多少？`,
        ans,
        [mulf(p, not(q)), mulf(not(p), q), not(mulf(not(p), not(q))), mulf(p, q)],
        `只有甲${v}：${fr(p)} × ${fr(not(q))} = ${fr(mulf(p, not(q)))}；只有乙${v}：${fr(not(p))} × ${fr(q)} = ${fr(mulf(not(p), q))}。兩者相加得${fr(ans)}。`,
      )
    },
    () => {
      const [desc, pred] = pick([
        ...range(4, 10).map((s) => [`點數之和為${s}`, ([a, b]) => a + b === s]),
        ...range(8, 10).map((s) => [`點數之和大於${s}`, ([a, b]) => a + b > s]),
        ['點數之積為偶數', ([a, b]) => (a * b) % 2 === 0],
        ['點數之積為奇數', ([a, b]) => (a * b) % 2 === 1],
        ['點數之和為3的倍數', ([a, b]) => (a + b) % 3 === 0],
        ['兩粒骰子點數相同', ([a, b]) => a === b],
      ])
      const c = DICE.filter(pred).length
      return prob(
        `同時擲兩粒均勻的骰子，${desc}的概率是多少？`,
        [c, 36],
        [[c, 21], [Math.ceil(c / 2), 36], [c + 1, 36], [c, 12], [1, 11]],
        `共有 6 × 6 = 36 種等可能結果，其中${desc}的有${c}種，概率 = ${eqf(c, 36)}。`,
      )
    },
    () => {
      const p = pick([[1, 2], [2, 3], [1, 3], [3, 4], [4, 5], [3, 5]])
      const n = pick([2, 3])
      const ans = powF(p, n)
      const [ev, v] = scene([
        ['每班巴士準時到站', '準時'],
        ['每份文件一次審核合格', '合格'],
        ['每次射門得分', '得分'],
      ])
      return prob(
        `${ev}的概率為${fr(p)}，各次互相獨立。連續${n}次全部${v}的概率是多少？`,
        ans,
        [p, [p[0] * n, p[1] * n + 1], powF(not(p), n), powF(p, n + 1), [p[0], p[1] * n]],
        `各次獨立，全部${v}的概率 = (${fr(p)})${sup(n)} = ${fr(ans)}。`,
      )
    },
    () => {
      const n = pick([20, 24, 30, 36, 40, 50, 60])
      const [a, b] = pick([[2, 3], [3, 5], [2, 5], [3, 4], [4, 6], [3, 7]])
      const c = range(1, n).filter((i) => i % a === 0 || i % b === 0).length
      const ca = Math.floor(n / a)
      const cb = Math.floor(n / b)
      const cab = Math.floor(n / lcm(a, b))
      check(c === ca + cb - cab, 'multiples')
      return prob(
        `從編號1至${n}的${n}張抽獎券中隨機抽出一張，編號是${a}的倍數或${b}的倍數（或兩者皆是）的概率是多少？`,
        [c, n],
        [[ca + cb, n], [cab, n], [n - c, n], [c - cab, n]],
        `${a}的倍數有${ca}個，${b}的倍數有${cb}個，其中${lcm(a, b)}的倍數${cab}個被重複計算。共 ${ca} + ${cb} − ${cab} = ${c}個，概率 = ${eqf(c, n)}。`,
      )
    },
  ],
)

// ---------- at least one ----------

topic(
  'atleast',
  [
    () => {
      const ps = sample(FR.slice(0, 9), 3)
      const none = prodF(ps.map(not))
      const ans = not(none)
      need(ans[1] <= 60)
      checkF(ans, outcomes(ps, (h) => h.some(Boolean)), 'at least one')
      const [s, v, w] = scene([
        ['三條通訊線路各自獨立運作，颱風期間保持暢通', '保持暢通', '一條線路'],
        ['三名專家各自獨立檢查同一系統，找出漏洞', '找出漏洞', '一人'],
        ['三個警報器各自獨立運作，事故中啟動', '啟動', '一個警報器'],
      ])
      return prob(
        `${s}的概率分別為${join(ps.map(fr))}。至少有${w}${v}的概率是多少？`,
        ans,
        [none, prodF(ps), ps.reduce(addf), not(prodF(ps))],
        `先求三者都未能${v}的概率：${ps.map((p) => fr(not(p))).join(' × ')} = ${fr(none)}。所求概率 = 1 − ${fr(none)} = ${fr(ans)}。`,
      )
    },
    () => {
      const n = pick([5, 6, 7])
      const k = pick([2, 3])
      need(2 * k <= n)
      const miss = [nCr(n - k, k), nCr(n, k)]
      const ans = not(miss)
      check(countSubsets(n, k, (s) => s.some((i) => i < k)) * ans[1] === ans[0] * nCr(n, k), 'overlap days')
      const [x, y] = people(2)
      const ctx = scene([
        [`從一週的${n}個工作天中各自隨機選${k}天當值`, '至少有一天同時當值'],
        [`從${n}個培訓課程中各自隨機選${k}個`, '至少選中一個相同的課程'],
      ])
      return prob(
        `${x}和${y}${ctx[0]}，兩人的選擇互相獨立。兩人${ctx[1]}的概率是多少？`,
        ans,
        [miss, [k, n], [k * k, n * n], [nCr(k, 1) * nCr(n - k, k - 1), nCr(n, k)]],
        `固定其中一人的選擇，另一人共有${nCr(n, k)}種選法，完全不重疊的有${nCr(n - k, k)}種，概率為${fr(miss)}。所以至少重疊一個的概率 = 1 − ${fr(miss)} = ${fr(ans)}。`,
      )
    },
    () => {
      const [q, target] = pick([[2, 90], [2, 95], [2, 99], [2, 80], [2, 98], [3, 95], [3, 99], [3, 90], [4, 95], [4, 99], [5, 99]])
      let n = 1
      while (100 > (100 - target) * q ** n) n++
      need(n >= 3)
      const s = scene(['某測試每次成功', '每次發送訊息成功送達', '每次嘗試成功接通熱線'])
      return num(
        `${s}的概率為${frac(q - 1, q)}，各次互相獨立。最少要進行多少次，才能令「至少成功一次」的概率不低於${target}%？`,
        n,
        [n - 1, n + 1, n + 2, 2 * n],
        `n次全部失敗的概率為 (1/${q})ⁿ，須不大於${100 - target}%。n = ${n - 1}時為1/${q ** (n - 1)}，仍太大；n = ${n}時為1/${q ** n}，符合要求。所以最少${n}次。`,
        { unit: '次', step: 1 },
      )
    },
    () => {
      const same3 = REP % 2 === 1
      const ps = same3 ? Array(3).fill(pick([[1, 2], [2, 3], [1, 3], [3, 4]])) : sample([[1, 2], [1, 3], [2, 3], [3, 4], [1, 4]], 3)
      const two = ps.map((_, i) => prodF(ps.map((q, j) => (i === j ? not(q) : q)))).reduce(addf)
      const ans = addf(two, prodF(ps))
      checkF(ans, outcomes(ps, (h) => h.filter(Boolean).length >= 2), 'at least two')
      return prob(
        `某系統由三個獨立元件組成，${same3 ? `每個元件正常運作的概率都是${fr(ps[0])}` : `各元件正常運作的概率分別為${join(ps.map(fr))}`}。只要至少兩個元件正常，系統便能運作。系統能運作的概率是多少？`,
        ans,
        [two, prodF(ps), not(prodF(ps.map(not))), mulf(ps[0], ps[1])],
        `恰好兩個正常的概率合共${fr(two)}，三個都正常的概率為${fr(prodF(ps))}，相加得${fr(ans)}。`,
      )
    },
    () => {
      const [n, d, k] = pick([[1, 6, 2], [1, 6, 3], [1, 4, 3], [1, 3, 3], [1, 3, 4], [1, 5, 3], [2, 5, 2], [1, 4, 2], [2, 3, 3]])
      const p = [n, d]
      const none = powF(not(p), k)
      const ans = not(none)
      checkF(ans, outcomes(Array(k).fill(p), (h) => h.some(Boolean)), 'repeat')
      const s = d === 6 ? `擲一粒均勻骰子${k}次，至少一次擲得6點` : scene([`每次抽獎中獎的概率為${fr(p)}，各次獨立。抽獎${k}次，至少中獎一次`, `每批貨物被抽中檢查的概率為${fr(p)}，各批獨立。${k}批貨物中至少有一批被抽中`])
      return prob(
        `${s}的概率是多少？`,
        ans,
        [[n * k, d], none, powF(p, k), mulf([k, 1], mulf(p, powF(not(p), k - 1)))],
        `全部不發生的概率 = (${fr(not(p))})${sup(k)} = ${fr(none)}，所以至少發生一次的概率 = 1 − ${fr(none)} = ${fr(ans)}。`,
        { maxD: 700 },
      )
    },
  ],
  [
    () => {
      const a = int(4, 9)
      const b = int(3, 8)
      need(a !== b)
      const none = ((10 - a) * (10 - b)) / 100
      const [s, v] = scene([
        ['甲、乙兩支救援隊各自獨立出動，成功找到失蹤者', '找到失蹤者'],
        ['甲、乙兩部伺服器各自獨立運作，某天正常運作', '正常運作'],
        ['甲、乙兩間供應商各自獨立報價，報價獲接納', '獲接納'],
      ])
      return dec(
        `${s}的概率分別為${f(a / 10)}和${f(b / 10)}。至少一方${v}的概率是多少？`,
        1 - none,
        [none, (a * b) / 100, (a + b) / 20, (a + b) / 10],
        `兩者都沒有${v}的概率 = ${f((10 - a) / 10)} × ${f((10 - b) / 10)} = ${f(none)}，所以至少一方${v}的概率 = 1 − ${f(none)} = ${f(1 - none)}。`,
      )
    },
    () => {
      const n = int(3, 6)
      const [s, v] = scene([
        [`${person()}每天準時下班的概率為1/2，各天互相獨立。在${n}個工作天中，至少有一天未能準時下班`, '全部準時'],
        [`一份測驗有${n}題是非題，考生每題都隨機作答。至少答對一題`, '全部答錯'],
        [`擲一枚均勻硬幣${n}次，至少出現一次正面`, '全部是反面'],
      ])
      const d = 2 ** n
      return prob(
        `${s}的概率是多少？`,
        [d - 1, d],
        [[1, d], [n - 1, n], [1, 2], [d / 2 - 1, d / 2], [n, d]],
        `${v}的概率 = (1/2)${sup(n)} = 1/${d}，所以所求概率 = 1 − 1/${d} = ${d - 1}/${d}。`,
      )
    },
    () => {
      const [p, q] = sample(FR, 2)
      const none = mulf(not(p), not(q))
      const ans = not(none)
      checkF(ans, outcomes([p, q], (h) => h[0] || h[1]), 'either')
      const [x, y] = people(2)
      return prob(
        `${x}和${y}各自申請一個資助計劃，獲批的概率分別為${fr(p)}和${fr(q)}，結果互相獨立。至少一人獲批的概率是多少？`,
        ans,
        [addf(p, q), none, mulf(p, q), addf(mulf(p, not(q)), mulf(not(p), q))],
        `兩人都不獲批的概率 = ${fr(not(p))} × ${fr(not(q))} = ${fr(none)}，至少一人獲批的概率 = 1 − ${fr(none)} = ${fr(ans)}。`,
      )
    },
    () => {
      const [desc, one, faces] = pick([
        ['擲兩粒均勻骰子，至少有一粒是6點', 1, 6],
        ['擲兩粒均勻骰子，至少有一粒的點數大於4', 2, 6],
        ['擲兩粒均勻骰子，至少有一粒的點數是3的倍數', 2, 6],
        ['擲兩粒均勻骰子，至少有一粒的點數小於3', 2, 6],
        ['兩道選擇題各有4個選項，其中只有一個正確。隨機作答這兩題，至少答對一題', 1, 4],
        ['三條路線中只有一條暢通。連續兩天各自隨機選一條路線，至少有一天選中暢通的路線', 1, 3],
        ['兩道選擇題各有5個選項，其中只有一個正確。隨機作答這兩題，至少答對一題', 1, 5],
      ])
      const c = faces * faces - (faces - one) ** 2
      return prob(
        `${desc}的概率是多少？`,
        [c, faces * faces],
        [[2 * one, faces], [(faces - one) ** 2, faces * faces], [one * one, faces * faces], [one, faces]],
        `兩者都不符合條件的概率 = ${frac(faces - one, faces)} × ${frac(faces - one, faces)} = ${frac((faces - one) ** 2, faces * faces)}，所以所求概率 = 1 − ${frac((faces - one) ** 2, faces * faces)} = ${frac(c, faces * faces)}。`,
      )
    },
    () => {
      const a = pick([1, 2, 3])
      const b = pick([1, 2, 4, 5])
      need(a !== b)
      const none = ((10 - a) * (10 - b)) / 100
      return dec(
        `甲設備在一年內發生故障的概率為${f(a / 10)}，乙設備為${f(b / 10)}，兩者互相獨立。一年內至少有一部設備發生故障的概率是多少？`,
        1 - none,
        [(a + b) / 10, (a * b) / 100, none, (a + b) / 20],
        `兩部都不故障的概率 = ${f((10 - a) / 10)} × ${f((10 - b) / 10)} = ${f(none)}，至少一部故障的概率 = 1 − ${f(none)} = ${f(1 - none)}。`,
      )
    },
  ],
)

// ---------- drawing without replacement ----------

const BAGS = [
  { intro: (a, b) => `袋中有${a}個紅球和${b}個白球`, x: '紅球', y: '白球', u: '個', both: '兩個球顏色相同', diff: '兩個球顏色不同' },
  { intro: (a, b) => `小組有${a}名男職員和${b}名女職員`, x: '男職員', y: '女職員', u: '人', both: '兩人性別相同', diff: '兩人為一男一女' },
  { intro: (a, b) => `一批文件中有${a}份中文文件和${b}份葡文文件`, x: '中文文件', y: '葡文文件', u: '份', both: '兩份文件語文相同', diff: '兩份文件語文不同' },
  { intro: (a, b) => `盒中有${a}張藍色入場券和${b}張黃色入場券`, x: '藍色入場券', y: '黃色入場券', u: '張', both: '兩張顏色相同', diff: '兩張顏色不同' },
]
const hyper = (a, b, k, r) => [nCr(a, r) * nCr(b, k - r), nCr(a + b, k)]
const checkHyper = (a, b, k, pred, ans) =>
  checkF(ans, [countSubsets(a + b, k, (s) => pred(s.filter((i) => i < a).length)), nCr(a + b, k)], 'hypergeometric')

topic(
  'drawing',
  [
    () => {
      const a = int(3, 6)
      const b = int(3, 6)
      need(a !== b)
      const g = scene(BAGS)
      const ans = hyper(a, b, 3, 2)
      checkHyper(a, b, 3, (r) => r === 2, ans)
      const n = a + b
      return prob(
        `${g.intro(a, b)}。從中隨機抽出3${g.u}，其中恰好有2${g.u === '人' ? '名' : g.u}${g.x}的概率是多少？`,
        ans,
        [[a * (a - 1) * b, n * (n - 1) * (n - 2)], [3 * a * a * b, n ** 3], hyper(a, b, 3, 1), [nCr(a, 2) * b + nCr(a, 3), nCr(n, 3)]],
        `總選法有 C(${n},3) = ${nCr(n, 3)} 種，恰好2${g.u === '人' ? '名' : g.u}${g.x}的選法有 C(${a},2) × ${b} = ${nCr(a, 2) * b} 種，概率 = ${eqf(...ans)}。`,
      )
    },
    () => {
      const a = int(2, 4)
      const b = int(4, 8)
      const k = pick([2, 3])
      const none = hyper(a, b, k, 0)
      const ans = not(none)
      checkHyper(a, b, k, (r) => r >= 1, ans)
      const [s, x, u] = scene([
        [`${a + b}件產品中有${a}件次品`, '次品', '件'],
        [`${a + b}份申請表中有${a}份資料不全`, '資料不全的申請表', '份'],
        [`${a + b}張抽獎券中有${a}張有獎`, '有獎的抽獎券', '張'],
      ])
      return prob(
        `${s}。從中隨機抽出${k}${u}，至少有1${u}是${x}的概率是多少？`,
        ans,
        [none, hyper(a, b, k, 1), [a * k, a + b], [(a + b) ** k - b ** k, (a + b) ** k]],
        `全部都不是${x}的概率 = C(${b},${k}) ÷ C(${a + b},${k}) = ${fr(none)}，所以所求概率 = 1 − ${fr(none)} = ${fr(ans)}。`,
      )
    },
    () => {
      const a = int(3, 6)
      const b = int(3, 7)
      need(a !== b)
      const n = a + b
      const g = scene(BAGS)
      const ans = [a * (a - 1) * b, n * (n - 1) * (n - 2)]
      checkF(ans, [countPerms(n, 3, (s) => s[0] < a && s[1] < a && s[2] >= a), nPr(n, 3)], 'ordered draw')
      return prob(
        `${g.intro(a, b)}。逐一隨機抽出，抽出後不放回。首兩次抽到的都是${g.x}，而第三次抽到${g.y}的概率是多少？`,
        ans,
        [hyper(a, b, 3, 2), [a * a * b, n ** 3], [a * (a - 1) * (b - 1), n * (n - 1) * (n - 2)], [a * (a - 1), n * (n - 1)]],
        `次序已指定，只有一種排法：${a}/${n} × ${a - 1}/${n - 1} × ${b}/${n - 2} = ${eqf(...ans)}。`,
        { maxD: 400 },
      )
    },
    () => {
      const a = int(2, 6)
      const b = int(2, 8)
      need(a !== b)
      const p = red([a * (a - 1), (a + b) * (a + b - 1)])
      need(p[1] <= 30)
      solve(1, 60, (m) => a * (a - 1) * p[1] === p[0] * (a + m) * (a + m - 1), b)
      return num(
        `袋中只有紅球和藍球，其中紅球有${a}個。隨機取出2個球（不放回），兩個都是紅球的概率為${fr(p)}。袋中有多少個藍球？`,
        b,
        [a + b, b + 1, b - 1, p[1] - a],
        `設共有n個球：${a}/n × ${a - 1}/(n − 1) = ${fr(p)}，得 n(n − 1) = ${(a + b) * (a + b - 1)}，n = ${a + b}。藍球有 ${a + b} − ${a} = ${b}個。`,
        { unit: '個', step: 1 },
      )
    },
    () => {
      const c = [int(2, 4), int(2, 4), int(2, 5)]
      need(new Set(c).size >= 2)
      const n = sum(c)
      const sameC = sum(c.map((v) => nCr(v, 2)))
      const ans = [sameC, nCr(n, 2)]
      const col = c.flatMap((v, i) => Array(v).fill(i))
      checkF(ans, [countSubsets(n, 2, ([i, j]) => col[i] === col[j]), nCr(n, 2)], 'three colours')
      const diff = REP % 2 === 1
      const res = diff ? not(ans) : ans
      return prob(
        `箱內有${c[0]}個紅色、${c[1]}個黃色和${c[2]}個綠色文件夾。隨機取出2個，兩個文件夾顏色${diff ? '不同' : '相同'}的概率是多少？`,
        res,
        [diff ? ans : not(ans), diff ? [n * n - sum(c.map((v) => v * v)), n * n] : [sum(c.map((v) => v * v)), n * n], diff ? [2, 3] : [1, 3]],
        `總取法 C(${n},2) = ${nCr(n, 2)} 種，同色取法 = ${c.map((v) => `C(${v},2)`).join(' + ')} = ${sameC} 種，同色概率為${fr(ans)}${diff ? `，不同色的概率 = 1 − ${fr(ans)} = ${fr(res)}` : ''}。`,
      )
    },
  ],
  [
    () => {
      const a = int(3, 8)
      const b = int(2, 6)
      need(a !== b)
      const n = a + b
      const g = scene(BAGS)
      const ans = hyper(a, b, 2, 2)
      checkHyper(a, b, 2, (r) => r === 2, ans)
      return prob(
        `${g.intro(a, b)}。先後隨機抽出2${g.u}且不放回，抽出的都是${g.x}的概率是多少？`,
        ans,
        [[a * a, n * n], [a, n], [a - 1, n - 1], [a * (a - 1), n * n]],
        `第一次抽中的概率為${a}/${n}，第二次為${a - 1}/${n - 1}，相乘得 ${eqf(a * (a - 1), n * (n - 1))}。`,
      )
    },
    () => {
      const a = int(2, 6)
      const b = int(2, 6)
      need(a !== b)
      const n = a + b
      const g = scene(BAGS)
      const ans = [nCr(a, 2) + nCr(b, 2), nCr(n, 2)]
      checkHyper(a, b, 2, (r) => r !== 1, ans)
      return prob(
        `${g.intro(a, b)}。隨機抽出2${g.u}（不放回），${g.both}的概率是多少？`,
        ans,
        [[a * a + b * b, n * n], [1, 2], not(ans), hyper(a, b, 2, 2)],
        `都是${g.x}：${a}/${n} × ${a - 1}/${n - 1}；都是${g.y}：${b}/${n} × ${b - 1}/${n - 1}。相加得 ${eqf(a * (a - 1) + b * (b - 1), n * (n - 1))}。`,
      )
    },
    () => {
      const a = int(2, 7)
      const b = int(2, 7)
      need(a !== b)
      const n = a + b
      const g = scene(BAGS)
      const ans = hyper(a, b, 2, 1)
      checkHyper(a, b, 2, (r) => r === 1, ans)
      return prob(
        `${g.intro(a, b)}。隨機抽出2${g.u}（不放回），${g.diff}的概率是多少？`,
        ans,
        [[a * b, n * (n - 1)], [2 * a * b, n * n], [1, 2], not(ans)],
        `有兩種先後次序：2 × ${a}/${n} × ${b}/${n - 1} = ${eqf(2 * a * b, n * (n - 1))}。`,
      )
    },
    () => {
      const n = int(8, 15)
      const a = int(2, 5)
      const [s, miss, hit, u] = scene([
        [`${n}張彩票中有${a}張可中獎`, '沒有中獎', '中獎', '張'],
        [`${n}個信封中有${a}個內有禮券`, '內無禮券', '抽到內有禮券的信封', '個'],
      ])
      return prob(
        `${s}。甲先隨機抽1${u}，${miss}，且不放回。乙再從餘下的隨機抽1${u}，乙${hit}的概率是多少？`,
        [a, n - 1],
        [[a, n], [a - 1, n - 1], [a, n - 2], [a + 1, n]],
        `抽走1${u}後剩${n - 1}${u}，而符合條件的仍有${a}${u}，所以概率 = ${eqf(a, n - 1)}。`,
      )
    },
    () => {
      const a = int(2, 4)
      const n = int(a + 5, 12)
      const b = n - a
      const ans = not(hyper(a, b, 2, 0))
      checkHyper(a, b, 2, (r) => r >= 1, ans)
      return prob(
        `${n}個燈泡中有${a}個已損壞。隨機取出2個檢查，至少有1個損壞的概率是多少？`,
        ans,
        [hyper(a, b, 2, 0), hyper(a, b, 2, 1), [2 * a, n], [a, n]],
        `兩個都完好的概率 = ${b}/${n} × ${b - 1}/${n - 1} = ${fr(hyper(a, b, 2, 0))}，所以至少1個損壞的概率 = ${fr(ans)}。`,
      )
    },
  ],
)

// ---------- combinations ----------


topic(
  'combination',
  [
    () => {
      const m = int(4, 7)
      const w = int(3, 5)
      const k = pick([3, 4])
      const ans = nCr(m + w, k) - nCr(m, k)
      check(ans === countSubsets(m + w, k, (s) => s.some((i) => i >= m)), 'at least one woman')
      const [x, y, g] = scene([
        ['男職員', '女職員', '工作小組'],
        ['技術人員', '行政人員', '評審委員會'],
      ])
      return ways(
        `從${m}名${x}和${w}名${y}中選出${k}人組成${g}，要求至少有1名${y}。共有多少種不同的選法？`,
        ans,
        [w * nCr(m + w - 1, k - 1), nCr(m + w, k), w * nCr(m, k - 1), ans - nCr(m, k - 1)],
        `用總數減去沒有${y}的選法：C(${m + w},${k}) − C(${m},${k}) = ${nCr(m + w, k)} − ${nCr(m, k)} = ${ans}。`,
      )
    },
    () => {
      const n = int(6, 10)
      const k = pick([3, 4])
      const ans = 2 * nCr(n - 2, k - 1)
      check(ans === countSubsets(n, k, (s) => s.includes(0) !== s.includes(1)), 'exactly one of two')
      const [x, y] = people(2)
      return ways(
        `從${n}名候選人中選出${k}人出席會議。${x}和${y}都是候選人，兩人中恰好要有一人入選。共有多少種選法？`,
        ans,
        [nCr(n - 2, k - 1), nCr(n, k) - nCr(n - 2, k - 2), nCr(n, k), 2 * nCr(n - 1, k - 1)],
        `先從這兩人中選1人（2種），再從其餘${n - 2}人中選${k - 1}人：2 × C(${n - 2},${k - 1}) = 2 × ${nCr(n - 2, k - 1)} = ${ans}。`,
      )
    },
    () => {
      const n = int(7, 11)
      const k = pick([3, 4])
      const ans = nCr(n - 1, k - 1) - nCr(n - 3, k - 3)
      check(ans === countSubsets(n, k, (s) => s.includes(0) && !(s.includes(1) && s.includes(2))), 'must and exclusive')
      return ways(
        `從包括甲、乙、丙在內的${n}名職員中選${k}人參加培訓。甲必須參加，乙和丙不能同時參加。共有多少種選法？`,
        ans,
        [nCr(n - 1, k - 1), nCr(n - 3, k - 1), 2 * nCr(n - 3, k - 2), nCr(n, k) - nCr(n - 2, k - 2)],
        `甲已入選，從其餘${n - 1}人選${k - 1}人有 C(${n - 1},${k - 1}) = ${nCr(n - 1, k - 1)} 種，減去乙、丙同時入選的 C(${n - 3},${k - 3}) = ${nCr(n - 3, k - 3)} 種，得${ans}種。`,
      )
    },
    () => {
      const [n, sizes] = pick([[6, [2, 2, 2]], [6, [3, 3]], [8, [4, 4]], [6, [1, 2, 3]], [7, [2, 2, 3]], [8, [2, 3, 3]], [7, [2, 3, 2]]])
      let left = n
      let prod = 1
      const steps = sizes.map((s) => {
        const t = `C(${left},${s})`
        prod *= nCr(left, s)
        left -= s
        return t
      })
      const div = [...new Set(sizes)].reduce((v, s) => {
        const c = sizes.filter((t) => t === s).length
        return v * nPr(c, c)
      }, 1)
      const ans = prod / div
      const even = div > 1
      return ways(
        `把${n}名職員分成${sizes.length}個小組，${new Set(sizes).size === 1 ? `每組${sizes[0]}人` : `各組人數分別為${join(sizes)}人`}（小組沒有編號或先後之分）。共有多少種分法？`,
        ans,
        even ? [prod, prod / 2 === ans ? ans * 3 : prod / 2, nCr(n, sizes[0]), ans / 2] : [prod * 2, nCr(n, sizes[0]), prod / 2, n * sizes[0]],
        `依次選出各組：${steps.join(' × ')} = ${prod}${even ? `。人數相同的小組沒有先後之分，須除以${div}，得${ans}` : `，即${ans}`}種。`,
      )
    },
    () => {
      const n = int(6, 12)
      if (REP % 2 === 0) {
        const ans = nCr(n, 2) - n
        check(ans === countSubsets(n, 2, ([i, j]) => j - i !== 1 && j - i !== n - 1), 'diagonals')
        return ways(`凸${n}邊形共有多少條對角線？`, ans, [nCr(n, 2), n * (n - 3), n * (n - 2), ans - n], `任意兩頂點連線共 C(${n},2) = ${nCr(n, 2)} 條，減去${n}條邊，得${ans}條。`, '條')
      }
      const m = int(3, 5)
      const o = int(3, 6)
      need(m !== o)
      const ans = nCr(m, 2) * o + nCr(o, 2) * m
      check(ans === countSubsets(m + o, 3, (s) => s.some((i) => i < m) && s.some((i) => i >= m)), 'triangles')
      return ways(
        `兩條平行直線上分別有${m}個和${o}個點。以這些點為頂點，共可組成多少個三角形？`,
        ans,
        [nCr(m + o, 3), m * o, nCr(m, 2) * nCr(o, 2), nCr(m, 2) * o],
        `三角形須在一線取2點、另一線取1點：C(${m},2) × ${o} + C(${o},2) × ${m} = ${nCr(m, 2) * o} + ${nCr(o, 2) * m} = ${ans}。`,
        '個',
      )
    },
    () => {
      const a = int(3, 6)
      const b = int(3, 6)
      const c = int(2, 4)
      const ans = nCr(a, 2) * b * c
      need(a !== b)
      return ways(
        `某委員會須由甲部門${a}人中選2人、乙部門${b}人中選1人、丙部門${c}人中選1人組成。共有多少種組成方法？`,
        ans,
        [nCr(a, 2) + b + c, nPr(a, 2) * b * c, nCr(a + b + c, 4), a * 2 * b * c],
        `分步選取用乘法：C(${a},2) × ${b} × ${c} = ${nCr(a, 2)} × ${b} × ${c} = ${ans}。`,
      )
    },
  ],
  [
    () => {
      const n = int(5, 12)
      const k = pick([2, 3, 4])
      need(k < n - 1 && nCr(n, k) <= 500)
      const s = scene([
        `從${n}名職員中選出${k}人參加講座`,
        `從${n}個建議方案中選出${k}個作深入研究`,
        `從${n}本書中選出${k}本借閱`,
      ])
      return ways(`${s}（不計先後次序），共有多少種選法？`, nCr(n, k), [nPr(n, k), n * k, nCr(n, k) / 2, n ** 2], `不計次序用組合：C(${n},${k}) = ${range(0, k - 1).map((i) => n - i).join(' × ')} ÷ (${range(1, k).reverse().join(' × ')}) = ${nCr(n, k)}。`)
    },
    () => {
      const m = int(3, 7)
      const w = int(3, 6)
      const i = pick([1, 2])
      const j = 2
      need(m !== w)
      const ans = nCr(m, i) * nCr(w, j)
      check(ans === countSubsets(m + w, i + j, (s) => s.filter((t) => t < m).length === i), 'mixed')
      return ways(
        `從${m}名男職員和${w}名女職員中選出${i}男${j}女組成代表隊，共有多少種選法？`,
        ans,
        [nCr(m, i) + nCr(w, j), nCr(m + w, i + j), nPr(m, i) * nPr(w, j)],
        `選男職員有${nCr(m, i)}種，選女職員有 C(${w},2) = ${nCr(w, 2)} 種，兩者相乘得${ans}種。`,
      )
    },
    () => {
      const n = int(6, 15)
      const s = scene([
        [`${n}位代表出席會議，每兩位代表都互相握手一次。總共握手多少次？`, '次'],
        [`${n}支球隊進行單循環比賽（每兩隊對賽一場），共需進行多少場比賽？`, '場'],
        [`${n}個辦事處之間每兩個都設一條專線，共需多少條專線？`, '條'],
      ])
      return ways(s[0], nCr(n, 2), [n * (n - 1), n * n, (n * (n + 1)) / 2, nCr(n - 1, 2)], `每兩個配成一對：${n} × ${n - 1} ÷ 2 = ${nCr(n, 2)}。`, s[1])
    },
    () => {
      const n = int(6, 10)
      const k = pick([3, 4])
      const must = REP % 2 === 0
      const ans = must ? nCr(n - 1, k - 1) : nCr(n - 1, k)
      check(ans === countSubsets(n, k, (s) => s.includes(0) === must), 'must')
      const who = person()
      return ways(
        `從包括${who}在內的${n}人中選出${k}人當值。若${who}${must ? '必須入選' : '不能入選'}，共有多少種選法？`,
        ans,
        [nCr(n, k), must ? nCr(n - 1, k) : nCr(n - 1, k - 1), nCr(n - 2, k - 1), nPr(n - 1, must ? k - 1 : k)],
        must ? `${who}已佔一個名額，只需從其餘${n - 1}人中選${k - 1}人：C(${n - 1},${k - 1}) = ${ans}。` : `只能從其餘${n - 1}人中選${k}人：C(${n - 1},${k}) = ${ans}。`,
      )
    },
    () => {
      const n = int(8, 16)
      const games = nCr(n, 2)
      solve(2, 100, (t) => nCr(t, 2) === games, n)
      return ways(
        `某棋賽採單循環制，每兩名棋手對賽一局，全部共賽${games}局。參賽棋手有多少人？`,
        n,
        [n - 1, n + 1, games / 2, Math.round(Math.sqrt(games))],
        `n人單循環共賽 n(n − 1)/2 局。n(n − 1) = ${2 * games} = ${n} × ${n - 1}，所以有${n}人。`,
        '人',
      )
    },
  ],
)

// ---------- arrangements ----------

const fact = (n) => nPr(n, n)
const adjacent = (s, i, j) => Math.abs(s.indexOf(i) - s.indexOf(j)) === 1
const ROW = ['排成一行拍照', '並排坐在同一排座位上', '依次上台發言']

topic(
  'arrangement',
  [
    () => {
      const n = int(5, 7)
      const g = pick([2, 3])
      const ans = fact(n - g + 1) * fact(g)
      check(ans === countPerms(n, n, (s) => {
        const idx = range(0, g - 1).map((i) => s.indexOf(i))
        return Math.max(...idx) - Math.min(...idx) === g - 1
      }), 'block')
      const who = g === 2 ? '甲、乙兩人' : '甲、乙、丙三人'
      return ways(
        `包括${who}在內的${n}人${scene(ROW)}，${who}必須相鄰。共有多少種排法？`,
        ans,
        [fact(n - g + 1), fact(n - g) * fact(g), fact(n) - ans, ans * 2],
        `把${who}視為一個整體，與其餘${n - g}人共${n - g + 1}個單位排列，有${n - g + 1}! = ${fact(n - g + 1)}種；整體內部有${g}! = ${fact(g)}種。相乘得${ans}種。`,
      )
    },
    () => {
      const n = int(5, 7)
      const ans = fact(n) - 2 * fact(n - 1)
      check(ans === countPerms(n, n, (s) => !adjacent(s, 0, 1)), 'apart')
      const [x, y] = people(2)
      return ways(
        `${n}人${scene(ROW)}，其中${x}與${y}不能緊接相鄰。共有多少種排法？`,
        ans,
        [2 * fact(n - 1), fact(n) - fact(n - 1), fact(n - 2) * nCr(n - 1, 2), fact(n - 1) * (n - 1)],
        `先排其餘${n - 2}人，有${fact(n - 2)}種，形成${n - 1}個空位；再把兩人插入不同空位，有 ${n - 1} × ${n - 2} 種。相乘得${ans}種。`,
      )
    },
    () => {
      const ds = [0, ...sample(range(1, 9), int(3, 5))].sort((a, b) => a - b)
      const n = ds.length
      const evens = ds.filter((d) => d % 2 === 0 && d !== 0).length
      need(evens >= 1)
      const withZero = (n - 1) * (n - 2)
      const other = evens * (n - 2) * (n - 2)
      const ans = withZero + other
      check(ans === countPerms(n, 3, ([i, j, k]) => ds[i] !== 0 && ds[k] % 2 === 0), 'even numbers')
      return ways(
        `用數字${join(ds)}組成沒有重複數字的三位偶數，共可組成多少個？`,
        ans,
        [(evens + 1) * (n - 1) * (n - 2), (evens + 1) * (n - 2) * (n - 2), withZero + evens * (n - 1) * (n - 2), (n - 1) * (n - 1) * (n - 2)],
        `個位為0時有 ${n - 1} × ${n - 2} = ${withZero}個；個位為其他偶數（${evens}個選擇）時，百位不能為0，有 ${evens} × ${n - 2} × ${n - 2} = ${other}個。合共${ans}個。`,
        '個',
      )
    },
    () => {
      const n = int(4, 6)
      const ans = fact(n) - 2 * fact(n - 1) + fact(n - 2)
      check(ans === countPerms(n, n, (s) => s[0] !== 0 && s[n - 1] !== 1), 'ends')
      return ways(
        `${n}個節目依次演出，甲節目不排第一，乙節目不排最後。共有多少種編排方法？`,
        ans,
        [(n - 1) * (n - 1) * fact(n - 2), fact(n) - 2 * fact(n - 1), (n - 2) * (n - 2) * fact(n - 2), (n - 1) * fact(n - 1), ans - fact(n - 3)],
        `全部排法${fact(n)}種，減去甲排第一的${fact(n - 1)}種和乙排最後的${fact(n - 1)}種，再加回被重複減去的${fact(n - 2)}種，得${ans}種。`,
      )
    },
    () => {
      const n = int(5, 6)
      const g = pick([2, 3])
      const ans = fact(n) / fact(g)
      check(ans === countPerms(n, n, (s) => range(1, g - 1).every((i) => s.indexOf(i - 1) < s.indexOf(i))), 'fixed order')
      return ways(
        `${n}項議程依次討論，其中${g === 2 ? '甲議程必須在乙議程之前' : '甲、乙、丙三項議程必須按甲先、乙次、丙後的次序'}（中間可插入其他議程）。共有多少種編排方法？`,
        ans,
        [fact(n - g + 1), ans / 2, ans * (g === 2 ? 2 : 3), fact(n - 1)],
        `全部排法有${n}! = ${fact(n)}種。這${g}項議程的${fact(g)}種先後次序中只有1種符合，所以有 ${fact(n)} ÷ ${fact(g)} = ${ans}種。`,
      )
    },
  ],
  [
    () => {
      const n = int(5, 10)
      const k = pick([2, 3])
      const roles = k === 2 ? scene(['主席和秘書', '正組長和副組長', '冠軍和亞軍']) : scene(['主席、副主席和秘書', '冠、亞、季軍', '第一、第二和第三發言人'])
      return ways(
        `從${n}人中產生${roles}（不可兼任）。共有多少種不同的結果？`,
        nPr(n, k),
        [nCr(n, k), n ** k, n * k, nPr(n - 1, k)],
        `各個位置互有分別，須考慮次序：${range(0, k - 1).map((i) => n - i).join(' × ')} = ${nPr(n, k)}。`,
      )
    },
    () => {
      const n = int(4, 6)
      const ans = 2 * fact(n - 1)
      check(ans === countPerms(n, n, (s) => s[0] === 0 || s[n - 1] === 0), 'either end')
      const who = person()
      return ways(
        `${n}人排成一行拍照，${who}必須站在兩端之一。共有多少種排法？`,
        ans,
        [fact(n - 1), fact(n), 2 * fact(n - 2), fact(n) - ans],
        `${who}有2個位置可選，其餘${n - 1}人有 ${range(1, n - 1).reverse().join(' × ')} = ${fact(n - 1)}種排法，共 2 × ${fact(n - 1)} = ${ans}種。`,
      )
    },
    () => {
      const ds = sample(range(1, 9), int(4, 6)).sort((a, b) => a - b)
      const n = ds.length
      const even = coin()
      const c = ds.filter((d) => (d % 2 === 0) === even).length
      need(c >= 1 && c < n)
      const ans = c * (n - 1) * (n - 2)
      check(ans === countPerms(n, 3, (s) => (ds[s[2]] % 2 === 0) === even), 'parity')
      return ways(
        `用數字${join(ds)}組成沒有重複數字的三位${even ? '偶' : '奇'}數，共可組成多少個？`,
        ans,
        [nPr(n, 3), c * n * n, c * (n - 1) * (n - 1), (n - c) * (n - 1) * (n - 2)],
        `先定個位，有${c}個選擇；百位和十位再從餘下數字中選：${c} × ${n - 1} × ${n - 2} = ${ans}。`,
        '個',
      )
    },
    () => {
      const a = int(2, 5)
      const b = int(2, 5)
      const c = int(2, 4)
      const [s, x, y, z] = scene([
        ['某證件編號由三段組成', '個字母', '個數字', '種顏色代號'],
        ['由甲地經乙地、丙地到丁地', '條路線', '條路線', '條路線'],
      ])
      const q = x === '條路線'
        ? `${s}：甲到乙有${a}條路線，乙到丙有${b}條，丙到丁有${c}條。由甲地到丁地共有多少種走法？`
        : `${s}：第一段可選${a}${x}之一，第二段可選${b}${y}之一，第三段可選${c}${z}之一。共可編出多少個不同編號？`
      return ways(q, a * b * c, [a + b + c, a * b + c, a * b * c * 2, (a + b) * c], `分步完成用乘法原理：${a} × ${b} × ${c} = ${a * b * c}。`, x === '條路線' ? '種' : '個')
    },
    () => {
      const n = int(3, 5)
      const m = int(3, 4)
      need(n !== m)
      const s = scene([
        `${n}名職員各自從${m}個培訓課程中任選一個（可選同一課程），共有多少種選法？`,
        `把${n}封不同的信件投入${m}個郵箱（每個郵箱可投多封），共有多少種投法？`,
      ])
      return ways(s, m ** n, [n ** m, n * m, nPr(Math.max(n, m), Math.min(n, m)), m ** (n - 1)], `每${s.startsWith('把') ? '封信' : '名職員'}都有${m}種選擇，共${n}${s.startsWith('把') ? '封' : '人'}：${m}${sup(n)} = ${m ** n}。`)
    },
  ],
)

// ---------- worst-case pigeonhole ----------

/** Largest draw that still fails `goal`, by exhaustive search over small stocks. */
function worst(stock, goal) {
  let best = 0
  const cur = []
  const walk = (i, taken) => {
    if (i === stock.length) {
      if (!goal(cur) && taken > best) best = taken
      return
    }
    for (let v = 0; v <= stock[i]; v++) {
      cur.push(v)
      walk(i + 1, taken + v)
      cur.pop()
    }
  }
  walk(0, 0)
  return best + 1
}
const COLOURS = ['紅色', '藍色', '綠色', '黃色', '白色']
const STOCKS = [
  ['抽屜內有', '文件夾', '個'],
  ['箱內混放着', '原子筆', '支'],
  ['袋中有', '籌碼', '個'],
  ['盒內有', '證件套', '個'],
]
const stockText = (st, [pre, what, u]) => `${pre}一批款式相同的${what}，其中${join(st.map((v, i) => `${COLOURS[i]}${v}${u}`))}`

topic(
  'pigeonhole',
  [
    () => {
      const k = int(4, 5)
      const st = [int(1, k - 2), int(5, 9), int(5, 10), int(6, 12)]
      const caps = st.map((v) => Math.min(v, k - 1))
      const ans = sum(caps) + 1
      check(ans === worst(st, (c) => c.some((v) => v >= k)), 'k same')
      const S = scene(STOCKS)
      const order = shuffle(st)
      return num(
        `${stockText(order, S)}。在看不見顏色的情況下，最少要取出多少${S[2]}，才能保證有${k}${S[2]}顏色相同？`,
        ans,
        [4 * (k - 1) + 1, ans - 1, 3 * (k - 1) + 1, 4 * k],
        `考慮最壞情況，每種顏色盡量取但不足${k}${S[2]}：${plus(order.map((v) => Math.min(v, k - 1)))} = ${ans - 1}。再取1${S[2]}便必有${k}${S[2]}同色，共${ans}${S[2]}。`,
        { unit: S[2], step: 1 },
      )
    },
    () => {
      const st = sample(range(3, 12), 3)
      const k = int(2, 3)
      const ans = st[0] + st[1] + k
      check(ans === worst(st, (c) => c[2] >= k), 'specific colour')
      const S = scene(STOCKS)
      return num(
        `${stockText(st, S)}。隨意摸取而不看顏色，最少要取出多少${S[2]}，才能保證其中有${k}${S[2]}是${COLOURS[2]}的？`,
        ans,
        [st[0] + st[1] + 1, 3 * (k - 1) + 1, Math.max(st[0], st[1]) + k, ans - 1],
        `最壞情況是先把${COLOURS[0]}和${COLOURS[1]}的全部取出（${st[0]} + ${st[1]} = ${st[0] + st[1]}），再取${k}${S[2]}才得到所需的${COLOURS[2]}，共${ans}${S[2]}。`,
        { unit: S[2], step: 1, max: sum(st) },
      )
    },
    () => {
      const st = sample(range(4, 10), 3).sort((a, b) => b - a)
      const k = int(2, 3)
      const ans = st[0] + 2 * (k - 1) + 1
      check(ans === worst(st, (c) => c.filter((v) => v >= k).length >= 2), 'two colours')
      const S = scene(STOCKS)
      return num(
        `${stockText(shuffle(st), S)}。不看顏色隨意摸取，最少要取出多少${S[2]}，才能保證有兩種顏色各至少${k}${S[2]}？`,
        ans,
        [3 * (k - 1) + 1, st[0] + k, st[0] + (k - 1) + 1, st[0] + st[1] + k],
        `最壞情況：取盡數量最多的一種（${st[0]}${S[2]}），另外兩種各取${k - 1}${S[2]}，共${ans - 1}${S[2]}；再取1${S[2]}即滿足條件，所以是${ans}${S[2]}。`,
        { unit: S[2], step: 1, max: sum(st) },
      )
    },
    () => {
      const c = pick([4, 5, 6, 7, 12])
      const k = int(3, 6)
      const n = c * (k - 1) + int(1, c)
      const ans = Math.ceil(n / c)
      const [s, g, u] =
        c === 12
          ? [`某部門有${n}名職員。可以肯定，至少有多少人在同一月份出生？`, '個月', '人']
          : c === 7
            ? [`某熱線在一週7天內共接獲${n}宗投訴。可以肯定，投訴最多的一天至少接獲多少宗？`, '天', '宗']
            : [`把${n}份檔案全部分給${c}名職員處理。可以肯定，分得最多的職員至少有多少份？`, '人', '份']
      return num(
        s,
        ans,
        [ans - 1, ans + 1, ans + 2],
        `若每${g}最多${k - 1}${u}，總數最多 ${c} × ${k - 1} = ${c * (k - 1)}，少於${n}，所以必有一${g}至少有${ans}${u}。`,
        { unit: u, step: 1 },
      )
    },
    () => {
      const c = int(3, 5)
      const pairs = int(2, 3)
      const ans = 2 * (pairs - 1) + c + 1
      check(ans === worst(Array(c).fill(2 * pairs), (d) => sum(d.map((v) => Math.floor(v / 2))) >= pairs), 'pairs')
      return num(
        `箱內有${c}種顏色的襪子，每種至少10隻，同色的兩隻可配成一對。在黑暗中最少摸出多少隻，才能保證配成${pairs}對？`,
        ans,
        [c + pairs, 2 * pairs, (pairs - 1) * c + 1 + pairs, c * 2 + 1, ans + 1],
        `最壞情況是已配成${pairs - 1}對（${2 * (pairs - 1)}隻），而${c}種顏色又各多出1隻單隻，共${ans - 1}隻。再摸1隻必成第${pairs}對，所以是${ans}隻。`,
        { unit: '隻', step: 1 },
      )
    },
  ],
  [
    () => {
      const c = int(3, 8)
      const k = int(2, 6)
      const ans = c * (k - 1) + 1
      const s = scene([
        `袋中有${c}種顏色的球，每種數量足夠。閉眼摸球，最少摸出多少個才能保證有${k}個同色？`,
        `自助售賣機隨機送出${c}款紀念品之一，每款存貨充足。最少購買多少次才能保證得到${k}件同款紀念品？`,
      ])
      return num(s, ans, [ans - 1, c * k, c + k, (c - 1) * (k - 1) + 1], `最壞情況是每種各得${k - 1}個，共 ${c} × ${k - 1} = ${ans - 1}個；再多1個便保證有${k}個相同，即${ans}。`, { step: 1 })
    },
    () => {
      const S = scene([
        ['扭蛋機內有', ['貓', '狗', '兔'], '個'],
        ['抽獎箱內有', ['一等獎', '二等獎', '三等獎'], '張'],
      ])
      const st = S[2] === '個' ? sample([5, 8, 10, 12, 15, 20, 25, 30, 40], 3) : [int(3, 6), int(8, 15), by(20, 40, 5)]
      const sorted = [...st].sort((a, b) => b - a)
      const ans = sorted[0] + sorted[1] + 1
      const [s, names, u] = S
      const desc = u === '個' ? `${s}${join(st.map((v, i) => `${v}個${names[i]}造型扭蛋`))}` : `${s}${join(st.map((v, i) => `${names[i]}券${v}張`))}`
      return num(
        `${desc}。每次隨機取出一${u}且不放回，最少取多少${u}才能保證三${u === '個' ? '款' : '種獎券'}都取到？`,
        ans,
        [sorted[1] + sorted[2] + 1, sorted[0] + sorted[2] + 1, sorted[0] + 1, ans - 1],
        `最壞情況是先取盡數量最多的兩種：${sorted[0]} + ${sorted[1]} = ${ans - 1}，再取1${u}便集齊三種，共${ans}${u}。`,
        { unit: u },
      )
    },
    () => {
      const [c, what, grp] = pick([[12, '在同一月份出生', '月份'], [7, '在一星期中的同一天出生', '一星期'], [4, '在同一季出生', '季度'], [10, '出生年份的個位數字相同', '個位數字']])
      const k = int(2, 5)
      const ans = c * (k - 1) + 1
      return num(
        `最少要有多少名參加者，才能保證其中至少有${k}人${what}？`,
        ans,
        [ans - 1, c * k, c + k, c * k + 1],
        `${grp === '一星期' ? '一星期共有7天' : `${grp}共有${c}類`}。最壞情況每類各有${k - 1}人，即 ${c} × ${k - 1} = ${ans - 1}人，再加1人便保證有${k}人同類，共${ans}人。`,
        { unit: '人', step: 1 },
      )
    },
    () => {
      const st = [int(4, 9), int(4, 9), int(4, 9)]
      const ans = Math.max(...st) + 1
      const S = scene(STOCKS)
      return num(
        `${stockText(st, S)}。不看顏色隨意摸取，最少要取出多少${S[2]}，才能保證其中有兩種不同顏色？`,
        ans,
        [Math.min(...st) + 1, 3, sum(st) - Math.min(...st) + 1, ans + 1],
        `最壞情況是先取盡數量最多的顏色（${ans - 1}${S[2]}），再取1${S[2]}便有第二種顏色，共${ans}${S[2]}。`,
        { unit: S[2], step: 1 },
      )
    },
    () => {
      const n = int(30, 100)
      const c = pick([6, 8, 9, 11])
      need(n % c !== 0)
      const ans = Math.ceil(n / c)
      const s = scene([`把${n}本書放進${c}個書櫃`, `把${n}名學員編入${c}個班`])
      const u = s.includes('書') ? '本' : '人'
      return num(
        `${s}。${u === '本' ? '放書最多的書櫃' : '人數最多的一班'}最少有多少${u}？`,
        ans,
        [ans - 1, ans + 1, n % c],
        `${n} ÷ ${c} = ${ans - 1} 餘 ${n % c}。盡量平均分配時，餘下的要再分到其中一些，所以最多的一${u === '本' ? '櫃' : '班'}最少有${ans}${u}。`,
        { unit: u, step: 1 },
      )
    },
  ],
)

// ---------- calendar ----------

const WD = ['日', '一', '二', '三', '四', '五', '六'].map((d) => `星期${d}`)
const wd = (i) => WD[((i % 7) + 7) % 7]
const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0
const mdays = (y, m) => [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]
const dayNo = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / 86400000)
const realWd = (y, m, d) => new Date(Date.UTC(y, m - 1, d)).getUTCDay()
const dayItem = (q, ans, wrongs, e) => txt(q, wd(ans), [...wrongs, ans + 1, ans - 1, ans + 2, ans - 2].map(wd), e)
const md = (m, d) => `${m}月${d}日`
/** Days from (m1,d1) to (m2,d2) in year y, summed month by month. */
function gapDays(y, m1, d1, m2, d2) {
  const parts = m1 === m2 ? [d2 - d1] : [mdays(y, m1) - d1, ...range(m1 + 1, m2 - 1).map((m) => mdays(y, m)), d2]
  const total = sum(parts)
  check(total === dayNo(y, m2, d2) - dayNo(y, m1, d1), 'gap')
  return { parts, total }
}
const modText = (n) => (n < 7 ? `不足7天` : `${n} ÷ 7 = ${Math.floor(n / 7)} 餘 ${n % 7}`)

topic(
  'calendar',
  [
    () => {
      const y = int(2019, 2032)
      const m1 = int(1, 2)
      const m2 = m1 + int(2, 4)
      const d1 = int(3, 26)
      const d2 = int(3, 26)
      const { parts, total } = gapDays(y, m1, d1, m2, d2)
      const w = realWd(y, m1, d1)
      const ans = realWd(y, m2, d2)
      check(wd(w + total) === wd(ans), 'weekday')
      const alt = isLeap(y) ? -1 : 1
      return dayItem(
        `${y}年${md(m1, d1)}是${wd(w)}，同年${md(m2, d2)}是星期幾？`,
        ans,
        [ans + alt, ans - alt, ans + 1],
        `${y}年是${isLeap(y) ? '閏年，2月有29天' : '平年，2月有28天'}。相隔 ${plus(parts)} = ${total}天，${modText(total)}，由${wd(w)}順推${total % 7}天得${wd(ans)}。`,
      )
    },
    () => {
      const y = int(2020, 2030)
      const m1 = int(3, 9)
      const d0 = int(1, 12)
      const d1 = d0 + int(3, 14)
      const m2 = m1 + int(1, 2)
      const d2 = int(5, 28)
      const w0 = int(0, 6)
      const target = int(0, 6)
      const len = gapDays(y, m1, d1, m2, d2).total + 1
      const w1 = w0 + (d1 - d0)
      const ans = range(0, len - 1).filter((i) => (w1 + i) % 7 === target).length
      const first = (((target - w1) % 7) + 7) % 7
      check(ans === Math.floor((len - 1 - first) / 7) + 1, 'count weekdays')
      need(len % 7 !== 0)
      return num(
        `某年${md(m1, d0)}是${wd(w0)}。由同年${md(m1, d1)}至${md(m2, d2)}（包括首尾兩天），共有多少個${wd(target)}？`,
        ans,
        [ans + 1, ans - 1, ans + 2],
        `${md(m1, d1)}是${wd(w1)}，期間共${len}天，即${Math.floor(len / 7)}個整星期多${len % 7}天。多出的${len % 7}天由${wd(w1)}起計，${first < len % 7 ? '包括' : '不包括'}${wd(target)}，所以共有${ans}個。`,
        { unit: '個', step: 1 },
      )
    },
    () => {
      const y = int(2015, 2026)
      const span = int(3, 8)
      const m = int(3, 11)
      const d = int(1, 28)
      const leaps = range(y + 1, y + span).filter(isLeap).length
      const shift = span + leaps
      const w = realWd(y, m, d)
      check(wd(w + shift) === wd(realWd(y + span, m, d)), 'years')
      return dayItem(
        `${y}年${md(m, d)}是${wd(w)}。${y + span}年${md(m, d)}是星期幾？`,
        w + shift,
        [w + span, w + span + 2 * leaps, w + shift + 1],
        `每過一年星期推後1天，每經過一個2月29日再多推1天。這${span}年間有${leaps}個2月29日，共推後 ${span} + ${leaps} = ${shift}天${shift >= 7 ? `（${modText(shift)}）` : ''}，得${wd(w + shift)}。`,
      )
    },
    () => {
      const len = pick([30, 31])
      const m = pick(len === 30 ? [4, 6, 9, 11] : [1, 3, 5, 7, 8, 10, 12])
      const w1 = int(0, 6)
      const extra = range(0, len - 29).map((i) => w1 + i)
      const d = int(10, 27)
      const hits = range(0, 6).filter((s) => range(0, 6).every((t) => (range(1, len).filter((i) => (s + i - 1) % 7 === t).length === 5) === extra.some((e) => e % 7 === t)))
      check(hits.length === 1 && hits[0] === w1, 'five weekdays')
      return dayItem(
        `某年${m}月恰好有5個${extra.map(wd).join('、5個')}，星期中其餘各天都只有4個。該月${d}日是星期幾？`,
        w1 + d - 1,
        [w1 + d, w1 + d - 2, w1 + d + 1],
        `${m}月有${len}天，比4個星期多${len - 28}天，出現5次的就是1日至${len - 28}日對應的星期，所以1日是${wd(w1)}。${d}日在${d - 1}天後（${modText(d - 1)}），是${wd(w1 + d - 1)}。`,
      )
    },
    () => {
      const y = 2027
      const m = int(3, 11)
      const d = int(1, 10)
      const w = int(1, 5)
      const n = int(8, 20)
      let cur = d
      let left = n
      while (left > 0) {
        cur++
        const t = (w + cur - d) % 7
        if (t !== 0 && t !== 6) left--
      }
      need(cur <= mdays(y, m))
      const weeks = Math.floor(n / 5)
      const tail = n - 5 * weeks
      return num(
        `${md(m, d)}（${wd(w)}）收到一份申請，須在其後第${n}個工作天完成審批（收件當天不計，工作天為星期一至五，期間沒有公眾假期）。限期是該月哪一天？`,
        cur,
        [d + n, cur - 1, cur + 1, d + n + 2 * Math.floor(n / 7)],
        `每5個工作天相當於7個曆日：第${5 * weeks}個工作天是${md(m, d + 7 * weeks)}（${wd(w)}）。${tail ? `再往後數${tail}個工作天（跳過星期六、日），第${n}個工作天是${md(m, cur)}（${wd(w + cur - d)}）。` : ''}`,
        { show: (v) => `${v}日`, step: 1, max: 31 },
      )
    },
  ],
  [
    () => {
      const w = int(0, 6)
      const n = int(40, 400)
      need(n % 7 !== 0)
      const back = REP % 2 === 1
      const ans = back ? w - n : w + n
      return dayItem(
        `今天是${wd(w)}，${n}天${back ? '前' : '後'}是星期幾？`,
        ans,
        [back ? w + n : w - n, ans + 1, ans - 1],
        `${modText(n)}。由${wd(w)}${back ? '倒' : '順'}推${n % 7}天，得${wd(ans)}。`,
      )
    },
    () => {
      const m1 = int(3, 10)
      const m2 = m1 + 1
      const d1 = int(2, 28)
      const d2 = int(2, 28)
      const { parts, total } = gapDays(2027, m1, d1, m2, d2)
      need(total % 7 !== 0)
      const w = int(0, 6)
      return dayItem(
        `某年${md(m1, d1)}是${wd(w)}，同年${md(m2, d2)}是星期幾？`,
        w + total,
        [w + total + (mdays(2027, m1) === 31 ? -1 : 1), w + total + (mdays(2027, m1) === 31 ? 1 : -1), w + total + 2],
        `${m1}月有${mdays(2027, m1)}天，相隔 ${plus(parts)} = ${total}天。${modText(total)}，由${wd(w)}順推${total % 7}天得${wd(w + total)}。`,
      )
    },
    () => {
      const m = pick([1, 3, 4, 5, 6, 7, 8, 9, 10, 11])
      const len = mdays(2027, m)
      const w = int(0, 6)
      const target = coin() ? (w + int(0, len - 29)) % 7 : (w + int(len - 28, 6)) % 7
      const days = range(1, len).filter((d) => (w + d - 1) % 7 === target)
      const last = days[days.length - 1]
      return num(
        `某年${m}月1日是${wd(w)}。該月最後一個${wd(target)}是哪一天？`,
        last,
        [last - 7, last + 1, last - 1, last + 7],
        `該月的${wd(target)}依次是${join(days)}日，${m}月共${len}天，所以最後一個是${last}日。`,
        { show: (v) => `${v}日`, step: 1, max: len },
      )
    },
    () => {
      const k = pick([3, 5])
      const step = pick([1, 7])
      const mid = step === 7 ? int(8, 24) : int(5, 26)
      need(step === 1 || k === 3)
      const total = k * mid
      const which = pick([0, k - 1])
      const ans = mid + (which - (k - 1) / 2) * step
      return num(
        `同一個月內連續${k}${step === 7 ? '個星期三' : '天'}的日期數字之和為${total}。其中${which ? '最遲' : '最早'}的是哪一天？`,
        ans,
        [mid, mid - (which - (k - 1) / 2) * step, ans + (which ? -1 : 1), mid + (which ? 1 : -1) * (step === 7 ? 14 : (k + 1) / 2)],
        `連續${k}個日期成等差，中間一天 = ${total} ÷ ${k} = ${mid}日。${which ? '最遲' : '最早'}的一天 = ${mid} ${which ? '+' : '−'} ${((k - 1) / 2) * step} = ${ans}日。`,
        { show: (v) => `${v}日`, step: 1, max: 31 },
      )
    },
    () => {
      const y = int(2018, 2030)
      const m = int(3, 12)
      const d = int(1, 28)
      const w = realWd(y, m, d)
      const shift = isLeap(y + 1) ? 2 : 1
      check(wd(w + shift) === wd(realWd(y + 1, m, d)), 'next year')
      return dayItem(
        `${y}年${md(m, d)}是${wd(w)}。${y + 1}年${md(m, d)}是星期幾？`,
        w + shift,
        [w + 3 - shift, w, w + 3],
        `期間${shift === 2 ? `經過${y + 1}年2月29日，共366天，366 = 52 × 7 + 2` : '沒有經過2月29日，共365天，365 = 52 × 7 + 1'}，所以星期推後${shift}天，是${wd(w + shift)}。`,
      )
    },
  ],
)

// ---------- cycles ----------


topic(
  'cycle',
  [
    () => {
      const b = pick([2, 3, 7, 8])
      const c = pick([2, 3, 4, 7, 8, 9].filter((v) => v !== b))
      const e1 = int(50, 2030)
      const e2 = int(50, 2030)
      const c1 = cycleOf(b)
      const c2 = cycleOf(c)
      const u1 = nth(c1, e1)
      const u2 = nth(c2, e2)
      const ans = (u1 + u2) % 10
      check(ans === (modPow(b, e1, 10) + modPow(c, e2, 10)) % 10, 'unit digit')
      return txt(
        `${pow(b, e1)} + ${pow(c, e2)} 的個位數字是多少？`,
        ans,
        shuffle([(u1 * u2) % 10, (nth(c1, e1 + 1) + u2) % 10, (nth(c1, e1 - 1) + u2) % 10, (b + c) % 10, (u1 + nth(c2, e2 + 1)) % 10, (ans + 5) % 10, (ans + 3) % 10]),
        `${b}的冪個位按${join(c1)}循環，${pow(b, e1)}的個位是${u1}；${c}的冪個位按${join(c2)}循環，${pow(c, e2)}的個位是${u2}。${u1} + ${u2} = ${u1 + u2}，個位是${ans}。`,
      )
    },
    () => {
      const pat = pick([[3, 1, 2], [2, 3, 1], [4, 2, 1], [1, 3, 2], [2, 1, 3], [3, 2, 2]])
      const names = scene([['紅', '黃', '藍'], ['白', '綠', '紫']])
      const seq = pat.flatMap((c, i) => Array(c).fill(i))
      const p = seq.length
      const n = int(80, 200)
      const r = n % p
      need(r >= 2)
      const t = int(0, 1)
      const full = Math.floor(n / p)
      const extra = seq.slice(0, r).filter((v) => v === t).length
      const ans = full * pat[t] + extra
      check(ans === range(1, n).filter((i) => nth(seq, i) === t).length, 'pattern count')
      return num(
        `一列旗幟按「${pat.map((c, i) => `${c}面${names[i]}旗`).join('、')}」的次序不斷重複排列。首${n}面旗中共有多少面${names[t]}旗？`,
        ans,
        [full * pat[t], (full + 1) * pat[t], ans + 1, ans - 1],
        `每${p}面一循環，${remText(n, p)}。${full}個完整循環有 ${full} × ${pat[t]} = ${full * pat[t]}面${names[t]}旗，餘下${r}面中有${extra}面，共${ans}面。`,
        { unit: '面', step: 1 },
      )
    },
    () => {
      const seq = sample(range(1, 9), pick([3, 4, 5]))
      const p = seq.length
      const n = int(50, 150)
      const r = n % p
      need(r !== 0)
      const full = Math.floor(n / p)
      const ans = full * sum(seq) + sum(seq.slice(0, r))
      check(ans === sum(range(1, n).map((i) => nth(seq, i))), 'cycle sum')
      return num(
        `數列 ${[...seq, ...seq].join('，')}，…… 按此規律不斷重複。首${n}項之和是多少？`,
        ans,
        [full * sum(seq), (full + 1) * sum(seq), full * sum(seq) + sum(seq.slice(p - r)), ans + seq[r]],
        `週期為${p}，每個週期之和為${sum(seq)}。${remText(n, p)}，總和 = ${full} × ${sum(seq)} + ${r > 1 ? `(${plus(seq.slice(0, r))})` : seq[0]} = ${ans}。`,
        { step: 3 },
      )
    },
    () => {
      const top = ['甲', '乙', '丙', '丁'].slice(0, pick([3, 4]))
      const bot = range(1, pick([4, 5, 6, 7]))
      need(gcd(top.length, bot.length) === 1)
      const n = int(60, 200)
      const show = (i) => `（${nth(top, i)}，${nth(bot, i)}）`
      return txt(
        `某編碼表的首4組如下：\n${table(['組號', ...range(1, 4).map(String)], [['上行', ...range(1, 4).map((i) => nth(top, i))], ['下行', ...range(1, 4).map((i) => nth(bot, i))]])}\n上行按「${join(top)}」循環，下行按1至${bot.length}循環。第${n}組是甚麼？`,
        show(n),
        [show(n + 1), show(n - 1), `（${nth(top, n + 1)}，${nth(bot, n)}）`, `（${nth(top, n)}，${nth(bot, n + 1)}）`],
        `上行：${remText(n, top.length)}，得${nth(top, n)}。下行：${remText(n, bot.length)}，得${nth(bot, n)}。`,
      )
    },
    () => {
      const work = int(2, 4)
      const rest = int(1, 2)
      const p = work + rest
      const w = int(1, 5)
      const k = range(1, 60).find((i) => (w + i * p) % 7 === 0)
      need(k !== undefined && k >= 2 && k <= 6)
      const ans = k * p
      return num(
        `${person()}按「連續工作${work}天、休息${rest}天」的規律輪值。某個${wd(w)}是一輪工作的第一天。最少再過多少天，新一輪工作的第一天會落在星期日？`,
        ans,
        [7 * p, ans + p, ans - p, 7 - w],
        `每輪${p}天，開始日每次推後${p}天。逐輪推算：${range(1, k).map((i) => wd(w + i * p)).join('、')}，經過${k}輪即 ${k} × ${p} = ${ans}天後落在星期日。`,
        { unit: '天', step: p },
      )
    },
  ],
  [
    () => {
      const seq = scene([
        ['紅', '橙', '黃', '綠', '藍'],
        ['甲', '乙', '丙', '丁', '戊', '己'],
        ['春', '夏', '秋', '冬'],
        ['金', '木', '水', '火', '土'],
      ])
      const p = seq.length
      const n = int(50, 300)
      return txt(
        `一列卡片上的字按「${join(seq)}」的次序不斷重複。第${n}張卡片上是哪個字？`,
        nth(seq, n),
        [nth(seq, n + 1), nth(seq, n - 1), nth(seq, n + 2)],
        `週期為${p}，${remText(n, p)}，所以第${n}個是「${nth(seq, n)}」。`,
      )
    },
    () => {
      const b = pick([2, 3, 7, 8])
      const e = int(30, 2030)
      const c = cycleOf(b)
      const ans = nth(c, e)
      check(ans === modPow(b, e, 10), 'unit')
      return txt(`${pow(b, e)} 的個位數字是多少？`, ans, c, `${b}的冪的個位數字按${join(c)}循環，週期為4。${remText(e, 4)}，所以個位是${ans}。`)
    },
    () => {
      const modes = scene([
        ['影印機', ['影印', '掃描', '傳真', '電郵傳送', '待機']],
        ['空調', ['製冷', '抽濕', '送風', '自動']],
        ['顯示屏', ['中文', '葡文', '英文', '日文', '韓文', '法文']],
      ])
      const [dev, list] = modes
      const s = int(0, list.length - 1)
      const n = int(30, 200)
      const p = list.length
      const ans = (s + n) % p
      return txt(
        `${dev}的選項按「${list.join('→')}→${list[0]}」循環切換，每按一次轉到下一個。現處於「${list[s]}」，按${n}次後是哪一項？`,
        list[ans],
        [list[(ans + 1) % p], list[(ans + p - 1) % p], list[(n - 1) % p], list[(ans + 2) % p]],
        `${p}項為一個循環，${n} ÷ ${p} = ${Math.floor(n / p)} 餘 ${n % p}。${n % p ? `由「${list[s]}」向後移${n % p}個，到「${list[ans]}」` : `剛好回到「${list[s]}」`}。`,
      )
    },
    () => {
      const [d, digits] = pick([[7, [1, 4, 2, 8, 5, 7]], [7, [2, 8, 5, 7, 1, 4]], [7, [4, 2, 8, 5, 7, 1]], [13, [0, 7, 6, 9, 2, 3]], [27, [0, 3, 7]], [37, [0, 2, 7]]])
      const top = d === 7 ? { 1: 1, 2: 2, 4: 3 }[digits[0]] : 1
      let r = top
      for (const g of digits) {
        r *= 10
        check(Math.floor(r / d) === g, 'decimal')
        r %= d
      }
      check(r === top, 'decimal period')
      const n = int(40, 200)
      const ans = nth(digits, n)
      return txt(
        `${top}/${d} = 0.${digits.join('')}${digits.join('')}……（循環小數）。小數點後第${n}位數字是多少？`,
        ans,
        [nth(digits, n + 1), nth(digits, n - 1), ...shuffle(digits), ...shuffle(range(0, 9))],
        `循環節「${digits.join('')}」共${digits.length}位。${remText(n, digits.length)}，所以是${ans}。`,
      )
    },
    () => {
      const p = int(4, 8)
      const names = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛'].slice(0, p)
      const n = int(40, 150)
      return txt(
        `${p}名職員按${join(names)}的固定次序輪流當值，每人一天。第1天由甲當值，第${n}天由誰當值？`,
        nth(names, n),
        [nth(names, n + 1), nth(names, n - 1), nth(names, n + 2)],
        `${remText(n, p)}，所以第${n}天由${nth(names, n)}當值。`,
      )
    },
  ],
)

// ---------- remainders, LCM and GCD ----------

const GOODS = [['紀念品', '份'], ['文件', '份'], ['樽裝水', '支'], ['口罩', '個']]

topic(
  'remainder',
  [
    () => {
      const ds = pick([[3, 4, 5], [4, 5, 6], [3, 5, 7], [5, 6, 8], [4, 6, 9], [6, 8, 10], [5, 7, 9]])
      const L = ds.reduce(lcm)
      need(L <= 400)
      const deficit = REP % 2 === 1
      const r = int(1, 2)
      const rems = ds.map((d) => (deficit ? d - r : r))
      const ans = range(Math.max(...ds), 2000).find((n) => ds.every((d, i) => n % d === rems[i]))
      check(ans === (deficit ? L - r : L + r), 'crt')
      const [g, u] = scene(GOODS)
      return num(
        `點算一批多於${Math.max(...ds)}${u}的${g}：${ds.map((d, i) => `每${d}${u}一組餘${rems[i]}${u}`).join('，')}。這批${g}最少有多少${u}？`,
        ans,
        [L, deficit ? L + r : L - r, ds.reduce((a, b) => a * b) + (deficit ? -r : r), ans + L],
        deficit
          ? `每種分法都差${r}${u}才剛好分完，所以總數加${r}是${join(ds)}的公倍數。最小公倍數為${L}，總數最少 ${L} − ${r} = ${ans}。`
          : `每種分法都餘${r}，所以總數減${r}是${join(ds)}的公倍數。最小公倍數為${L}，總數最少 ${L} + ${r} = ${ans}。`,
        { unit: u },
      )
    },
    () => {
      const [a, b] = pick([[5, 7], [4, 7], [5, 8], [6, 7], [7, 9], [5, 9], [7, 8], [8, 9]])
      const ra = int(1, a - 1)
      const rb = int(1, b - 1)
      need(ra !== rb && a - ra !== b - rb)
      const lo = by(100, 300, 50)
      const ans = range(lo + 1, lo + 200).find((n) => n % a === ra && n % b === rb)
      const seq = range(0, 12).map((i) => b * i + rb + b * Math.floor(lo / b)).filter((n) => n > lo && n <= ans)
      need(seq.length <= 6)
      return num(
        `某禮堂的座位數目多於${lo}個。若每排${a}個座位則餘${ra}個，若每排${b}個座位則餘${rb}個。禮堂最少有多少個座位？`,
        ans,
        [ans + a, ans - b > lo ? ans - b : ans + b, ans + a * b, ans + 2 * b],
        `列出大於${lo}且除以${b}餘${rb}的數：${join(seq)}，其中第一個除以${a}餘${ra}的是${ans}。`,
        { unit: '個' },
      )
    },
    () => {
      const [b, m] = pick([[2, 7], [3, 7], [5, 7], [3, 5], [2, 5], [4, 7], [2, 9], [4, 9], [3, 8], [2, 11], [3, 13]])
      const c = cycleOf(b, m)
      need(c.length >= 2 && c.length <= 6)
      const e = int(50, 2030)
      const ans = nth(c, e)
      check(ans === modPow(b, e, m), 'modpow')
      return txt(
        `${pow(b, e)} 除以${m}的餘數是多少？`,
        ans,
        [nth(c, e + 1), nth(c, e - 1), ...shuffle(range(1, m - 1))],
        `${b}的各次冪除以${m}的餘數依次為${join(c)}，以${c.length}為週期循環。${remText(e, c.length)}，所以餘數是${ans}。`,
      )
    },
    () => {
      const g = int(12, 30)
      const xs = sample([3, 4, 5, 6, 7, 8], 3)
      const rr = [int(1, 6), int(1, 6), int(2, 8)]
      const ns = xs.map((x, i) => g * x + rr[i])
      need(ns.map((n, i) => n - rr[i]).reduce(gcd) === g)
      return num(
        `${ns[0]}、${ns[1]}和${ns[2]}分別除以同一個正整數，餘數依次為${rr[0]}、${rr[1]}和${rr[2]}。這個除數最大是多少？`,
        g,
        [g / 2, g * 2, gcd(ns[0], ns[1]) > 8 ? gcd(ns[0], ns[1]) : g + 2, g - 3],
        `先減去餘數：${join(ns.map((n, i) => n - rr[i]))}，除數必能整除這三個數。它們的最大公因數是${g}。`,
      )
    },
    () => {
      const [a, b] = pick([[3, 4], [4, 6], [6, 8], [4, 5], [6, 9], [3, 5]])
      const L = lcm(a, b)
      const r = int(1, Math.min(a, b) - 1)
      const hi = pick([100, 150, 200, 300])
      const list = range(10, hi).filter((n) => n % a === r && n % b === r)
      const ans = list.length
      return num(
        `在10至${hi}的整數中，除以${a}餘${r}、除以${b}也餘${r}的數共有多少個？`,
        ans,
        [ans - 1, ans + 1, Math.floor(hi / (a * b)), ans + 2],
        `這些數減${r}後是${L}的倍數，即 ${list.slice(0, 3).join('、')}、……、${list[ans - 1]}，共 (${list[ans - 1]} − ${list[0]}) ÷ ${L} + 1 = ${ans}個。`,
        { unit: '個', step: 1 },
      )
    },
  ],
  [
    () => {
      const ds = pick([[4, 6], [6, 8], [6, 9], [8, 12], [4, 6, 8], [10, 12], [6, 10], [12, 18], [9, 12]])
      const L = ds.reduce(lcm)
      const start = 7 * 60
      need(L <= 120)
      return at(
        `${ds.length === 2 ? '兩' : '三'}條巴士路線分別每隔${ds.join('分鐘、')}分鐘開出一班。${clock(start)}各線同時開出，下一次同時開出是甚麼時候？`,
        start + L,
        [start + sum(ds), start + 2 * L, start + L / 2, start + ds.reduce((a, b) => a * b)],
        `再次同時開出的間隔是${join(ds)}的最小公倍數${L}分鐘，即${clock(start + L)}。`,
        { step: 6, span: 90 },
      )
    },
    () => {
      const g = int(6, 18)
      const [x, y] = smallRatio(3, 9)
      const [na, nb] = [g * x, g * y]
      const [p, q, up, uq] = scene([['原子筆', '記事簿', '支', '本'], ['蘋果', '橙', '個', '個'], ['毛巾', '肥皂', '條', '塊']])
      return num(
        `把${na}${up}${p}和${nb}${uq}${q}全部分裝成內容完全相同的禮物包。最多可分成多少包？`,
        g,
        [g / 2, x + y, g * 2, lcm(na, nb)],
        `包數須同時整除${na}和${nb}，最多為兩者的最大公因數${g}（每包有${x}${up}${p}和${y}${uq}${q}）。`,
        { unit: '包' },
      )
    },
    () => {
      const d = int(6, 15)
      const q = int(8, 30)
      const r = int(2, d - 1)
      const n = d * q + r
      const e = pick([3, 4, 7, 9, 11].filter((v) => v !== d))
      need(n % e !== 0)
      return num(
        `一個整數除以${d}，商是${q}，餘數是${r}。這個數除以${e}的餘數是多少？`,
        n % e,
        [(d * q) % e, (q + r) % e, r % e, (n % e) + 1, (n % e) + 2],
        `該數 = ${d} × ${q} + ${r} = ${n}。${n} ÷ ${e} = ${Math.floor(n / e)} 餘 ${n % e}。`,
        { min: 0, max: e - 1, step: 1 },
      )
    },
    () => {
      const [a, b] = pick([[3, 4], [4, 5], [5, 6], [6, 8], [4, 6], [6, 9], [8, 10]])
      const L = lcm(a, b)
      const r = int(1, a - 1)
      const [g, u] = scene(GOODS)
      const ans = range(b, 500).find((n) => n % a === r && n % b === r)
      check(ans === L + r, 'lcm+r')
      return num(
        `一批${g}多於${b}${u}。每${a}${u}分一組餘${r}${u}，每${b}${u}分一組也餘${r}${u}。最少有多少${u}？`,
        ans,
        [L, L - r, a * b + r, ans + L],
        `總數減${r}後是${a}和${b}的公倍數。最小公倍數是${L}，所以最少有 ${L} + ${r} = ${ans}${u}。`,
        { unit: u },
      )
    },
    () => {
      const k = int(6, 15)
      const n = int(80, 300)
      need(n % k !== 0)
      const ans = Math.ceil(n / k)
      const [s, u] = scene([
        [`${n}名參加者乘車，每輛車最多載${k}人。最少需要多少輛車？`, '輛'],
        [`${n}份檔案裝箱，每箱最多放${k}份。最少需要多少個箱？`, '個'],
        [`${n}頁文件每${k}頁裝訂成一冊，不足${k}頁的也自成一冊。共有多少冊？`, '冊'],
      ])
      return num(s, ans, [ans - 1, ans + 1, ans + 2], `${n} ÷ ${k} = ${ans - 1} 餘 ${n % k}，餘下的部分也要佔一${u}，所以共需${ans}${u}。`, { unit: u, step: 1 })
    },
  ],
)

// ---------- exponents ----------

const big = (b, e) => BigInt(b) ** BigInt(e)

/** Each identity: [lhs text, lhs value at base 1.5, true exponent, tempting wrong exponent, reason]. */
function identities(b) {
  const m = int(2, 6)
  const n = int(3, 5)
  const P = (e) => 1.5 ** e
  return [
    [`${pow(b, m)} × ${pow(b, n)}`, P(m) * P(n), m + n, m * n, '同底數冪相乘，指數相加'],
    [`(${pow(b, m)})${sup(n)}`, P(m) ** n, m * n, m + n, '冪的乘方，指數相乘'],
    [`${pow(b, m + n)} ÷ ${pow(b, n)}`, P(m + n) / P(n), m, m + 2 * n, '同底數冪相除，指數相減'],
    [`${pow(b, -m)} ÷ ${pow(b, -(m + n))}`, P(-m) / P(-(m + n)), n, -(2 * m + n), `指數相減得 −${m} − (−${m + n}) = ${n}`],
    [`${pow(b, -m)} × ${pow(b, n + 4)}`, P(-m) * P(n + 4), n + 4 - m, -m * (n + 4), '同底數冪相乘，指數相加'],
    [`${pow(b, m)} ÷ ${pow(b, -n)}`, P(m) / P(-n), m + n, m - n === 0 ? -(m + n) : m - n, `指數相減得 ${m} − (−${n}) = ${m + n}`],
  ].map(([lhs, value, right, wrong, why]) => (truth) => {
    const shown = truth ? right : wrong
    check(Math.abs(value - P(shown)) < 1e-6 * Math.max(1, value) === truth, `identity ${lhs}`)
    return [`${lhs} = ${pow(b, shown)}`, truth, `${why}，結果是${pow(b, right)}`]
  })
}
function identitySet(b, idx) {
  const all = identities(b)
  const truths = shuffle(pick([[true, false, false], [true, true, false], [true, true, false], [true, true, true]]))
  return idx.map((i, j) => all[i](truths[j]))
}

topic(
  'exponent',
  [
    () => whichTrue('下列哪些等式正確？', identitySet(pick([7, 13, 2027, 365, 'a']), sample([0, 1, 3, 4, 5], 3))),
    () => {
      const k = int(10, 30)
      const fam = pick([
        [[2, 5], [3, 3], [5, 2], [7, 2]],
        [[2, 6], [3, 4], [5, 3], [6, 2]],
        [[2, 7], [3, 4], [5, 3], [11, 2]],
        [[2, 8], [3, 5], [6, 3], [15, 2]],
        [[2, 4], [3, 3], [5, 2], [6, 2]],
        [[3, 5], [2, 8], [7, 3], [17, 2]],
      ])
      const items = fam.map(([b, e]) => ({ t: pow(b, e * k), v: b ** e, inner: pow(b, e) }))
      need(new Set(items.map((i) => i.v)).size === 4)
      const sorted = [...items].sort((a, b) => b.v - a.v)
      const wantMax = REP % 2 === 0
      const ans = wantMax ? sorted[0] : sorted[3]
      return txt(
        `比較以下四個數：${shuffle(items).map((i) => i.t).join('，')}。哪一個最${wantMax ? '大' : '小'}？`,
        ans.t,
        items.map((i) => i.t),
        `化成相同指數${k}比較底數：${items.map((i) => `${i.t} = (${i.inner})${sup(k)} = ${pow(i.v, k)}`).join('，')}。所以${ans.t}最${wantMax ? '大' : '小'}。`,
      )
    },
    () => {
      const b = pick([2, 3, 4])
      const n = int(8, 40)
      const terms = Array(b).fill(pow(b, n)).join(' + ')
      check(big(b, n) * BigInt(b) === big(b, n + 1), 'sum of powers')
      return txt(
        `${terms} 等於下列哪一項？`,
        pow(b, n + 1),
        [pow(b, n * b), pow(b * b, n), pow(b * b, n * b), pow(b, n + b)],
        `${b}個${pow(b, n)}相加即 ${b} × ${pow(b, n)} = ${pow(b, n + 1)}。`,
      )
    },
    () => {
      const [b, p, q] = pick([[2, 2, 3], [2, 3, 2], [3, 2, 3], [2, 4, 3], [3, 3, 2], [2, 2, 5]])
      const x = int(2, 9)
      const c = int(1, 6)
      const rhs = p * x + c
      need(rhs % q === 0)
      const y = rhs / q
      check(big(b ** p, x) * big(b, c) === big(b ** q, y), 'solve exp')
      return num(
        `若 ${pow(b ** p, 'x')} × ${c === 1 ? b : pow(b, c)} = ${pow(b ** q, y)}，x 的值是多少？`,
        x,
        [y - c, (rhs + c) / p, rhs / p, (q * y) / p - c, x + 1],
        `統一以${b}為底：${b ** p} = ${pow(b, p)}，${b ** q} = ${pow(b, q)}。左邊指數為 ${p}x + ${c}，右邊為${pow(b, rhs)}，所以 ${p}x + ${c} = ${rhs}，x = ${x}。`,
        { step: 1 },
      )
    },
    () => {
      const base = pick([2, 3, 5])
      const a = base === 2 ? int(3, 6) : int(2, 4)
      const e = int(5, 20)
      const ans = base ** a
      const res = base ** a - 1
      check((big(base, e + a) - big(base, e)) / big(base, e) === BigInt(res), 'factor out')
      return num(
        `(${pow(base, e + a)} − ${pow(base, e)}) ÷ ${pow(base, e)} 等於多少？`,
        res,
        [ans, base * a - 1, base ** a + 1, a, (base - 1) * a],
        `提出公因式：${pow(base, e + a)} − ${pow(base, e)} = ${pow(base, e)} × (${pow(base, a)} − 1)，除以${pow(base, e)}後得 ${ans} − 1 = ${res}。`,
      )
    },
  ],
  [
    () => {
      const b = pick([2, 3, 5, 7, 10])
      const m = int(3, 9)
      const n = int(2, 6)
      const k = int(2, 4)
      const ans = (m + n) * k
      return txt(
        `(${pow(b, m)} × ${pow(b, n)})${sup(k)} 等於多少？`,
        pow(b, ans),
        [pow(b, m * n * k), pow(b, m + n + k), pow(b, m * n + k), pow(b, m + n * k)],
        `括號內同底數冪相乘，指數相加得${pow(b, m + n)}；再取${k}次方，指數相乘得${pow(b, ans)}。`,
      )
    },
    () => {
      const b = pick([2, 3, 5, 7])
      const m = int(2, 7)
      const n = int(2, 7)
      need(Math.abs(m - n) >= 2)
      return txt(
        `${pow(b, -m)} ÷ ${pow(b, -n)} 等於多少？`,
        pow(b, n - m),
        [pow(b, -m - n), pow(b, m - n), pow(b, m * n), pow(b, m + n)],
        `同底數冪相除，指數相減：−${m} − (−${n}) = ${f(n - m)}，結果是${pow(b, n - m)}。`,
      )
    },
    () => {
      const [b, e] = pick([[2, 3], [2, 4], [2, 5], [3, 2], [3, 3], [4, 2], [5, 2], [5, 3], [10, 2], [4, 3]])
      const c = int(2, 9)
      const d = b ** e
      const ans = fr([c, d])
      return txt(
        `${c} × ${pow(b, -e)} 等於多少？`,
        ans,
        [`−${c * d}`, frac(1, c * d), `−${c * b * e}`, frac(d, c), frac(c, b * e)],
        `${pow(b, -e)} = 1/${pow(b, e)} = 1/${d}，所以 ${c} × 1/${d} = ${ans}。負指數表示倒數，結果仍是正數。`,
      )
    },
    () => {
      const [b, p] = pick([[2, 2], [2, 3], [3, 2], [2, 4], [3, 3], [5, 2], [2, 5]])
      const k = int(2, 6)
      const c = int(1, 5)
      const ans = p * k + c
      return num(
        `若 ${pow(b ** p, k)} × ${c === 1 ? b : pow(b, c)} = ${pow(b, 'n')}，n 是多少？`,
        ans,
        [p + k + c, k + c, (p + k) * c, p * (k + c)],
        `${b ** p} = ${pow(b, p)}，所以 ${pow(b ** p, k)} = ${pow(b, p * k)}。再乘 ${c === 1 ? b : pow(b, c)}，指數相加得 n = ${p * k} + ${c} = ${ans}。`,
        { step: 1 },
      )
    },
    () => {
      const e = int(2, 4)
      const m = pick([1.2, 1.5, 2.5, 3, 4, 2, 3.5, 6])
      const n = pick([2, 3, 4, 5])
      const g = int(2, 5)
      let mant = Math.round(m * n * 100) / 100
      let ex = e + g
      const rawM = mant
      if (mant >= 10) {
        mant = Math.round(mant * 10) / 100
        ex += 1
      }
      const sci = (v, x) => `${f(v)} × ${pow(10, x)}`
      return txt(
        `(${sci(m, e)}) × (${sci(n, g)}) 以科學記數法表示是多少？`,
        sci(mant, ex),
        [sci(mant, e * g), sci(mant, ex + (rawM >= 10 ? -1 : 1)), sci(mant, ex + (rawM >= 10 ? 1 : -1)), sci(m + n, ex)],
        `係數相乘 ${f(m)} × ${n} = ${f(rawM)}，指數相加 ${e} + ${g} = ${e + g}${rawM >= 10 ? `，再化為標準形式` : ''}，得 ${sci(mant, ex)}。`,
      )
    },
  ],
)

// ---------- comparing products and fractions ----------

/** The stem lists the candidates in a neutral order so that stems stay unique. */
function extremeItem(items, wantMax, lead, why) {
  need(new Set(items.map((i) => i.v)).size === items.length && new Set(items.map((i) => i.t)).size === items.length)
  const sorted = [...items].sort((a, b) => (wantMax ? b.v - a.v : a.v - b.v))
  return txt(`比較以下四個${lead}：${shuffle(items).map((i) => i.t).join('，')}。哪一個最${wantMax ? '大' : '小'}？`, sorted[0].t, sorted.slice(1).map((i) => i.t), `${why}所以${sorted[0].t}最${wantMax ? '大' : '小'}。`)
}
function orderItem(items, why, desc = true) {
  need(new Set(items.map((i) => i.v)).size === 3)
  const sign = desc ? ' > ' : ' < '
  const sorted = [...items].sort((a, b) => (desc ? b.v - a.v : a.v - b.v)).map((i) => i.n)
  const [p, q, r] = sorted
  const perms = [[q, p, r], [p, r, q], [r, q, p], [q, r, p], [r, p, q]]
  return txt(
    `已知 ${items.map((i) => `${i.n} = ${i.t}`).join('，')}。下列哪一項正確？`,
    sorted.join(sign),
    shuffle(perms).map((o) => o.join(sign)),
    `${why}所以 ${sorted.join(sign)}。`,
  )
}
const dec4 = (x) => String(Number(x.toFixed(6)))

topic(
  'compare',
  [
    () => {
      const S = pick([600, 800, 1000, 1200, 2000])
      const offs = sample([7, 13, 24, 37, 48, 59, 66, 83, 95, 112], 4)
      const items = offs.map((o) => {
        const [a, b] = coin() ? [S / 2 + o, S / 2 - o] : [S / 2 - o, S / 2 + o]
        return { t: `${a} × ${b}`, v: a * b }
      })
      const mx = coin()
      return extremeItem(items, mx, '乘積', `各組兩數之和都是${S}。和一定時，兩數越接近乘積越大（(m + d)(m − d) = m² − d²）。`)
    },
    () => {
      const d = pick([11, 23, 37, 50, 100, 111])
      const ns = sample(range(12, 80), 4).map((v) => v * 10 + int(1, 9))
      const over = REP % 2 === 1
      const items = ns.map((n) => (over ? { t: `${n + d}/${n}`, v: (n + d) / n } : { t: `${n}/${n + d}`, v: n / (n + d) }))
      const mx = coin()
      return extremeItem(
        items,
        mx,
        '分數',
        over
          ? `各分數的分子都比分母大${d}，即 1 + ${d}/分母。分母越大，分數越小。`
          : `各分數的分母都比分子大${d}，即 1 − ${d}/分母。分母越大，分數越接近1，數值越大。`,
      )
    },
    () => {
      const b = int(11, 30)
      const a = REP % 2 ? int(b + 2, b + 12) : int(5, b - 3)
      const c = int(2, 4)
      const mk = (da, db) => {
        const lhs = `${a}/${b}`
        const part = (v, d) => (d === 0 ? `${v}` : `(${v} ${d > 0 ? '+' : '−'} ${Math.abs(d)})`)
        const rhs = `${part(a, da)}/${part(b, db)}`
        const lt = a * (b + db) < (a + da) * b
        const claimLt = coin()
        return [`${lhs} ${claimLt ? '<' : '>'} ${rhs}`, claimLt === lt, `右邊 = ${a + da}/${b + db}，比原分數${lt ? '大' : '小'}`]
      }
      const forms = [[c, c], [-c, -c], pick([[-c, c], [c, -c]])]
      return whichTrue('下列哪些比較是正確的？', forms.map(([da, db]) => mk(da, db)))
    },
    () => {
      const m = pick([20, 30, 40, 50, 60, 80])
      const d = int(1, 4)
      const items = [
        { n: 'x', t: `${m + d} × ${m - d}`, v: m * m - d * d },
        { n: 'y', t: `${m}²`, v: m * m },
        { n: 'z', t: `${m + d + 1} × ${m - d - 1}`, v: m * m - (d + 1) ** 2 },
      ]
      const names = shuffle(['x', 'y', 'z'])
      const named = items.map((it, i) => ({ ...it, n: names[i] })).sort((p, q) => p.n.localeCompare(q.n))
      return orderItem(named, `利用 (m + d)(m − d) = m² − d²：${m + d} × ${m - d} = ${m * m - d * d}，${m}² = ${m * m}，${m + d + 1} × ${m - d - 1} = ${m * m - (d + 1) ** 2}。`)
    },
    () => {
      const [p, q] = pick([[2, 3], [3, 4], [3, 5], [4, 5], [5, 6], [5, 7]])
      const ks = sample([6, 8, 10, 12, 15, 20, 25], 4)
      const shifts = shuffle([-1, -1, 1, 1])
      const items = ks.map((k, i) => ({ t: `${p * k + shifts[i]}/${q * k}`, v: (p * k + shifts[i]) / (q * k), s: shifts[i], k }))
      const mx = coin()
      return extremeItem(
        items,
        mx,
        '分數',
        `以${p}/${q}為基準比較：${items.map((i) => `${i.t} = ${p}/${q} ${i.s > 0 ? '+' : '−'} 1/${q * i.k}`).join('，')}。偏離量的分母越小，偏離越多。`,
      )
    },
  ],
  [
    () => {
      const d = int(3, 9)
      const items = [0, 1, 2, 3].map((k) => ({
        t: `${String(d).repeat(k + 2)} × ${dec4(d / 10 ** k)}`,
        v: Number(String(d).repeat(k + 2)) * d * 10 ** (3 - k),
      }))
      return extremeItem(items, coin(), '乘積', `把第二個因數統一化為${d}：${[0, 1, 2, 3].map((k) => `${String(d).repeat(2)}${k ? `.${String(d).repeat(k)}` : ''} × ${d}`).join('、')}。小數部分越長，數值越大。`)
    },
    () => {
      const r = pick([2, 3, 4, 5, 6, 7, 8, 9])
      const sq = r * r
      const pool = [
        { t: `0.0${r}`, v: r / 100 },
        { t: `√0.${String(sq).padStart(2, '0')}`, v: r / 10 },
        { t: `${r}/1000`, v: r / 1000 },
        { t: `${r + 2}%`, v: (r + 2) / 100 },
        { t: `√0.00${String(sq).padStart(2, '0')}`, v: r / 100 },
        { t: `0.${r}²`, v: sq / 100 },
      ]
      const items = sample(pool, 3).map((it, i) => ({ ...it, n: 'xyz'[i] }))
      return orderItem(items, `全部化為小數：${items.map((i) => `${i.n} = ${dec4(i.v)}`).join('，')}。`, REP % 2 === 0)
    },
    () => {
      const n = int(7, 19)
      const d0 = int(n + 3, n + 20)
      const ds = sample(range(d0, d0 + 9), 4)
      const items = ds.map((d, i) => {
        const k = [1, 2, 3, 4][i]
        return { t: `${n * k}/${d * k}`, v: n / d, d }
      })
      need(new Set(ds).size === 4)
      return extremeItem(items, coin(), '分數', `把分子統一為${n}：${items.map((i) => `${i.t} = ${n}/${i.d}`).slice(1).join('，')}。分子相同時，分母越大分數越小。`)
    },
    () => {
      const fs = sample([[5, 8], [7, 12], [3, 5], [11, 18], [13, 20], [2, 3], [7, 10], [5, 9], [4, 7], [9, 14]], 4)
      const items = fs.map(([a, b]) => ({ t: `${a}/${b}`, v: a / b }))
      const sorted = [...items].sort((a, b) => a.v - b.v)
      const mx = coin()
      const [u, w] = mx ? [sorted[3], sorted[2]] : [sorted[0], sorted[1]]
      need(Math.abs(u.v - w.v) > 0.02)
      return extremeItem(items, mx, '分數', `化為小數比較：${items.map((i) => `${i.t} ${fits(i.v, 3) ? '=' : '≈'} ${Number(i.v.toFixed(3))}`).join('，')}。`)
    },
    () => {
      const [base, pair] = pick([[25, 4], [125, 8], [25, 8], [75, 4]])
      const unit = base * pair
      const k0 = int(4, 9)
      const ks = sample(range(k0, k0 + 4), 4)
      const items = [
        { t: `${base} × ${pair * ks[0]}`, v: unit * ks[0] },
        { t: `${base * 2} × ${(pair * ks[1]) / 2}`, v: unit * ks[1] },
        { t: `${base / 5} × ${pair * 5 * ks[2]}`, v: unit * ks[2] },
        { t: `${base * 4} × ${(pair * ks[3]) / 4}`, v: unit * ks[3] },
      ]
      need(Number.isInteger((pair * ks[3]) / 4) && Number.isInteger((pair * ks[1]) / 2))
      return extremeItem(items, coin(), '乘積', `湊整計算：${items.map((i) => `${i.t} = ${i.v}`).join('，')}。`)
    },
  ],
)

// ---------- interest ----------

const compoundAmt = (p, r, n) => {
  let v = p
  for (let i = 0; i < n; i++) v = (v * (100 + r)) / 100
  return v
}

topic(
  'interest',
  [
    () => {
      const p = by(10000, 80000, 10000)
      const r = pick([5, 10, 20, 4, 8])
      const n = r === 10 || r === 20 ? pick([2, 3]) : 2
      const comp = whole(compoundAmt(p, r, n) - p)
      const simp = (p * r * n) / 100
      return money(
        `${person()}把${p}元存入銀行${n}年，年利率${r}%。按每年複利計算所得的利息，比按單利計算多多少元？`,
        comp - simp,
        [(comp - simp) * 2, (comp - simp) / 2, (comp - simp) * 3],
        `單利利息 = ${p} × ${r}% × ${n} = ${simp}元。複利本利和 = ${p} × ${mult(r)}${sup(n)} = ${p + comp}元，利息${comp}元。相差${comp - simp}元。`,
      )
    },
    () => {
      const a = pick([10, 20, 25, 50, -20, -25, 60])
      const b = pick([10, 20, 25, 50, -10, -20, -25, 30, 40])
      need(a !== b)
      const r = normRatio([(100 + b) * 100, (100 + a) * 100])
      need(Math.max(...r) <= 30)
      const [x, y] = people(2)
      return ratio(
        `${x}和${y}分別在甲、乙兩間銀行存款一年，均以單利計息。${x}的存款比${y}${move(a, '多', '少')}，所得利息比${y}${move(b, '多', '少')}。甲、乙兩間銀行的年利率之比是多少？`,
        r,
        [[r[1], r[0]], normRatio([(100 + a) * (100 + b), 10000]), normRatio([100 + b - a, 100]), normRatio([Math.abs(a), Math.abs(b)])],
        `利率 = 利息 ÷ 本金。以${y}為1，${x}的本金為${mult(a)}、利息為${mult(b)}，所以利率比 = (${mult(b)} ÷ ${mult(a)}) : 1 = ${r.join(':')}。`,
      )
    },
    () => {
      const total = by(20000, 100000, 10000)
      const r1 = pick([2, 3, 4])
      const r2 = r1 + pick([2, 3, 4, 5])
      const x = by(5000, total - 5000, 5000)
      need(x * 2 !== total)
      const gain = (x * r1 + (total - x) * r2) / 100
      solve(0, total / 1000, (k) => k * 1000 * r1 + (total - k * 1000) * r2 === gain * 100, x / 1000)
      return money(
        `${person()}把${total}元分別存入甲、乙兩個戶口，年利率依次為${r1}%和${r2}%，一年後共得利息${gain}元。存入甲戶口的本金是多少？`,
        x,
        [total - x, total / 2, x + 5000],
        `若全部存入乙戶口，利息為${(total * r2) / 100}元，比實際多${(total * r2) / 100 - gain}元。每有1元改存甲戶口，利息少${f((r2 - r1) / 100)}元，所以甲戶口本金 = ${(total * r2) / 100 - gain} ÷ ${r2 - r1}% = ${x}元。`,
        { max: total - 1000, step: 5000 },
      )
    },
    () => {
      const p = by(10000, 50000, 5000)
      const r = pick([5, 10, 20])
      const i1 = (p * r) / 100
      const i2 = whole((i1 * (100 + r)) / 100)
      return money(
        `一筆存款按年複利計息，利率不變。第一年的利息是${i1}元，第二年的利息是${i2}元。本金是多少元？`,
        p,
        [p + i1, (i2 * 100) / r, p - i1, (i1 + i2) * 10],
        `第二年多出的${i2 - i1}元是第一年利息${i1}元所生的利息，年利率 = ${i2 - i1} ÷ ${i1} = ${r}%。本金 = ${i1} ÷ ${r}% = ${p}元。`,
      )
    },
    () => {
      const p = by(8000, 40000, 2000)
      const r = pick([3, 4, 5, 6, 8])
      const t1 = int(2, 4)
      const t2 = t1 + int(2, 4)
      const yearly = (p * r) / 100
      return money(
        `一筆款項以固定年利率按單利存入銀行。${t1}年後本利和為${p + yearly * t1}元，${t2}年後本利和為${p + yearly * t2}元。本金是多少元？`,
        p,
        [p - yearly, p + yearly, p + yearly * (t1 - (t2 - t1)), p - 2 * yearly],
        `每年利息 = (${p + yearly * t2} − ${p + yearly * t1}) ÷ ${t2 - t1} = ${yearly}元。本金 = ${p + yearly * t1} − ${t1} × ${yearly} = ${p}元。`,
        { step: yearly },
      )
    },
  ],
  [
    () => {
      const p = by(5000, 50000, 1000)
      const r = pick([2, 2.5, 3, 4, 4.5, 5, 6])
      const m = pick([6, 18, 30, 9, 8, 15])
      const gain = whole((p * r * m) / 1200)
      return money(
        `${person()}存入${p}元，年利率${f(r)}%，以單利計算。${m}個月後可得利息多少元？`,
        gain,
        [(p * r) / 100, gain * 2, (p * r * 2) / 100, gain / 2],
        `利息 = 本金 × 年利率 × 年數 = ${p} × ${f(r)}% × ${m}/12 = ${gain}元。`,
      )
    },
    () => {
      const p = by(5000, 40000, 5000)
      const r = pick([4, 5, 6, 8, 10])
      const amt = whole(compoundAmt(p, r, 2))
      need(amt % 10 === 0)
      const askI = REP % 2 === 1
      const ans = askI ? amt - p : amt
      const off = askI ? p : 0
      return money(
        `把${p}元存入銀行，年利率${r}%，每年複利計算一次。兩年後的${askI ? '利息總額' : '本利和'}是多少？`,
        ans,
        [p + (p * r * 2) / 100 - off, (p * (100 + r)) / 100 - off, ans + ((amt - p - (p * r * 2) / 100) * 2)],
        `本利和 = ${p} × ${mult(r)} × ${mult(r)} = ${amt}元${askI ? `，利息 = ${amt} − ${p} = ${amt - p}元` : ''}。`,
        { step: Math.max(10, (amt - p - (p * r * 2) / 100) * 2) },
      )
    },
    () => {
      const p = by(4000, 40000, 2000)
      const r = pick([2, 3, 4, 5, 6, 8])
      const n = int(2, 6)
      const amt = p + (p * r * n) / 100
      return percent(
        `本金${p}元以單利存放${n}年，期滿取回本利和${amt}元。年利率是多少？`,
        r,
        [r * n, (r * n) / 2, r + 1],
        `總利息 = ${amt} − ${p} = ${amt - p}元，每年利息 = ${amt - p} ÷ ${n} = ${(amt - p) / n}元。年利率 = ${(amt - p) / n} ÷ ${p} = ${r}%。`,
        { dp: 1, step: 0.5 },
      )
    },
    () => {
      const p = by(6000, 60000, 2000)
      const r = pick([2, 3, 4, 5, 6])
      const n = int(2, 5)
      const amt = p + (p * r * n) / 100
      return money(
        `一筆存款年利率${r}%，以單利計算，${n}年後本利和為${amt}元。本金是多少元？`,
        p,
        [near((amt * (100 - r * n)) / 100, 100), near(amt / (1 + r / 100), 100), p - 2000],
        `本利和 = 本金 × (1 + ${r}% × ${n}) = 本金 × ${mult(r * n)}。本金 = ${amt} ÷ ${mult(r * n)} = ${p}元。`,
        { max: amt - 100 },
      )
    },
    () => {
      const r = pick([2.5, 4, 5, 8, 10, 12.5])
      const [k, label] = pick([[1, '兩倍'], [0.5, '1.5倍'], [2, '三倍']])
      const n = whole((k * 100) / r)
      need(n <= 50)
      return num(
        `以年利率${f(r)}%按單利存款，多少年後本利和會是本金的${label}？`,
        n,
        [((k + 1) * 100) / r, n * 2, n / 2],
        `本利和達本金的${label}，即利息為本金的${k * 100}%。年數 = ${k * 100}% ÷ ${f(r)}% = ${n}年。`,
        { unit: '年' },
      )
    },
  ],
)

// ---------- discount and profit ----------

const ITEMS = ['一部打印機', '一張辦公椅', '一個背囊', '一隻手錶', '一部咖啡機', '一輛單車']

topic(
  'profit',
  [
    () => {
      const up = pick([20, 25, 40, 50, 60, 80, 100])
      const pay = pick([70, 75, 80, 85, 90, 60])
      const g = tidy((up + 100) * (pay / 100) - 100, 1)
      need(g > 0)
      const cost = by(400, 4000, 200)
      const gain = whole((cost * g) / 100)
      return money(
        `店主把${scene(ITEMS)}按成本加價${up}%作為標價，再以標價的${zhe(pay)}售出，獲利${gain}元。成本是多少元？`,
        cost,
        [up > 100 - pay ? near((gain * 100) / (up - (100 - pay)), 10) : null, cost + gain, (cost * (100 + up)) / 100, near((gain * 100) / up, 10)],
        `售價 = 成本 × ${mult(up)} × ${f(pay / 100)} = 成本 × ${f((100 + g) / 100)}，即利潤為成本的${f(g)}%。成本 = ${gain} ÷ ${f(g)}% = ${cost}元。`,
      )
    },
    () => {
      const r = pick([10, 20, 25, 50, 60])
      const unit = { 10: 99, 20: 24, 25: 15, 50: 3, 60: 16 }[r]
      const price = unit * by(2, 20, 1) * (unit > 20 ? 10 : 50)
      need(price >= 300 && price <= 20000)
      const c1 = whole((price * 100) / (100 + r))
      const c2 = whole((price * 100) / (100 - r))
      const loss = c1 + c2 - 2 * price
      const show = (v) => (v === 0 ? '不賺不蝕' : v > 0 ? `賺${v}元` : `蝕${-v}元`)
      return txt(
        `某店以每件${price}元售出兩件貨品，其中一件賺${r}%，另一件蝕${r}%。整體而言結果如何？`,
        show(-loss),
        [show(0), show(loss), show(-near((price * r) / 100, 10)), show(-2 * loss)],
        `兩件成本分別為 ${price} ÷ ${mult(r)} = ${c1}元和 ${price} ÷ ${mult(-r)} = ${c2}元，合共${c1 + c2}元。收入${2 * price}元，所以蝕${loss}元。`,
      )
    },
    () => {
      const pay = pick([80, 75, 90, 60, 50])
      const g = pick([8, 10, 12, 20, 25, 26, 35, 40, 50])
      const up = whole(((100 + g) * 100) / pay - 100)
      need(up <= 150)
      return percent(
        `店主希望${scene(ITEMS)}以標價的${zhe(pay)}出售後仍可獲利${g}%。標價應比成本高百分之幾？`,
        up,
        [g + 100 - pay, ((100 + g) * (200 - pay)) / 100 - 100, 100 - pay, up - g],
        `售價須為成本的${mult(g)}倍，而售價 = 標價 × ${f(pay / 100)}。標價 = 成本 × ${mult(g)} ÷ ${f(pay / 100)} = 成本的${f((100 + up) / 100)}倍，即高${up}%。`,
      )
    },
    () => {
      const cost = by(200, 2000, 100)
      const mark = (cost * pick([125, 150, 160, 200])) / 100
      const d1 = pick([80, 90])
      const d2 = d1 - pick([10, 20, 30])
      const g1 = whole((mark * d1) / 100 - cost)
      const g2 = whole((mark * d2) / 100 - cost)
      need(g1 > 0 && g2 !== 0)
      return money(
        `某貨品若以標價的${zhe(d1)}出售可賺${g1}元；若以${zhe(d2)}出售則${g2 > 0 ? `賺${g2}` : `蝕${-g2}`}元。該貨品的成本是多少元？`,
        cost,
        [mark, (mark * d1) / 100, (mark * d2) / 100, cost + g1 - g2],
        `兩種售價相差標價的${d1 - d2}%，即${g1 - g2}元，標價 = ${g1 - g2} ÷ ${d1 - d2}% = ${mark}元。成本 = ${mark} × ${f(d1 / 100)} − ${g1} = ${cost}元。`,
      )
    },
    () => {
      const cost = by(20, 100, 10)
      const n = pick([100, 200, 50])
      const up = pick([20, 25, 40, 50])
      const sold = pick([50, 60, 75, 80])
      const pay = pick([50, 60, 80])
      const price = (cost * (100 + up)) / 100
      const rev = (n * sold * price) / 100 + (((n * (100 - sold)) / 100) * price * pay) / 100
      const g = tidy(((rev - n * cost) / (n * cost)) * 100, 1)
      need(g !== 0 && isInt(g) && fits(((100 + up) * pay) / 10000, 3))
      const g2 = ((100 + up) * pay) / 100 - 100
      return change(
        `商店以每件${cost}元購入${n}件貨品，按成本加價${up}%定價。售出${sold}%後，餘下的以定價的${zhe(pay)}全部售出。以總成本計算，整批貨品的盈虧如何？`,
        g,
        [(up + g2) / 2, up - (100 - pay), ((100 - sold) * up + sold * g2) / 100, -g],
        `定價為成本的${mult(up)}倍，減價後為成本的${f(((100 + up) * pay) / 10000)}倍。平均售價 = 成本 × (${sold}% × ${mult(up)} + ${100 - sold}% × ${f(((100 + up) * pay) / 10000)}) = 成本 × ${f((100 + g) / 100)}，即${g > 0 ? '賺' : '蝕'}${f(Math.abs(g))}%。`,
        { up: '賺', down: '蝕' },
      )
    },
  ],
  [
    () => {
      const cost = by(200, 3000, 100)
      const up = pick([20, 25, 40, 50, 60])
      const pay = pick([80, 90, 75, 70])
      const price = whole((cost * (100 + up) * pay) / 10000)
      need(price % 10 === 0)
      return money(
        `${scene(ITEMS)}的成本為${cost}元，店主加價${up}%作為標價，其後以標價的${zhe(pay)}售出。售價是多少元？`,
        price,
        [(cost * (100 + up - (100 - pay))) / 100, (cost * (100 + up)) / 100, (cost * pay) / 100],
        `標價 = ${cost} × ${mult(up)} = ${(cost * (100 + up)) / 100}元，售價 = ${(cost * (100 + up)) / 100} × ${f(pay / 100)} = ${price}元。`,
      )
    },
    () => {
      const cost = by(200, 2400, 100)
      const r = pick([10, 20, 25, 50, -10, -20, -25, 60])
      const price = whole((cost * (100 + r)) / 100)
      return money(
        `${scene(ITEMS)}以${price}元售出，${r > 0 ? '獲利' : '虧損'}${Math.abs(r)}%。成本是多少元？`,
        cost,
        [near((price * (100 - r)) / 100, 5), near((price * (100 + r)) / 100, 10), cost + (price - cost) / 2],
        `售價是成本的${100 + r}%，成本 = ${price} ÷ ${mult(r)} = ${cost}元。`,
      )
    },
    () => {
      const up = pick([20, 25, 50, 60, 100, 150])
      const pay = pick([80, 90, 60, 50, 75])
      const g = tidy(((100 + up) * pay) / 100 - 100, 1)
      need(g !== 0 && g !== up - (100 - pay))
      return change(
        `某貨品按成本提高${up}%定價，再以定價的${zhe(pay)}出售。結果如何？`,
        g,
        [up - (100 - pay), -g, g + 5],
        `售價 = 成本 × ${mult(up)} × ${f(pay / 100)} = 成本 × ${f((100 + g) / 100)}，所以${g > 0 ? '賺' : '蝕'}${f(Math.abs(g))}%。`,
        { up: '賺', down: '蝕' },
      )
    },
    () => {
      const pay = pick([60, 75, 80, 85, 90, 70])
      const mark = by(200, 3000, 100)
      const save = whole((mark * (100 - pay)) / 100)
      return money(
        `${person()}以${zhe(pay)}購買${scene(ITEMS)}，比原價節省了${save}元。實際付款多少元？`,
        mark - save,
        [mark, mark + save, mark - 2 * save, (mark - save) / 2],
        `節省的是原價的${100 - pay}%，原價 = ${save} ÷ ${100 - pay}% = ${mark}元。實付 ${mark} − ${save} = ${mark - save}元。`,
      )
    },
    () => {
      const [b, g] = pick([[4, 1], [3, 1], [9, 1], [3, 2], [7, 1], [4, 1]])
      const off = whole((g * 100) / (b + g))
      const item = scene(['樽裝果汁', '筆記簿', '罐頭', '紙巾'])
      return percent(
        `超級市場推廣${item}「買${b}送${g}」。顧客剛好取得${b + g}件時，相當於每件平均減價百分之幾？`,
        off,
        [(g * 100) / b, 100 - off, off / 2, (g * 100) / (b + 2 * g)],
        `付${b}件的價錢取得${b + g}件，實付原價的${b}/${b + g}，即平均減價 ${g}/${b + g} = ${off}%。`,
        { max: 95, step: 5 },
      )
    },
  ],
)

// ---------- mixtures ----------

const SOL = [
  ['糖水', '糖', '克'],
  ['蜂蜜水', '蜂蜜', '克'],
  ['酒精溶液', '酒精', '毫升'],
  ['消毒液', '有效成分', '毫升'],
]

topic(
  'mixture',
  [
    () => {
      const [s, , u] = scene(SOL)
      const lo = pick([5, 10, 12, 15, 20])
      const hi = lo + pick([10, 15, 20, 24, 30])
      const r = smallRatio(1, 5)
      const mid = whole((lo * r[0] + hi * r[1]) / sum(r))
      const k = by(50, 200, 50)
      const total = sum(r) * k
      solve(1, total, (x) => x * lo + (total - x) * hi === total * mid, r[0] * k)
      return num(
        `要把濃度${lo}%和${hi}%的兩種${s}混合成${total}${u}濃度${mid}%的${s}。需要濃度${lo}%的${s}多少${u}？`,
        r[0] * k,
        [r[1] * k, total / 2, (r[0] + 1) * k],
        `兩者用量之比等於與目標濃度差距的反比：(${hi} − ${mid}) : (${mid} − ${lo}) = ${r.join(':')}。所需${lo}%的${s} = ${total} × ${r[0]}/${sum(r)} = ${r[0] * k}${u}。`,
        { unit: u, max: total - 10, step: 50 },
      )
    },
    () => {
      const [s, x] = scene([['糖水', '糖'], ['鹽水', '鹽']])
      const m = by(200, 800, 100)
      const c1 = pick([5, 10, 15, 20])
      const c2 = c1 + pick([5, 10, 15, 20])
      need(x !== '鹽' || c2 <= 25)
      const solute = (m * c1) / 100
      const add = whole((m * (c2 - c1)) / (100 - c2))
      solve(1, 5000, (a) => (solute + a) * 100 === c2 * (m + a), add)
      return num(
        `現有濃度${c1}%的${s}${m}克。要加入多少克${x}，才能使濃度升至${c2}%？`,
        add,
        [(m * (c2 - c1)) / 100, (m * (c2 - c1)) / c2, (m * c2) / 100, add * 2],
        `水的質量${f(m - solute)}克保持不變，加${x}後水佔${100 - c2}%，總質量 = ${f(m - solute)} ÷ ${100 - c2}% = ${m + add}克，須加入的${x} = ${m + add} − ${m} = ${add}克。`,
        { unit: '克' },
      )
    },
    () => {
      const [cap, out] = pick([[100, 20], [100, 10], [50, 10], [80, 20], [60, 30], [200, 40], [40, 10], [100, 50], [120, 60]])
      const times = out * 2 === cap ? 3 : 2
      const keep = (cap - out) / cap
      const left = tidy(cap * keep ** times, 2)
      need(fits(left, 1))
      const liq = scene(['純酒精', '純果汁', '藥水原液'])
      return num(
        `容器盛滿${cap}公升${liq}。倒出${out}公升後用水注滿，攪勻後再重複同樣操作，前後共進行${times}次。最後容器內還有多少公升${liq}？`,
        left,
        [cap - times * out, cap * keep ** (times - 1), cap - left, cap * keep ** (times + 1)],
        `每次操作後原有液體剩下 ${frac(cap - out, cap)}。${times}次後剩 ${cap} × (${frac(cap - out, cap)})${sup(times)} = ${f(left)}公升。`,
        { unit: '公升', dp: isInt(left) ? 0 : 1, max: cap },
      )
    },
    () => {
      const [s, x] = scene([['糖水', '糖'], ['鹽水', '鹽']])
      const c1 = pick([20, 25, 30, 40, 50])
      const c2 = pick([10, 12, 15, 16, 20, 24, 25])
      const c3 = pick([5, 8, 10, 12, 15])
      need(c1 > c2 && c2 > c3 && (x !== '鹽' || c1 <= 25))
      const m = by(100, 600, 50)
      const solute = (m * c1) / 100
      const w = whole((solute * 100) / c2 - m)
      const m3 = whole((solute * 100) / c3)
      need(w === m3 - m - w && w > 0)
      return num(
        `在一瓶${s}中加入${w}克水後，濃度變為${c2}%；再加入${w}克水，濃度變為${c3}%。原來${s}的濃度是多少？`,
        c1,
        [2 * c2 - c3, c2 + c3, c2 * 2, c1 + 10],
        `${x}的質量不變。設${x}為x克：x/${c2}% + ${w} = x/${c3}%，解得 x = ${f(solute)}。原來${s}重 ${f(solute)} ÷ ${c2}% − ${w} = ${m}克。原濃度 = ${f(solute)} ÷ ${m} = ${c1}%。`,
        { unit: '%', max: 95, step: 5 },
      )
    },
    () => {
      const r1 = smallRatio(1, 5)
      const r2 = smallRatio(1, 5)
      need(r1.join() !== r2.join())
      const k1 = int(1, 4)
      const k2 = int(1, 4)
      const a = r1[0] * k1 + r2[0] * k2
      const b = r1[1] * k1 + r2[1] * k2
      const ans = normRatio([a, b])
      need(Math.max(...ans) <= 20 && ans[0] !== ans[1])
      const [p, q] = scene([['酒精', '水'], ['果汁', '牛奶'], ['銅', '鋅']])
      const u = p === '銅' ? '公斤' : '公升'
      const mix = p === '銅' ? '合金' : '混合液'
      return ratio(
        `甲${mix}中${p}與${q}之比為${r1.join(':')}，乙${mix}中為${r2.join(':')}。取甲${sum(r1) * k1}${u}和乙${sum(r2) * k2}${u}混合，所得${mix}中${p}與${q}之比是多少？`,
        ans,
        [normRatio([r1[0] + r2[0], r1[1] + r2[1]]), [ans[1], ans[0]], normRatio([r1[0] * r2[0], r1[1] * r2[1]])],
        `甲含${p}${r1[0] * k1}${u}、${q}${r1[1] * k1}${u}；乙含${p}${r2[0] * k2}${u}、${q}${r2[1] * k2}${u}。混合後 ${p}:${q} = ${a}:${b}${ans[0] !== a ? ` = ${ans.join(':')}` : ''}。`,
      )
    },
  ],
  [
    () => {
      const [s, x, u] = scene(SOL)
      const m1 = by(100, 600, 100)
      const m2 = by(100, 600, 100)
      need(m1 !== m2)
      const c1 = by(5, 20, 5)
      const c2 = by(25, 60, 5)
      const c = whole((m1 * c1 + m2 * c2) / (m1 + m2))
      return percent(
        `把${m1}${u}濃度${c1}%的${s}與${m2}${u}濃度${c2}%的${s}混合，混合後的濃度是多少？`,
        c,
        [(c1 + c2) / 2, (m2 * c1 + m1 * c2) / (m1 + m2), c1 + c2],
        `${x}共 ${m1} × ${c1}% + ${m2} × ${c2}% = ${f((m1 * c1 + m2 * c2) / 100)}${u}，濃度 = ${f((m1 * c1 + m2 * c2) / 100)} ÷ ${m1 + m2} = ${c}%。`,
        { max: 95 },
      )
    },
    () => {
      const [s, x, u] = scene(SOL)
      const m = by(100, 600, 50)
      const c1 = pick([20, 25, 30, 40, 60, 75])
      const c2 = pick([5, 10, 12, 15, 20, 25])
      need(c2 < c1)
      const w = whole((m * c1) / c2 - m)
      return num(
        `要把${m}${u}濃度${c1}%的${s}稀釋至${c2}%，需加入多少${u}水？`,
        w,
        [m + w, (m * (c1 - c2)) / 100, (m * c2) / c1, w / 2],
        `稀釋前後${x}的量不變，為${f((m * c1) / 100)}${u}。稀釋後總量 = ${f((m * c1) / 100)} ÷ ${c2}% = ${m + w}${u}，需加水 ${m + w} − ${m} = ${w}${u}。`,
        { unit: u },
      )
    },
    () => {
      const [s, x] = scene([['糖水', '糖'], ['鹽水', '鹽']])
      const m = by(200, 1000, 100)
      const c1 = pick([5, 8, 10, 12, 15, 20])
      const c2 = pick([10, 16, 20, 25, 30, 40])
      need(c2 > c1 && (x !== '鹽' || c2 <= 25))
      const e = whole(m - (m * c1) / c2)
      return num(
        `現有${m}克濃度${c1}%的${s}。要蒸發掉多少克水才能令濃度升至${c2}%？`,
        e,
        [m - e, (m * (c2 - c1)) / 100, (m * (c2 - c1)) / c1, e / 2],
        `${x}有${f((m * c1) / 100)}克且保持不變。蒸發後${s}重 ${f((m * c1) / 100)} ÷ ${c2}% = ${m - e}克，須蒸發 ${m} − ${m - e} = ${e}克水。`,
        { unit: '克', max: m },
      )
    },
    () => {
      const p1 = by(20, 60, 5)
      const p2 = p1 + by(10, 40, 5)
      const [a, b] = smallRatio(1, 5)
      const avg = whole((p1 * a + p2 * b) / (a + b))
      const g = scene(['咖啡豆', '茶葉', '果仁'])
      return money(
        `把每公斤${p1}元和每公斤${p2}元的兩種${g}按重量${a}:${b}混合。混合後每公斤成本是多少元？`,
        avg,
        [(p1 + p2) / 2, (p1 * b + p2 * a) / (a + b), avg + 3],
        `取${a}公斤和${b}公斤計算：(${p1} × ${a} + ${p2} × ${b}) ÷ ${a + b} = ${avg}元。`,
        { step: 2 },
      )
    },
    () => {
      const [s, x] = scene([['糖水', '糖'], ['鹽水', '鹽']])
      const c = pick([10, 20, 25, 5, 15, 4, 8])
      const total = by(100, 500, 20)
      const sol = whole((total * c) / 100)
      return percent(
        `把${sol}克${x}完全溶解在${total - sol}克水中，所得${s}的濃度是多少？`,
        c,
        [Math.round((sol * 100) / (total - sol)), 100 - c, c / 2],
        `濃度 = ${x}的質量 ÷ 溶液總質量 = ${sol} ÷ (${sol} + ${total - sol}) = ${c}%。`,
        { max: 95 },
      )
    },
  ],
)

// ---------- sets ----------

const SETS = [
  ['懂英語', '懂葡語', '懂法語'],
  ['參加游泳班', '參加瑜伽班', '參加舞蹈班'],
  ['訂閱甲報', '訂閱乙報', '訂閱丙報'],
  ['使用電郵', '使用短訊', '使用手機應用程式'],
]

topic(
  'sets',
  [
    () => {
      const [sa, sb, sc] = scene(SETS)
      const all3 = int(3, 10)
      const [ab, bc, ca] = [int(4, 12), int(4, 12), int(4, 12)]
      const [a, b, c] = [int(10, 25), int(10, 25), int(10, 25)]
      const none = int(8, 20)
      const union = a + b + c + ab + bc + ca + all3
      const [ta, tb, tc] = [a + ab + ca + all3, b + ab + bc + all3, c + bc + ca + all3]
      check(ta + tb + tc - (ab + all3) - (bc + all3) - (ca + all3) + all3 === union, 'venn3')
      const n = union + none
      return num(
        `調查${n}名職員：${sa}的有${ta}人，${sb}的有${tb}人，${sc}的有${tc}人；同時${sa}和${sb}的有${ab + all3}人，同時${sb}和${sc}的有${bc + all3}人，同時${sa}和${sc}的有${ca + all3}人（兩兩重疊的人數均包括三項皆有者）；三項皆有的有${all3}人。三項皆沒有的有多少人？`,
        none,
        [none + all3, none - all3, none + 2 * all3, n - (ta + tb + tc)],
        `至少有一項的人數 = ${ta} + ${tb} + ${tc} − ${ab + all3} − ${bc + all3} − ${ca + all3} + ${all3} = ${union}。三項皆沒有的 = ${n} − ${union} = ${none}人。`,
        { unit: '人', step: 2 },
      )
    },
    () => {
      const [sa, sb] = scene(SETS)
      const n = by(50, 200, 10)
      const a = int(Math.ceil(n * 0.55), Math.floor(n * 0.9))
      const b = int(Math.ceil(n * 0.4), Math.floor(n * 0.85))
      need(a + b > n && a !== b)
      const lo = a + b - n
      const hi = Math.min(a, b)
      const feasibleX = range(0, n).filter((x) => x <= a && x <= b && a + b - x <= n)
      check(feasibleX[0] === lo && feasibleX.at(-1) === hi, 'overlap bounds')
      if (REP % 2 === 0)
        return num(
          `${n}名受訪者中，${a}人${sa}，${b}人${sb}。既${sa}又${sb}的人最少有多少？`,
          lo,
          [hi, Math.abs(a - b), n - a, n - b],
          `兩項人次合共 ${a} + ${b} = ${a + b}，比總人數多${lo}，這部分必定重疊，所以最少${lo}人。`,
          { unit: '人', max: n },
        )
      return num(
        `${n}名受訪者中，${a}人${sa}，${b}人${sb}。兩項皆不符合的人最多有多少？`,
        n - Math.max(a, b),
        [n - hi, lo, Math.abs(a - b), n - Math.max(a, b) + lo],
        `要令兩項皆不符合的人最多，兩組須盡量重疊，即較小的一組完全包含在較大的一組內。此時至少符合一項的有${Math.max(a, b)}人，皆不符合的有 ${n} − ${Math.max(a, b)} = ${n - Math.max(a, b)}人。`,
        { unit: '人', max: n },
      )
    },
    () => {
      const [sa, sb] = scene(SETS)
      const n = pick([100, 200, 300, 400, 500])
      const pa = by(40, 75, 5)
      const pb = by(30, 65, 5)
      const pn = by(5, 20, 5)
      const both = pa + pb - (100 - pn)
      need(both >= 10 && both < Math.min(pa, pb) && pa !== pb)
      const one = pa + pb - 2 * both
      return num(
        `某機構${n}名員工中，${pa}%${sa}，${pb}%${sb}，${pn}%兩項皆否。只符合其中一項的員工有多少人？`,
        (n * one) / 100,
        [(n * both) / 100, (n * (pa + pb - both)) / 100, (n * (pa - both)) / 100, (n * (pb - both)) / 100],
        `至少符合一項的佔${100 - pn}%，兩項皆符合的佔 ${pa}% + ${pb}% − ${100 - pn}% = ${both}%。只符合一項的佔 ${100 - pn}% − ${both}% = ${one}%，即${(n * one) / 100}人。`,
          { unit: '人' },
      )
    },
    () => {
      const [sa, sb, sc] = scene([
        ['英語班', '葡語班', '普通話班'],
        ['游泳班', '瑜伽班', '舞蹈班'],
        ['合唱團', '劇社', '棋社'],
      ])
      const n = by(60, 150, 10)
      const two = int(10, 25)
      const three = int(3, 12)
      const ta = int(30, 50)
      const tb = int(25, 45)
      const tc = n + two + 2 * three - ta - tb
      need(tc >= 15 && tc <= 60 && Math.max(ta, tb, tc) <= n)
      solve(0, n, (t) => n + two + 2 * t === ta + tb + tc, three)
      return num(
        `${n}名學員每人都至少參加一項活動。參加${sa}的有${ta}人，參加${sb}的有${tb}人，參加${sc}的有${tc}人。已知恰好參加兩項的有${two}人，三項都參加的有多少人？`,
        three,
        [2 * three, ta + tb + tc - n, (ta + tb + tc - n - two) / 3, three + two],
        `總人次${ta + tb + tc}比人數多${ta + tb + tc - n}。恰好參加兩項者每人多計1次，三項都參加者每人多計2次，所以 (${ta + tb + tc - n} − ${two}) ÷ 2 = ${three}人。`,
          { unit: '人' },
      )
    },
    () => {
      const ps = sample([70, 75, 80, 85, 90, 95, 88, 92], 3)
      const ans = 100 - sum(ps.map((p) => 100 - p))
      need(ans > 10)
      return percent(
        `某批產品須通過三項檢驗，通過率分別為${ps.map((p) => `${p}%`).join('、')}。三項全部通過的產品最少佔百分之幾？`,
        ans,
        [Math.min(...ps), Math.round((ps[0] * ps[1] * ps[2]) / 10000), 100 - ans, ps[0] + ps[1] - 100],
        `三項的不合格率分別為${ps.map((p) => `${100 - p}%`).join('、')}。最壞情況下不合格的產品互不重疊，合共${100 - ans}%，所以全部通過的最少佔${ans}%。`,
        { max: 99 },
      )
    },
  ],
  [
    () => {
      const [sa, sb] = scene(SETS)
      const n = by(40, 120, 10)
      const both = int(5, 20)
      const a = both + int(8, 30)
      const b = both + int(5, 25)
      const none = n - (a + b - both)
      need(none >= 5 && a !== b)
      return num(
        `${n}名職員中，${a}人${sa}，${b}人${sb}，其中${both}人兩者皆是。兩者皆否的有多少人？`,
        none,
        [n - a - b, none + both, a + b - both, none - both],
        `至少符合一項的有 ${a} + ${b} − ${both} = ${a + b - both}人，兩者皆否的有 ${n} − ${a + b - both} = ${none}人。`,
          { unit: '人' },
      )
    },
    () => {
      const [sa, sb] = scene(SETS)
      const n = by(50, 150, 10)
      const both = int(6, 25)
      const a = both + int(10, 40)
      const b = both + int(10, 30)
      const none = n - (a + b - both)
      need(none >= 3 && none < n / 3 && a !== b)
      return num(
        `訪問了${n}人，${a}人${sa}，${b}人${sb}，${none}人兩者皆否。兩者皆是的有多少人？`,
        both,
        [a + b - n, both + none, both * 2, none],
        `至少符合一項的有 ${n} − ${none} = ${n - none}人。兩者皆是的 = ${a} + ${b} − ${n - none} = ${both}人。`,
          { unit: '人' },
      )
    },
    () => {
      const n = by(80, 200, 20)
      const m = int(n / 2 - 10, n / 2 + 20)
      const w = n - m
      const wl = int(5, w - 10)
      const ml = int(10, m - 10)
      const [what, neg] = scene([['持有駕駛執照', '沒有駕駛執照'], ['佩戴眼鏡', '不戴眼鏡'], ['居於離島', '並非居於離島']])
      return num(
        `某團體有${n}人，其中男性${m}人。全團有${wl + ml}人${what}，而女性中有${w - wl}人${neg}。男性中有多少人${what}？`,
        ml,
        [wl, m - ml, wl + ml - (w - wl), m - (w - wl)],
        `女性有 ${n} − ${m} = ${w}人，其中${what}的有 ${w} − ${w - wl} = ${wl}人。所以男性中${what}的有 ${wl + ml} − ${wl} = ${ml}人。`,
          { unit: '人' },
      )
    },
    () => {
      const [sa, sb] = scene(SETS)
      const both = int(5, 20)
      const a = both + int(10, 30)
      const b = both + int(8, 25)
      need(a !== b)
      return num(
        `某班學員中，${a}人${sa}，${b}人${sb}，兩項皆符合的有${both}人。恰好只符合其中一項的有多少人？`,
        a + b - 2 * both,
        [a + b - both, a + b, a - both, a + b - 3 * both],
        `只符合「${sa}」的有 ${a} − ${both} = ${a - both}人，只符合「${sb}」的有 ${b} − ${both} = ${b - both}人，合共${a + b - 2 * both}人。`,
        { unit: '人' },
      )
    },
    () => {
      const [p, q] = pick([[2, 3], [3, 5], [4, 6], [3, 7], [6, 8], [4, 5]])
      const n = pick([60, 100, 120, 150, 200])
      const L = lcm(p, q)
      const ans = range(1, n).filter((i) => i % p !== 0 && i % q !== 0).length
      const [cp, cq, cl] = [p, q, L].map((d) => Math.floor(n / d))
      return num(
        `編號1至${n}的檔案中，編號是${p}的倍數或${q}的倍數的都要抽查。不用抽查的檔案有多少份？`,
        ans,
        [n - cp - cq, cp + cq - cl, n - cp - cq - cl, ans + cl],
        `${p}的倍數有${cp}個，${q}的倍數有${cq}個，其中${L}的倍數${cl}個被重複計算。要抽查 ${cp} + ${cq} − ${cl} = ${cp + cq - cl}份，不用抽查 ${n} − ${cp + cq - cl} = ${ans}份。`,
        { unit: '份' },
      )
    },
  ],
)

// ---------- geometry scaling ----------


topic(
  'geometry',
  [
    () => {
      const r = pick([100, 50, 20, -50, -20, 200, 10])
      const h = pick([-50, -20, -75, 50, 100, 25, -60])
      const v = tidy(((100 + r) ** 2 * (100 + h)) / 10000 - 100, 1)
      need(v !== 0 && isInt(v) && v !== 2 * r + h && v < 400)
      const shape = scene(['圓柱體', '圓錐體'])
      return change(
        `一個${shape}的底半徑${move(r)}，高${move(h)}。它的體積有何變化？`,
        v,
        [2 * r + h, chainPct([r, h]), r + h, chainPct([r, r])],
        `體積與半徑的平方及高成正比：${mult(r)}² × ${mult(h)} = ${f((100 + v) / 100)}，所以體積${move(v)}。`,
      )
    },
    () => {
      const [a, b] = pick([[1, 2], [2, 3], [3, 4], [1, 3], [3, 5], [2, 5], [4, 5]])
      const k = int(2, 9)
      const mode = REP % 2
      if (mode === 0)
        return num(
          `兩個形狀相似的實心擺設用同一材料製成，高度之比為${a}:${b}。較小的一個重${a ** 3 * k}克，較大的一個重多少克？`,
          b ** 3 * k,
          [(a ** 3 * k * b) / a, a * b * b * k, (a ** 3 * k * b * b) / (a * a), b ** 3 * k * 2],
          `相似立體的體積（及重量）之比是長度比的立方，即 ${a ** 3}:${b ** 3}。較大者重 ${a ** 3 * k} × ${b ** 3}/${a ** 3} = ${b ** 3 * k}克。`,
          { unit: '克' },
        )
      return num(
        `兩個相似三角形的面積之比為${a * a}:${b * b}。較小三角形的周界為${a * k * 3}厘米，較大三角形的周界是多少厘米？`,
        b * k * 3,
        [(a * k * 3 * b * b) / (a * a), a * k * 3 + (b * b - a * a), (b * k * 3 * b) / a, b * b * k],
        `面積比是長度比的平方，所以長度比 = ${a}:${b}。較大者周界 = ${a * k * 3} × ${b}/${a} = ${b * k * 3}厘米。`,
        { unit: '厘米' },
      )
    },
    () => {
      const scale = pick([10000, 20000, 50000, 5000, 25000])
      const cm2 = int(2, 12)
      const side = scale / 100
      const ha = tidy((cm2 * side * side) / 10000, 2)
      need(fits(ha, 0) && ha >= 1)
      return num(
        `在比例尺為1:${scale}的地圖上，某公園的面積是${cm2}平方厘米。公園的實際面積是多少公頃？（1公頃 = 10000平方米）`,
        ha,
        [ha * 10, ha / 10, ha * 2, ha / 2, ha * 4],
        `圖上1厘米代表實際${side}米，1平方厘米代表 ${side} × ${side} = ${side * side}平方米。實際面積 = ${cm2} × ${side * side} ÷ 10000 = ${f(ha)}公頃。`,
        { unit: '公頃', dp: 1, span: ha * 12, step: Math.max(1, Math.round(ha / 4)) },
      )
    },
    () => {
      const n = int(4, 8)
      const kind = REP % 3
      const counts = [0, 0, 0, 0]
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++)
          for (let k = 0; k < n; k++) counts[[i, j, k].filter((t) => t === 0 || t === n - 1).length]++
      if (kind === 0) {
        check(counts[2] === 12 * (n - 2), 'edges')
        return num(
          `把一個表面全部塗上油漆的大正方體切成${n ** 3}個大小相同的小正方體。恰有兩面塗色的小正方體有多少個？`,
          12 * (n - 2),
          [12 * (n - 1), 6 * (n - 2) ** 2, 8 * (n - 2), 12 * n],
          `每條棱上有${n}個小正方體。兩面塗色的位於12條棱的中間部分，每條棱${n - 2}個，共 12 × ${n - 2} = ${12 * (n - 2)}個。`,
          { unit: '個' },
        )
      }
      check(counts[1] === 6 * (n - 2) ** 2, 'faces')
      return num(
        `把一個表面全部塗上油漆的大正方體切成若干個大小相同的小正方體，其中六面都沒有塗色的有${(n - 2) ** 3}個。恰有一面塗色的有多少個？`,
        6 * (n - 2) ** 2,
        [6 * (n - 1) ** 2, 12 * (n - 2), 6 * n * n, 4 * (n - 2) ** 2],
        `沒有塗色的是內部 ${(n - 2)}³ = ${(n - 2) ** 3}個，所以每條棱有${n}個。每面中央有 ${n - 2} × ${n - 2} = ${(n - 2) ** 2}個一面塗色，六面共${6 * (n - 2) ** 2}個。`,
        { unit: '個' },
      )
    },
    () => {
      const L = by(20, 60, 5)
      const W = by(10, L - 5, 5)
      const w = int(1, 3)
      if (REP % 2 === 0) {
        const ans = (L + 2 * w) * (W + 2 * w) - L * W
        return num(
          `一塊長${L}米、闊${W}米的長方形草地，四周外圍鋪設一條闊${w}米的小路。小路的面積是多少平方米？`,
          ans,
          [2 * (L + W) * w, (L + w) * (W + w) - L * W, 2 * (L + W) * w + 2 * w * w, L * W - (L - 2 * w) * (W - 2 * w)],
          `外圍長方形為 ${L + 2 * w} × ${W + 2 * w} = ${(L + 2 * w) * (W + 2 * w)}平方米，減去草地${L * W}平方米，得${ans}平方米。`,
          { unit: '平方米' },
        )
      }
      const ans = (L - w) * (W - w)
      return num(
        `一塊長${L}米、闊${W}米的長方形空地內，開兩條闊${w}米的直路，一條平行於長邊，一條平行於闊邊，相交成十字形，其餘部分鋪草。草地總面積是多少平方米？`,
        ans,
        [L * W - (L + W) * w, L * W - L * w, (L - 2 * w) * (W - 2 * w), L * W - (L + W) * w - w * w],
        `把兩條路平移到邊上，草地可拼成 ${L - w} × ${W - w} 的長方形，面積 = ${ans}平方米。`,
        { unit: '平方米', step: w * 2 },
      )
    },
    () => {
      const [p, a] = pick([[10, 21], [20, 44], [30, 69], [50, 125], [-10, -19], [-20, -36], [-50, -75], [100, 300]])
      const shape = scene(['正方形地磚的邊長', '圓形水池的半徑', '正方形廣告牌的邊長'])
      return change(
        `把${shape}改變後，其面積${move(a)}。${shape.slice(-2)}有何變化？`,
        p,
        [a / 2, a, -p, p * 2, p / 2],
        `面積變為原來的${mult(a)}倍。面積比是長度比的平方，${mult(p)} × ${mult(p)} = ${mult(a)}，所以${shape.slice(-2)}${move(p)}。`,
        { step: 10 },
      )
    },
  ],
  [
    () => {
      const p = pick([10, 20, 30, 40, 50, -10, -20, -30, -50])
      const a = chainPct([p, p])
      const [s, w] = scene([
        ['正方形的邊長', '面積'],
        ['圓的半徑', '面積'],
        ['長方形的長和闊都', '面積'],
      ])
      return change(`若${s}${move(p)}，其${w}有何變化？`, a, [p, 2 * p, 3 * p, -a], `面積與長度的平方成正比：${mult(p)} × ${mult(p)} = ${f(chain([p, p]))}，所以面積${move(a)}。`)
    },
    () => {
      const p = pick([10, 20, 25, 30, 40, 50])
      const q = -pick([10, 20, 25, 40, 50])
      const a = tidy(chainPct([p, q]), 1)
      need(a !== 0)
      return change(
        `一個長方形的長增加${p}%，闊減少${-q}%。面積有何變化？`,
        a,
        [p + q, -a, 0],
        `新面積 = 原面積 × ${mult(p)} × ${mult(q)} = 原面積 × ${f(chain([p, q]))}，即${move(a)}。`,
      )
    },
    () => {
      const k = pick([2, 3, 4, 5])
      const vol = REP % 2 === 1
      const ans = vol ? k ** 3 : k ** 2
      const s = vol ? scene(['正方體的邊長', '球的半徑']) : scene(['正方形的邊長', '圓的直徑', '正方體的邊長'])
      const w = vol ? '體積' : s.startsWith('正方體') ? '表面積' : '面積'
      return num(
        `${s}變為原來的${k}倍，${w}變為原來的多少倍？`,
        ans,
        [k, vol ? k * k : k ** 3, vol ? 3 * k : 2 * k, ans * 2],
        `長度變為${k}倍時，${w}變為 ${k}${sup(vol ? 3 : 2)} = ${ans}倍。`,
        { unit: '倍' },
      )
    },
    () => {
      const [r, h] = pick([[2, 0.5], [2, 1.5], [3, 0.5], [3, 2], [4, 0.5], [2, 3], [0.5, 2], [0.5, 3], [4, 0.25], [1.5, 2]])
      const v = r * r * h
      const shape = scene(['圓柱體', '圓錐體'])
      return num(
        `${shape}的底半徑變為原來的${f(r)}倍，高變為原來的${f(h)}倍。體積變為原來的多少倍？`,
        v,
        [r * h, r * r, r ** 3 * h, 2 * r * h, v * 2],
        `體積與半徑的平方及高成正比，變為原來的 ${f(r)}² × ${f(h)} = ${f(v)}倍。`,
        { unit: '倍', dp: isInt(v) ? 0 : 2, step: isInt(v) ? (v > 8 ? 3 : 1) : 0.25, span: v * 3 },
      )
    },
    () => {
      const k = int(2, 5)
      const ring = REP % 2 === 1
      const ans = ring ? [k * k - 1, k * k] : [1, k * k]
      return prob(
        `兩個同心圓，大圓半徑是小圓半徑的${k}倍。一點隨機落在大圓內，該點落在${ring ? '兩圓之間的圓環內' : '小圓內'}的概率是多少？`,
        ans,
        [ring ? [k - 1, k] : [1, k], ring ? [1, k * k] : [k * k - 1, k * k], [1, 2 * k], ring ? [k * k - k, k * k] : [1, k ** 3]],
        `面積比 = 半徑比的平方 = 1:${k * k}。${ring ? `圓環佔 ${k * k} − 1 = ${k * k - 1} 份，` : ''}概率為${fr(ans)}。`,
      )
    },
    () => {
      const scale = pick([10000, 20000, 25000, 50000, 5000])
      const cm = int(3, 18)
      const km = tidy((cm * scale) / 100000, 1)
      return num(
        `在比例尺1:${scale}的地圖上，兩地相距${cm}厘米。實際距離是多少公里？`,
        km,
        [km * 10, km / 10, km * 2, km / 2],
        `實際距離 = ${cm} × ${scale} = ${cm * scale}厘米 = ${f(km)}公里（1公里 = 100000厘米）。`,
        { unit: '公里', dp: 2, span: km * 12, step: km >= 2 ? 0.5 : 0.2 },
      )
    },
  ],
)

// ---------- simultaneous equations ----------


topic(
  'equations',
  [
    () => {
      const x = by(20, 120, 5)
      const d = by(10, 60, 5)
      const y = x + d
      const [a1, b1, a2, b2] = [int(5, 12), int(1, 5), int(1, 4), int(6, 12)]
      need(a1 * x + b1 * y === a2 * x + b2 * y)
      const total = a1 * x + b1 * y
      solve(1, 500, (t) => a1 * t + b1 * (t + d) === a2 * t + b2 * (t + d), x)
      const [p, q, u] = scene([['甲款文件夾', '乙款文件夾', '個'], ['普通門票', '貴賓門票', '張'], ['甲型電池', '乙型電池', '組']])
      return money(
        `購買${a1}${u}${p}和${b1}${u}${q}的總價，與購買${a2}${u}${p}和${b2}${u}${q}的總價相同。已知每${u}${q}比${p}貴${d}元。這個總價是多少元？`,
        total,
        [(a1 + b1) * x, (a1 + b1) * y, a1 * y + b1 * x, total + (a1 + b1) * d],
        `設${p}單價為x元：${a1}x + ${b1 === 1 ? '' : b1}(x + ${d}) = ${coef(a2)} + ${b2}(x + ${d})，即 ${a1 - a2}x = ${b2 - b1}(x + ${d})，x = ${x}。總價 = ${a1} × ${x} + ${b1} × ${y} = ${total}元。`,
      )
    },
    () => {
      const k = pick([2, 3])
      const [a1, b1, a2, b2] = [int(3, 8), int(2, 9), int(1, 6), int(2, 9)]
      const d1 = int(4, 12)
      const d2 = int(5, 20)
      need(a1 > a2 && d2 > d1)
      const total = (k * a1 + b1) * d1
      need(total === (k * a2 + b2) * d2)
      const ans = whole(total / k)
      const [large, small, what] = scene([['大型貨車', '小型貨車', '一批燃油'], ['大型發電機', '小型發電機', '一批柴油'], ['大型抽濕機', '小型抽濕機', '一組後備電力']])
      return num(
        `${what}可供${a1}部${large}和${b1}部${small}共用${d1}天，或供${a2}部${large}和${b2}部${small}共用${d2}天。若只供1部${large}使用，可用多少天？`,
        ans,
        [total, (a1 + b1) * d1, a1 * d1, total / (k + 1)],
        `設大、小型設備每日耗用量分別為x和y：${d1}(${a1}x + ${b1}y) = ${d2}(${coef(a2)} + ${b2}y)，得 x = ${k}y。總量 = ${d1} × ${k * a1 + b1}y = ${total}y，1部${large}可用 ${total}y ÷ ${k}y = ${ans}天。`,
        { unit: '天' },
      )
    },
    () => {
      const n = pick([20, 25, 30, 40, 50])
      const g = pick([4, 5, 3])
      const l = pick([1, 2])
      const right = int(Math.ceil(n * 0.6), n - 2)
      const score = right * g - (n - right) * l
      solve(0, n, (t) => t * g - (n - t) * l === score, right)
      return num(
        `問答比賽共${n}題，每題必須作答。答對一題得${g}分，答錯一題扣${l}分。${person()}共得${score}分，答錯了多少題？`,
        n - right,
        [(n * g - score) / g, (n * g - score) / (g - l), right, n - right + 1],
        `全對可得${n * g}分。每錯一題比答對少 ${g} + ${l} = ${g + l}分，所以答錯 (${n * g} − ${score}) ÷ ${g + l} = ${n - right}題。`,
        { unit: '題', step: 1 },
      )
    },
    () => {
      const k = by(12, 40, 2)
      const m = pick([2, 3, 4])
      need(k % m === 0)
      const d = int(2, 9)
      const total = 2 * k + k / m + k * m
      const vals = [k - d, k + d, k / m, k * m]
      const i = int(0, 3)
      const names = ['甲', '乙', '丙', '丁']
      return num(
        `甲、乙、丙、丁四個部門共有${total}名職員。若甲增加${d}人、乙減少${d}人、丙變為原來的${m}倍、丁變為原來的1/${m}，四個部門的人數便相同。${names[i]}部門原有多少人？`,
        vals[i],
        [...vals, k],
        `設調整後各有k人：(k − ${d}) + (k + ${d}) + k/${m} + ${m}k = ${total}，解得 k = ${k}。${names[i]}原有${vals[i]}人。`,
        { unit: '人' },
      )
    },
    () => {
      const x = int(12, 40)
      const y = int(12, 40)
      const [a, b] = [int(3, 7), int(1, 4)]
      need(a > b)
      const s1 = a * x + b * y
      const s2 = b * x + a * y
      need(s1 !== s2)
      const k = int(2, 5)
      const [p, q] = scene([['早餐', '午餐'], ['甲套餐', '乙套餐'], ['講義', '工作紙']])
      return money(
        `買${a}份${p}和${b}份${q}共付${s1}元；買${b}份${p}和${a}份${q}共付${s2}元。買${k}份${p}和${k}份${q}共需多少元？`,
        k * (x + y),
        [(x + y) * (k + 1), (x + y) * (k - 1), 2 * k * x, 2 * k * y],
        `兩式相加：${a + b}份${p}加${a + b}份${q}共${s1 + s2}元，所以各一份共${x + y}元，各${k}份共${k * (x + y)}元。`,
      )
    },
    () => {
      const n = int(8, 25)
      const a = int(3, 8)
      const b = a + int(2, 4)
      const extra = int(3, 20)
      const short = (b - a) * n - extra
      need(short > 2 && short < b * 4)
      solve(1, 200, (t) => a * t + extra === b * t - short, n)
      const [g, u] = scene([['紀念品', '份'], ['筆記簿', '本'], ['防疫包', '個']])
      return num(
        `把一批${g}分給參加者。每人分${a}${u}則多出${extra}${u}；每人分${b}${u}則不足${short}${u}。這批${g}共有多少${u}？`,
        a * n + extra,
        [a * n, b * n, a * n - extra, b * n + short],
        `兩種分法相差 ${extra} + ${short} = ${extra + short}${u}，每人相差${b - a}${u}，人數 = ${extra + short} ÷ ${b - a} = ${n}。總數 = ${a} × ${n} + ${extra} = ${a * n + extra}。`,
        { unit: u },
      )
    },
  ],
  [
    () => {
      const n = int(20, 60)
      const [p, q, s, t, u, w] = scene([
        ['雙人房', '三人房', 2, 3, '間', '人'],
        ['四人枱', '六人枱', 4, 6, '張', '人'],
        ['五座車', '七座車', 5, 7, '輛', '人'],
      ])
      const large = int(5, n - 5)
      const total = (n - large) * s + large * t
      solve(0, n, (k) => k * t + (n - k) * s === total, large)
      return num(
        `某次活動安排了${p}和${q}共${n}${u}，全部滿額時剛好容納${total}${w}。${q}有多少${u}？`,
        large,
        [n - large, total - n * s, n / 2, large + 2],
        `若全是${p}，可容納${n * s}${w}，尚差${total - n * s}${w}。每換一${u}${q}多容納${t - s}${w}，所以${q}有${t - s === 1 ? '' : ` ${total - n * s} ÷ ${t - s} = `}${large}${u}。`,
        { unit: u, max: n - 1 },
      )
    },
    () => {
      const total = by(60, 200, 2)
      const d = by(6, 40, 2)
      const large = (total + d) / 2
      const [s, a, b, u] = scene([
        ['兩個分處合共有職員', '甲分處', '乙分處', '人'],
        ['甲、乙兩組合共處理檔案', '甲組', '乙組', '份'],
        ['上下兩層書架共有藏書', '上層', '下層', '本'],
      ])
      return num(
        `${s}${total}${u}，${a}比${b}多${d}${u}。${a}有多少${u}？`,
        large,
        [large - d, total / 2 + d, total - d, total / 2],
        `設較少者為x：x + (x + ${d}) = ${total}，x = ${large - d}。較多者 = ${large - d} + ${d} = ${large}。`,
        { unit: u },
      )
    },
    () => {
      const x = int(8, 40)
      const y = int(5, 30)
      need(x !== y)
      const [a, b, c, d] = [int(2, 6), int(1, 5), int(2, 6), int(1, 5)]
      need(b === d && a !== c)
      const [p, q, u, v] = scene([['筆記簿', '文件夾', '本', '個'], ['咖啡', '蛋糕', '杯', '件']])
      return money(
        `${a}${u}${p}和${b}${v}${q}共${a * x + b * y}元，${c}${u}${p}和${d}${v}${q}共${c * x + d * y}元。每${v}${q}多少元？`,
        y,
        [x, b * y, (a * x + b * y) / (a + b), x + y],
        `兩式相減，${Math.abs(a - c)}${u}${p}值${Math.abs(a - c) * x}元，每${u}${x}元。${q}單價 = (${a * x + b * y} − ${a} × ${x}) ÷ ${b} = ${y}元。`,
      )
    },
    () => {
      const k = int(3, 6)
      const small = int(12, 60)
      const total = small * (k + 1)
      const [a, b, u] = scene([['甲類存貨', '乙類存貨', '箱'], ['正職員工', '合約員工', '人'], ['電子申請', '紙本申請', '宗']])
      return num(
        `${a}與${b}合共${total}${u}，前者是後者的${k}倍。前者有多少${u}？`,
        k * small,
        [small, total / k, total - total / k, (k - 1) * small],
        `合共 ${k} + 1 = ${k + 1} 份，每份 ${total} ÷ ${k + 1} = ${small}。前者 = ${k} × ${small} = ${k * small}。`,
        { unit: u, max: total },
      )
    },
    () => {
      const p1 = by(40, 120, 10)
      const p2 = p1 / 2 + pick([0, 10, -10])
      const n1 = int(3, 9)
      const n2 = int(2, 8)
      need(n1 !== n2)
      const total = n1 * p1 + n2 * p2
      solve(0, n1 + n2, (t) => t * p1 + (n1 + n2 - t) * p2 === total, n1)
      return num(
        `成人票每張${p1}元，優惠票每張${p2}元。某團體購買了${n1 + n2}張門票，共付${total}元。成人票有多少張？`,
        n1,
        [n2, n1 + 1, n1 - 1, (n1 + n2) / 2],
        `若全買優惠票需${(n1 + n2) * p2}元，實際多付${total - (n1 + n2) * p2}元。每張成人票貴${p1 - p2}元，所以成人票有 ${total - (n1 + n2) * p2} ÷ ${p1 - p2} = ${n1}張。`,
        { unit: '張', step: 1, max: n1 + n2 - 1 },
      )
    },
  ],
)

// ---------- inequalities ----------


const between = (lo, hi, l = '<', r = '<') => `${f(lo)} ${l} x ${r} ${f(hi)}`
const lin = (a, b) => `${coef(a)}${b === 0 ? '' : b < 0 ? ` − ${-b}` : ` + ${b}`}`

/** Picks the single statement that always holds (or fails) over sampled points. */
function alwaysItem(lead, points, stmts, why, wantFalse = false) {
  const [vx, vy] = [['x', 'y'], ['m', 'n'], ['p', 'q']][REP % 3]
  const ren = (t) => t.replace(/x/g, vx).replace(/y/g, vy)
  const holds = (s) => points.every(([x, y]) => s[1](x, y))
  const good = stmts.filter((s) => holds(s) !== wantFalse)
  const bad = stmts.filter((s) => holds(s) === wantFalse)
  need(good.length >= 1 && bad.length >= 3)
  const g = pick(good)
  return txt(ren(lead), ren(g[0]), shuffle(bad).map((s) => ren(s[0])), ren(why(g)))
}
const grid = (xs, ys = [0]) => xs.flatMap((x) => ys.map((y) => [x, y]))

topic(
  'inequality',
  [
    () => {
      const a = int(2, 5)
      const lo = int(-6, 2)
      const hi = lo + int(3, 9)
      const b = pick([-5, -3, -2, 2, 4, 5, 7, 8, 10, 12])
      const L = b - a * hi
      const U = b - a * lo
      const expr = `${f(b)} − ${a}x`
      const inside = (x) => L < b - a * x && b - a * x <= U
      check(inside(lo) && !inside(hi) && inside((lo + hi) / 2), 'compound inequality')
      return txt(
        `若 ${f(L)} < ${expr} ≤ ${f(U)}，x 的取值範圍是甚麼？`,
        between(lo, hi, '≤', '<'),
        [between(lo, hi, '<', '≤'), between(-hi, -lo, '<', '≤'), between(-hi, -lo, '≤', '<'), between(lo, hi, '≤', '≤')],
        `各部分同時${b < 0 ? `加${-b}` : `減${b}`}，得 ${f(L - b)} < −${a}x ≤ ${f(U - b)}；再同除以−${a}並反轉不等號，得 ${between(lo, hi, '≤', '<')}。`,
      )
    },
    () => {
      const kind = REP === 0 ? pick([0, 1]) : 2
      if (kind === 0) {
        const pts = grid([0.1, 0.3, 0.5, 0.8, 0.95])
        return alwaysItem(
          '已知 0 < x < 1，下列哪一項必定正確？',
          pts,
          [
            ['x² < x', (x) => x * x < x],
            ['1/x > x', (x) => 1 / x > x],
            ['√x > x', (x) => Math.sqrt(x) > x],
            ['x³ < x²', (x) => x ** 3 < x * x],
            ['x² > x', (x) => x * x > x],
            ['1/x < 1', (x) => 1 / x < 1],
            ['√x < x', (x) => Math.sqrt(x) < x],
            ['x³ > x', (x) => x ** 3 > x],
            ['2x > 1', (x) => 2 * x > 1],
          ],
          (g) => `取 x = 0.25 驗算：x² = 0.0625，√x = 0.5，1/x = 4。0 < x < 1 時有 x³ < x² < x < √x < 1 < 1/x，所以 ${g[0]} 必定成立。`,
        )
      }
      if (kind === 1) {
        const pts = grid([-5, -2, -1, -0.5, -0.2], [-5, -2, -1, -0.5, -0.2]).filter(([x, y]) => x < y)
        return alwaysItem(
          '已知 x < y < 0，下列哪一項必定正確？',
          pts,
          [
            ['x² > y²', (x, y) => x * x > y * y],
            ['xy > 0', (x, y) => x * y > 0],
            ['−x > −y', (x, y) => -x > -y],
            ['1/x > 1/y', (x, y) => 1 / x > 1 / y],
            ['x² < y²', (x, y) => x * x < y * y],
            ['xy < 0', (x, y) => x * y < 0],
            ['1/x < 1/y', (x, y) => 1 / x < 1 / y],
            ['x − y > 0', (x, y) => x - y > 0],
            ['x + y > 0', (x, y) => x + y > 0],
          ],
          (g) => `取 x = −3、y = −2 驗算各項，只有 ${g[0]} 成立；其餘各項在這組數值下都不成立。`,
        )
      }
      const pts = grid([1.5, 2, 4, 9, 30])
      return alwaysItem(
        '已知 x > 1，下列哪一項不正確？',
        pts,
        [
          ['x² > x', (x) => x * x > x],
          ['√x < x', (x) => Math.sqrt(x) < x],
          ['1/x < 1', (x) => 1 / x < 1],
          ['√x > 1/x', (x) => Math.sqrt(x) > 1 / x],
          ['x − 1 > 0', (x) => x - 1 > 0],
          ['1/x > 1', (x) => 1 / x > 1],
          ['√x > x', (x) => Math.sqrt(x) > x],
          ['x² < x', (x) => x * x < x],
          ['1/x > √x', (x) => 1 / x > Math.sqrt(x)],
        ],
        (g) => `x > 1 時有 1/x < 1 < √x < x < x²（例如 x = 4：1/4 < 1 < 2 < 4 < 16），所以 ${g[0]} 不正確。`,
        true,
      )
    },
    () => {
      const fixed = by(300, 1200, 50)
      const r1 = by(20, 60, 5)
      const r2 = r1 + by(20, 60, 5)
      const f2 = pick([0, 0, 100, 150])
      need(fixed > f2)
      const be = (fixed - f2) / (r2 - r1)
      const ans = Math.floor(be) + 1
      need(ans <= 40)
      check(range(1, 1000).find((n) => fixed + r1 * n < f2 + r2 * n) === ans, 'plans')
      const [s, u] = scene([['租用會議室', '小時'], ['租用音響設備', '天'], ['租用投影設備', '小時']])
      return num(
        `${s}有兩個收費方案：甲方案收固定費用${fixed}元，另每${u}收${r1}元；乙方案${f2 ? `收固定費用${f2}元，另` : '不收固定費用，'}每${u}收${r2}元。最少使用多少${u}（以整數計），甲方案的總費用才會低於乙方案？`,
        ans,
        [ans - 1, Math.ceil(fixed / r2), Math.floor(fixed / r1), f2 ? Math.ceil(fixed / (r2 - r1)) : ans + 3],
        `設使用n${u}：${fixed} + ${r1}n < ${f2 ? `${f2} + ` : ''}${r2}n，得 ${r2 - r1}n > ${fixed - f2}，n > ${isInt(be) ? be : frac(fixed - f2, r2 - r1)}。最小整數為${ans}。`,
        { unit: u, step: 2 },
      )
    },
    () => {
      const a = int(2, 6)
      const b = int(1, 15)
      const lo = int(-8, 3)
      const hi = lo + int(5, 14)
      const L = a * lo + b - int(0, a - 1)
      const U = a * hi + b + int(0, a - 1)
      const strict = coin()
      const sols = range(-100, 100).filter((x) => a * x + b >= L && (strict ? a * x + b < U : a * x + b <= U))
      const ans = sols.length
      return num(
        `滿足 ${f(L)} ≤ ${lin(a, b)} ${strict ? '<' : '≤'} ${f(U)} 的整數x共有多少個？`,
        ans,
        [ans - 1, ans + 1, ans + 2],
        `化簡得 ${frac(L - b, a).replace('-', '−')} ≤ x ${strict ? '<' : '≤'} ${frac(U - b, a)}，整數解由${f(sols[0])}至${f(sols.at(-1))}，共 ${f(sols.at(-1))} − ${paren(sols[0])} + 1 = ${ans}個。`,
        { unit: '個', step: 1 },
      )
    },
    () => {
      const n = int(10, 30)
      const s = pick([2, 3, 4])
      const t = s + pick([2, 3])
      const crowd = n * s + int(8, (t - s) * (n - 2))
      need((crowd - n * s) % (t - s) !== 0)
      const ans = Math.ceil((crowd - n * s) / (t - s))
      check(range(0, n).find((k) => k * t + (n - k) * s >= crowd) === ans, 'capacity')
      const [p, q, u] = s === 4 ? ['小型車', '大型車', '輛'] : ['標準房', '家庭房', '間']
      return num(
        `某團體有${crowd}人，共訂了${n}${u}${p}和${q}。每${u}${p}最多容納${s}人，每${u}${q}最多容納${t}人。要容納全部人，最少要訂多少${u}${q}？`,
        ans,
        [ans - 1, ans + 1, Math.ceil(crowd / t), n - ans],
        `設${q}有k${u}：${t}k + ${s}(${n} − k) ≥ ${crowd}，即 ${t - s}k ≥ ${crowd - n * s}，k 最小取${ans}。`,
        { unit: u, step: 1, max: n },
      )
    },
  ],
  [
    () => {
      const c = int(2, 12)
      const lo = int(-8, 3)
      const hi = lo + int(3, 10)
      const U = c - lo
      const L = c - hi
      check(U > c - (lo + 0.5) && c - (hi - 0.5) > L && !(U > c - lo), 'neg ineq')
      return txt(
        `若 ${f(U)} > ${c} − x > ${f(L)}，x 的取值範圍是甚麼？`,
        between(lo, hi),
        [between(-hi, -lo), between(L, U), between(L + c, U + c), between(lo + 1, hi + 1)],
        `各部分同時減${c}：${f(U - c)} > −x > ${f(L - c)}。同乘以−1並反轉不等號，得 ${between(lo, hi)}。`,
      )
    },
    () => {
      const a = int(2, 6)
      const b = int(3, 20)
      const k = int(3, 15)
      const c = a * k + b
      const budget = c + int(1, a - 1)
      const ans = Math.floor((budget - b) / a)
      check(ans === k, 'budget')
      const scale = 10
      const [s, u] = scene([[`運送貨物的基本收費為${b * scale}元，每箱另收${a * scale}元`, '箱'], [`入場費${b * scale}元，每項設施另收${a * scale}元`, '項']])
      return num(
        `${s}。預算為${budget * scale}元，最多可${u === '箱' ? '運送多少箱貨物' : '使用多少項設施'}？`,
        ans,
        [ans + 1, Math.floor(budget / a), ans - 1],
        `設數量為n：${b * scale} + ${a * scale}n ≤ ${budget * scale}，${a * scale}n ≤ ${(budget - b) * scale}。${(budget - b) * scale} ÷ ${a * scale} = ${ans} 餘 ${((budget - b) % a) * scale}，所以最多取${ans}。`,
        { unit: u, step: 1 },
      )
    },
    () => {
      const a = int(1, 9)
      const b = int(1, 12)
      const gt = coin()
      const op = gt ? '>' : '<'
      const rev = gt ? '<' : '>'
      return txt(
        `已知 x + ${a} ${op} ${b} − y，下列哪一項正確？`,
        `x + y ${op} ${f(b - a)}`,
        [`x + y ${op} ${f(gt ? a + b : b - a - 2 * a)}`, `x − y ${op} ${f(b - a)}`, `x + y ${rev} ${f(b - a)}`, `x − y ${op} ${f(a + b)}`],
        `把 y 移到左邊、${a}移到右邊：x + y ${op} ${b} − ${a}，即 x + y ${op} ${f(b - a)}。`,
      )
    },
    () => {
      const a = int(2, 7)
      const k = int(-9, 9)
      const b = int(1, 15)
      need(k !== 0)
      const rhs = b - a * k
      return txt(
        `不等式 ${b} − ${a}x > ${f(rhs)} 的解是甚麼？`,
        `x < ${f(k)}`,
        [`x > ${f(k)}`, `x < ${f(-k)}`, `x > ${f(-k)}`],
        `移項得 −${a}x > ${f(rhs - b)}。兩邊同除以−${a}，不等號反轉，得 x < ${f(k)}。`,
      )
    },
    () => {
      const pts = grid([-3, -1, 0, 0.5, 2, 5], [-4, -0.5, 0, 1, 3]).filter(([x, y]) => x > y)
      const c = int(2, 9)
      return alwaysItem(
        '已知 x > y，下列哪一項必定正確？',
        pts,
        [
          [`x + ${c} > y + ${c}`, (x, y) => x + c > y + c],
          [`${c} − x < ${c} − y`, (x, y) => c - x < c - y],
          [`−${c}x < −${c}y`, (x, y) => -c * x < -c * y],
          [`x/${c} > y/${c}`, (x, y) => x / c > y / c],
          ['x² > y²', (x, y) => x * x > y * y],
          [`${c} − x > ${c} − y`, (x, y) => c - x > c - y],
          ['1/x < 1/y', (x, y) => x !== 0 && y !== 0 && 1 / x < 1 / y],
          [`−${c}x > −${c}y`, (x, y) => -c * x > -c * y],
          ['xy > y²', (x, y) => x * y > y * y],
        ],
        (g) => `不等式兩邊同加減一數或同乘除一個正數，方向不變；同乘除一個負數，方向反轉。所以 ${g[0]} 必定正確，其餘各項或方向錯誤，或在x、y取負數時不成立。`,
      )
    },
  ],
)

// ---------- ranges ----------

const span = (lo, hi, u = '') => `${f(lo)}至${f(hi)}${u}`
const ival = (lo, hi, e) => `${f(lo)} ≤ ${e} ≤ ${f(hi)}`
function corners(xs, ys, fn) {
  const vs = xs.flatMap((x) => ys.map((y) => fn(x, y)))
  return [Math.min(...vs), Math.max(...vs)]
}
function spanItem(q, [lo, hi], wrongs, e, show) {
  return txt(q, show(lo, hi), wrongs.filter(([a, b]) => a < b && fits(a) && fits(b)).map(([a, b]) => show(a, b)), e)
}

topic(
  'ranges',
  [
    () => {
      const x1 = int(-6, 5)
      const x2 = x1 + int(2, 8)
      const y1 = int(-6, 5)
      const y2 = y1 + int(2, 8)
      const a = int(2, 4)
      const b = int(1, 3)
      const r = corners([x1, x2], [y1, y2], (x, y) => a * x - b * y)
      const e = `${a}x − ${coef(b, 'y')}`
      return spanItem(
        `已知 ${ival(x1, x2, 'x')}，${ival(y1, y2, 'y')}。${e} 的取值範圍是甚麼？`,
        r,
        [[a * x1 - b * y1, a * x2 - b * y2], [a * x1 + b * y1, a * x2 + b * y2], [a * x1 - b * y2, a * x2 - b * y2], [a * (x1 - y2), a * (x2 - y1)], [r[0] - a, r[1] + a]],
        `最小值取最小的x和最大的y：${a} × ${paren(x1)} − ${b === 1 ? '' : `${b} × `}${paren(y2)} = ${f(r[0])}；最大值取最大的x和最小的y：${a} × ${paren(x2)} − ${b === 1 ? '' : `${b} × `}${paren(y1)} = ${f(r[1])}。`,
        (l, h) => ival(l, h, e),
      )
    },
    () => {
      const x1 = int(-6, -1)
      const x2 = int(2, 7)
      const y1 = int(-5, 3)
      const y2 = y1 + int(2, 6)
      need(y2 !== 0 && y1 !== 0)
      const r = corners([x1, x2], [y1, y2], (x, y) => x * y)
      need(r[0] !== x1 * y1 || r[1] !== x2 * y2)
      const srt = (p, q) => [Math.min(p, q), Math.max(p, q)]
      return spanItem(
        `已知 ${ival(x1, x2, 'x')}，${ival(y1, y2, 'y')}。xy 的取值範圍是甚麼？`,
        r,
        [srt(x1 * y1, x2 * y2), srt(x1 * y2, x2 * y1), [0, r[1]], [r[0], 0], srt(x1 * y1, x2 * y1), [-r[1], -r[0]]],
        `比較四個端點組合的乘積：${join([x1 * y1, x1 * y2, x2 * y1, x2 * y2].map(f))}，最小為${f(r[0])}，最大為${f(r[1])}。`,
        (l, h) => ival(l, h, 'xy'),
      )
    },
    () => {
      const d1 = by(120, 240, 60)
      const d2 = d1 + by(60, 120, 60)
      const [t1, t2] = pick([[2, 3], [3, 4], [2, 4], [3, 5], [4, 5], [2, 5], [4, 6]])
      const r = corners([d1, d2], [t1, t2], (d, t) => d / t)
      need(r.every(isInt) && r[1] <= 150 && r[0] >= 30)
      return spanItem(
        `某段路程估計長${span(d1, d2, '公里')}，行車時間估計為${span(t1, t2, '小時')}。平均時速的可能範圍是多少？`,
        r,
        [[d1 / t1, d2 / t2], [d1 / t2, d2 / t2], [d1 / t1, d2 / t1], [d2 / t2, d1 / t1]],
        `最低速度 = 最短路程 ÷ 最長時間 = ${d1} ÷ ${t2} = ${r[0]}；最高速度 = 最長路程 ÷ 最短時間 = ${d2} ÷ ${t1} = ${r[1]}。`,
        (l, h) => span(l, h, '公里'),
      )
    },
    () => {
      const unit = pick([10, 100])
      const n = int(3, 8)
      const v = unit * int(12, 60)
      const tol = unit / 2
      const r = [(v - tol) * n, (v + tol) * n]
      const [c, what, u] = scene([['箱', '貨物的重量', '公斤'], ['桶', '燃油的容量', '公升'], ['卷', '電纜的長度', '米']])
      return spanItem(
        `有${n}${c}${what.split('的')[0]}，每${c}的${what.split('的')[1]}都記錄為${v}${u}（四捨五入至最接近的${unit}${u}）。這${n}${c}合計的實際${what.split('的')[1]}在哪個範圍內？（下限包含在內，上限不包含在內）`,
        r,
        [[v * n - tol, v * n + tol], [(v - unit) * n, (v + unit) * n], [v * n, (v + tol) * n], [(v - tol) * n, v * n]],
        `每${c}的實際值介乎 ${v - tol} 與 ${v + tol} 之間，${n}${c}合計介乎 ${v - tol} × ${n} = ${r[0]} 與 ${v + tol} × ${n} = ${r[1]} 之間。`,
        (l, h) => span(l, h, u),
      )
    },
    () => {
      const c1 = by(200, 500, 20)
      const c2 = c1 + by(40, 120, 20)
      const p1 = c2 + by(40, 100, 20)
      const p2 = p1 + by(60, 160, 20)
      const n = by(10, 50, 10)
      const r = corners([p1, p2], [c1, c2], (p, c) => (p - c) * n)
      return spanItem(
        `某產品每件成本介乎${span(c1, c2, '元')}，售價介乎${span(p1, p2, '元')}。售出${n}件的總利潤在哪個範圍內？`,
        r,
        [[(p1 - c1) * n, (p2 - c2) * n], [(p2 - c2) * n, (p1 - c1) * n], [(p1 - c2) * n, (p2 - c2) * n], [(p1 - c1) * n, (p2 - c1) * n], [r[0] / 2, r[1]]],
        `最低利潤 = (${p1} − ${c2}) × ${n} = ${r[0]}元；最高利潤 = (${p2} − ${c1}) × ${n} = ${r[1]}元。`,
        (l, h) => span(l, h, '元'),
      )
    },
  ],
  [
    () => {
      const a1 = by(60, 200, 10)
      const a2 = a1 + by(10, 50, 10)
      const b1 = a2 + by(20, 80, 10)
      const b2 = b1 + by(20, 80, 10)
      const [s, lo, hi, u, k] = scene([
        ['某航線的機票價格', '淡季', '旺季', '元', 20],
        ['某酒店的房租', '平日', '假日', '元', 10],
        ['某展覽館的每日入場人數', '平日', '假日', '人', 5],
      ])
      const [p1, p2, q1, q2] = [a1, a2, b1, b2].map((v) => v * k)
      const r = corners([q1, q2], [p1, p2], (b, a) => b - a)
      return spanItem(
        `${s}在${lo}為${span(p1, p2, u)}，在${hi}為${span(q1, q2, u)}。${hi}與${lo}的差額在哪個範圍內？`,
        r,
        [[q1 - p1, q2 - p2], [q2 - p2, q1 - p1], [p1, q2], [q1 - p2, q2 - p2], [q1 - p1, q2 - p1]],
        `最小差距 = ${q1} − ${p2} = ${r[0]}；最大差距 = ${q2} − ${p1} = ${r[1]}。`,
        (l, h) => span(l, h, u),
      )
    },
    () => {
      const a1 = by(50, 150, 10)
      const a2 = a1 + by(10, 40, 10)
      const b1 = by(150, 300, 10)
      const b2 = b1 + by(20, 60, 10)
      const m = int(2, 4)
      const n = int(2, 3)
      need(m !== n)
      const [p, q, u, w] = scene([['小包裹', '大包裹', '克', '重量'], ['經濟客房', '套房', '元', '房租']])
      const cnt = u === '克' ? '個' : '間'
      const k = u === '克' ? 10 : 5
      const [s1, s2, t1, t2] = [a1, a2, b1, b2].map((v) => v * k)
      return spanItem(
        `每${cnt}${p}的${w}為${span(s1, s2, u)}，每${cnt}${q}的${w}為${span(t1, t2, u)}。${m}${cnt}${p}加${n}${cnt}${q}的總${w}在哪個範圍內？`,
        [m * s1 + n * t1, m * s2 + n * t2],
        [[s1 + t1, s2 + t2], [n * s1 + m * t1, n * s2 + m * t2], [(m + n) * s1, (m + n) * t2], [m * s1 + t1, m * s2 + t2]],
        `下限 = ${m} × ${s1} + ${n} × ${t1} = ${m * s1 + n * t1}；上限 = ${m} × ${s2} + ${n} × ${t2} = ${m * s2 + n * t2}。`,
        (l, h) => span(l, h, u),
      )
    },
    () => {
      const [m, n] = pick([[3, 2], [4, 2], [4, 3], [5, 3], [5, 4], [5, 2]])
      const cn = ['', '一', '兩', '三', '四', '五']
      const hiM = 10 ** m - 1
      const loM = 10 ** (m - 1)
      const hiN = 10 ** n - 1
      const loN = 10 ** (n - 1)
      if (REP % 2 === 0)
        return num(
          `一個${cn[m]}位正整數減去一個${cn[n]}位正整數，所得的差最大是多少？`,
          hiM - loN,
          [hiM - hiN, loM - loN, hiM, 10 ** m - loN, hiM - loN - 1],
          `取最大的${cn[m]}位數減最小的${cn[n]}位數：${hiM} − ${loN} = ${hiM - loN}。`,
          { step: 10, span: hiM },
        )
      return num(
        `一個${cn[m]}位正整數減去一個${cn[n]}位正整數，所得的差最小是多少？`,
        loM - hiN,
        [loM - loN, loM - hiN - 1, loM - hiN + 9, loM - hiN + 1, 0],
        `取最小的${cn[m]}位數減最大的${cn[n]}位數：${loM} − ${hiN} = ${loM - hiN}。`,
        { min: 0, step: 1, span: hiM },
      )
    },
    () => {
      const x1 = int(-5, 6)
      const x2 = x1 + int(3, 9)
      const a = int(2, 5)
      const b = int(1, 9)
      const e = `${a}x + ${b}`
      const r = [a * x1 + b, a * x2 + b]
      return spanItem(
        `已知 ${ival(x1, x2, 'x')}，${e} 的取值範圍是甚麼？`,
        r,
        [[a * x1, a * x2], [a * (x1 + b), a * (x2 + b)], [x1 + b, x2 + b], [a * x1 - b, a * x2 - b]],
        `各部分同乘${a}再加${b}：下限 ${a} × ${paren(x1)} + ${b} = ${f(r[0])}，上限 ${a} × ${paren(x2)} + ${b} = ${f(r[1])}。`,
        (l, h) => ival(l, h, e),
      )
    },
    () => {
      const list = range(1, 7).map(() => int(20, 60))
      const add = coin() ? Math.max(...list) + int(3, 15) : Math.min(...list) - int(3, 15)
      const all = [...list, add]
      const rg = (l) => Math.max(...l) - Math.min(...l)
      return num(
        `某櫃枱過去7天的處理量為：${join(list)}。第8天的處理量為${add}。加入第8天後，數據的全距（最大值減最小值）增加了多少？`,
        rg(all) - rg(list),
        [rg(all), rg(list), Math.abs(add - list[6]), rg(all) - rg(list) + 2],
        `原來全距 = ${Math.max(...list)} − ${Math.min(...list)} = ${rg(list)}，新全距 = ${Math.max(...all)} − ${Math.min(...all)} = ${rg(all)}，增加了${rg(all) - rg(list)}。`,
        { step: 1 },
      )
    },
  ],
)

// ---------- defined operations and expressions ----------

const OPS = [
  { def: (p, q) => `x ※ y = ${p}x + ${q}y`, fn: (p, q) => (x, y) => p * x + q * y },
  { def: (p, q) => `x ※ y = ${p}x − ${q}y`, fn: (p, q) => (x, y) => p * x - q * y },
  { def: (p, q) => `x ※ y = xy − ${p + q}`, fn: (p, q) => (x, y) => x * y - (p + q) },
  { def: (p, q) => `x ※ y = (x + ${p})(y − ${q})`, fn: (p, q) => (x, y) => (x + p) * (y - q) },
  { def: (p) => `x ※ y = x² − ${p}y`, fn: (p) => (x, y) => x * x - p * y },
]

topic(
  'expression',
  [
    () => {
      const rules = [
        [(x, y) => (x * y) / 2, 'x × y ÷ 2'],
        [(x, y) => x * y - x - y, 'x × y − x − y'],
        [(x, y) => x * x - y, 'x² − y'],
        [(x, y) => (x + y) * (x - y), '(x + y)(x − y)'],
        [(x, y) => 2 * x + 3 * y, '2x + 3y'],
        [(x, y) => x * y + x + y, 'x × y + x + y'],
        [(x, y) => x * y - 2 * y, '(x − 2) × y'],
      ]
      const [fn, desc] = rules[(REP * 3 + SHIFT) % rules.length]
      const ex = range(1, 5).map(() => [int(3, 12), int(1, 9)])
      const [ask, ...given] = ex
      need(new Set(ex.map(String)).size === 5 && ex.every(([x, y]) => x > y && Number.isInteger(fn(x, y))))
      const fitsAll = rules.filter(([g]) => given.every(([x, y]) => g(x, y) === fn(x, y)))
      need(fitsAll.length === 1)
      const ans = fn(...ask)
      need(ans > 0)
      return num(
        `已知 ${given.map(([x, y]) => `◇(${x}, ${y}) = ${f(fn(x, y))}`).join('，')}。按同一規律，◇(${ask[0]}, ${ask[1]}) 等於多少？`,
        ans,
        rules.map(([g]) => g(...ask)).filter((v) => v > 0),
        `規律為 ◇(x, y) = ${desc}，例如 ◇(${given[0][0]}, ${given[0][1]}) = ${f(fn(...given[0]))}。所以 ◇(${ask[0]}, ${ask[1]}) = ${ans}。`,
        { step: 2 },
      )
    },
    () => {
      const op = pick(OPS)
      const p = int(2, 5)
      const q = int(2, 4)
      const g = op.fn(p, q)
      const [a, b, c] = sample(range(2, 9), 3)
      const inner = g(a, b)
      const ans = g(inner, c)
      need(Math.abs(ans) <= 200 && inner > 0)
      return num(
        `定義運算 ${op.def(p, q)}。(${a} ※ ${b}) ※ ${c} 等於多少？`,
        ans,
        [g(a, g(b, c)), g(c, inner), g(g(b, a), c), inner + c],
        `先算括號內：${a} ※ ${b} = ${f(inner)}；再算 ${f(inner)} ※ ${c} = ${f(ans)}。注意兩個數的先後次序。`,
        { min: -1000, step: 3 },
      )
    },
    () => {
      const [d, k] = pick([[2, 2], [2, 3], [3, 2], [1, 3], [1, 4], [1, 5], [1, 6]])
      const off = int(1, 5)
      const t = (m, len) => Number(String(d * m).repeat(len)) + off
      need(d * k + off <= 9)
      const lhs = t(1, 1) + t(1, 2) + t(1, 3)
      const rhs = t(k, 1) + t(k, 2) + t(k, 3)
      const c = 3 * off * (k - 1)
      check(k * lhs - c === rhs, 'scaled sum')
      const show = (m) => [1, 2, 3].map((l) => t(m, l)).join(' + ')
      return txt(
        `若 X = ${show(1)}，那麼 ${show(k)} 等於多少？`,
        `${k}X − ${c}`,
        [`${k}X`, `${k}X + ${c}`, `${k}X − ${off * (k - 1)}`, `${k}X − ${3 * off}`],
        `X 的各項分別是 ${d}、${d * 11}、${d * 111} 加${off}。${show(k)} = ${k}(${t(1, 1) - off} + ${t(1, 2) - off} + ${t(1, 3) - off}) + ${3 * off} = ${k}(X − ${3 * off}) + ${3 * off} = ${k}X − ${c}。`,
      )
    },
    () => {
      const s = int(7, 20)
      const p = int(10, 80)
      const x = range(1, s).find((t) => t * (s - t) === p)
      need(x !== undefined && 2 * x !== s)
      const kind = int(0, 2)
      if (kind === 0)
        return num(`已知 x + y = ${s}，xy = ${p}。x² + y² 等於多少？`, s * s - 2 * p, [s * s - p, s * s + 2 * p, s * s, s * s - 4 * p], `x² + y² = (x + y)² − 2xy = ${s * s} − ${2 * p} = ${s * s - 2 * p}。`)
      if (kind === 1)
        return num(`已知 x + y = ${s}，xy = ${p}。(x − y)² 等於多少？`, s * s - 4 * p, [s * s - 2 * p, s * s - p, s * s - 3 * p, Math.abs(2 * x - s)], `(x − y)² = (x + y)² − 4xy = ${s * s} − ${4 * p} = ${s * s - 4 * p}。`)
      return txt(`已知 x + y = ${s}，xy = ${p}。1/x + 1/y 等於多少？`, frac(s, p), [frac(p, s), frac(1, s), frac(2, s), frac(s + p, p)], `1/x + 1/y = (x + y)/xy = ${eqf(s, p)}。`)
    },
    () => {
      const p = int(2, 6)
      const q = int(2, 5)
      const x = int(3, 15)
      const y = int(2, 9)
      const v = p * x + q * y
      solve(-50, 100, (t) => p * t + q * y === v, x)
      return num(
        `定義運算 m △ n = ${p}m + ${q}n。若 k △ ${y} = ${v}，k 等於多少？`,
        x,
        [(v - p * y) / q, (v + q * y) / p, (v - q * y) / q, v / (p + q)],
        `${p}k + ${q} × ${y} = ${v}，${p}k = ${v - q * y}，k = ${x}。`,
      )
    },
  ],
  [
    () => {
      const op = pick(OPS)
      const p = int(2, 6)
      const q = int(2, 3)
      const g = op.fn(p, q)
      const [a, b] = sample(range(4, 12), 2)
      const ans = g(a, b)
      return num(
        `定義運算 ${op.def(p, q)}。${a} ※ ${b} 等於多少？`,
        ans,
        [g(b, a), a * b, OPS[(OPS.indexOf(op) + 1) % OPS.length].fn(p, q)(a, b), ans + p],
        `把 x = ${a}、y = ${b} 代入 ${op.def(p, q)}，得${f(ans)}。`,
        { min: -500 },
      )
    },
    () => {
      const k = int(2, 6)
      const d = int(2, 15)
      const more = coin()
      const [x, y] = people(2)
      const w = scene(['的藏書量', '的工時', '的積分'])
      const sg = more ? '+' : '−'
      const inv = more ? '−' : '+'
      return txt(
        `${x}${w}為N，比${y}的${k}倍${more ? '多' : '少'}${d}。${y}${w}是多少？`,
        `(N ${inv} ${d})/${k}`,
        [`(N ${sg} ${d})/${k}`, `${k}(N ${inv} ${d})`, `N/${k} ${inv} ${d}`, `${k}N ${sg} ${d}`],
        `設所求為t：N = ${k}t ${sg} ${d}，所以 ${k}t = N ${inv} ${d}，t = (N ${inv} ${d})/${k}。`,
      )
    },
    () => {
      const d = by(200, 3000, 100)
      const pay = pick([70, 75, 80, 90])
      const m = pick(['1.5', '1.2', '2'])
      const r = f(pay / 100)
      return txt(
        `某貨品成本為x元，標價比成本高${d}元。以標價的${zhe(pay)}出售時，售價剛好是成本的${m}倍。下列哪一條方程正確？`,
        `${r}(x + ${d}) = ${m}x`,
        [`${r}x + ${d} = ${m}x`, `${f((100 - pay) / 100)}(x + ${d}) = ${m}x`, `x + ${d} = ${r} × ${m}x`, `(x + ${d})/${r} = ${m}x`],
        `標價為 x + ${d}，${zhe(pay)}即乘以${r}，售價 ${r}(x + ${d}) 等於 ${m}x。`,
      )
    },
    () => {
      const odd = (v) => Math.abs(v % 2) === 1
      const pts = [2, 4, 6, 10].flatMap((x) => [1, 3, 5, 7].map((y) => [x, y]))
      const wantEven = REP % 2 === 0
      const c = pick([3, 5, 7])
      const list = [
        ['m + n', (m, n) => m + n],
        ['m × n', (m, n) => m * n],
        ['n − m', (m, n) => n - m],
        ['n²', (m, n) => n * n],
        [`m + ${c}`, (m) => m + c],
        [`n + ${c}`, (m, n) => n + c],
        ['2n + m', (m, n) => 2 * n + m],
        ['3n + 2m', (m, n) => 3 * n + 2 * m],
        ['m² + n', (m, n) => m * m + n],
        ['(m + 1)(n + 1)', (m, n) => (m + 1) * (n + 1)],
      ]
      const isEven = (g) => pts.every(([m, n]) => !odd(g(m, n)))
      const good = pick(list.filter(([, g]) => isEven(g) === wantEven))
      const bad = shuffle(list.filter(([, g]) => isEven(g) !== wantEven))
      return txt(
        `設m為偶數，n為奇數。下列哪一式的結果必定是${wantEven ? '偶' : '奇'}數？`,
        good[0],
        bad.map((s) => s[0]),
        `奇數 ± 偶數 = 奇數，奇數 ± 奇數 = 偶數；乘積中只要有一個偶數因數便是偶數。以 m = 2、n = 3 驗算，${good[0]} = ${good[1](2, 3)}，是${wantEven ? '偶' : '奇'}數。`,
      )
    },
    () => {
      const fixed = by(50, 300, 10)
      const r = int(3, 15)
      const inc = pick([0, 5, 10])
      const [s, u] = scene([['租用單車', '小時'], ['租用儲物櫃', '天']])
      if (inc === 0)
        return txt(
          `${s}須付基本費${fixed}元，另每${u}收${r}元。使用t${u}共需付多少元？`,
          `${fixed} + ${r}t`,
          [`${fixed}t + ${r}`, `(${fixed} + ${r})t`, `${fixed + r}t`, `${fixed} − ${r}t`],
          `總費用 = 基本費 + 單價 × 數量 = ${fixed} + ${r}t。`,
        )
      return txt(
        `${s}首${inc}${u}共收${fixed}元，其後每${u}收${r}元。使用t${u}（t > ${inc}）共需付多少元？`,
        `${fixed} + ${r}(t − ${inc})`,
        [`${fixed} + ${r}t`, `${fixed} + ${r}(t + ${inc})`, `${fixed} + ${r}t − ${inc}`, `(${fixed} + ${r})(t − ${inc})`],
        `超出的部分為 (t − ${inc})${u}，總費用 = ${fixed} + ${r}(t − ${inc})。`,
      )
    },
  ],
)

const seenStems = new Set()

function runner(slug, templates) {
  let made = 0
  let order = null
  return (rng) => {
    R = rng
    if (!order) order = shuffle(templates)
    const idx = made % order.length
    REP = Math.floor(made / order.length)
    SHIFT = idx
    let item = null
    for (let fails = 0; !item || seenStems.has(item.question.trim()); fails++) {
      if (fails > 5000) throw new Error(`${slug} template #${templates.indexOf(order[idx])} cannot produce an item`)
      item = null
      try {
        item = order[idx]()
      } catch (err) {
        if (err !== RETRY) {
          err.message = `[${slug} #${templates.indexOf(order[idx])}] ${err.message}`
          throw err
        }
      }
    }
    made++
    seenStems.add(item.question.trim())
    return item
  }
}

const bank = (examType) =>
  generateBank({
    examType,
    category: 'math',
    perTopic: 10,
    topics: Object.fromEntries(Object.entries(TOPICS).map(([slug, t]) => [slug, runner(slug, t[examType])])),
  })

export const questions430 = bank('430')
export const questions260 = bank('260')
