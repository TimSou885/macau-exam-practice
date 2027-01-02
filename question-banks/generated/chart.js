// 430 圖表數據分析 and 260 執行行政工作的基本技能和知識.
import { generateBank, fixedBank, table, fmt, gcd } from '../lib/build.js'

// ---------- shared helpers ----------

const sum = (a) => a.reduce((s, x) => s + x, 0)
const r2 = (n) => Math.round(n * 100) / 100
const isInt = (n) => Math.abs(n - Math.round(n)) < 1e-9
const clean = (n, d = 1) => Math.abs(n * 10 ** d - Math.round(n * 10 ** d)) < 1e-7
const range = (n) => Array.from({ length: n }, (_, i) => i)
const distinct = (a) => new Set(a.map(r2)).size === a.length
const plus = (a) => a.map(fmt).join(' + ')
const minus = '−'
const signed = (n) => (n < 0 ? `${minus}${fmt(-n)}` : fmt(n))
const paren = (n) => (n < 0 ? `(${signed(n)})` : fmt(n))
const pct = (n) => `${signed(n)}%`
const approx = (n) => (clean(n, 1) ? fmt(n) : `約${fmt(Math.round(n * 10) / 10)}`)
const each = (L, v, f = fmt) => L.map((l, i) => `${l} ${f(v[i])}`).join('、')
const ratioStr = (a, b) => {
  const g = gcd(a, b)
  return `${a / g}：${b / g}`
}

function argmax(a) {
  const m = Math.max(...a)
  return a.filter((x) => Math.abs(x - m) < 1e-9).length === 1 ? a.indexOf(m) : -1
}
const argmin = (a) => argmax(a.map((x) => -x))

/** Rotate through variants so each one appears equally often. */
function cycle(...variants) {
  let i = 0
  return (rng) => {
    const item = variants[i % variants.length](rng)
    if (!item) return null
    if (item.answer == null) return null
    const wrong = new Set(item.wrong.filter((w) => w != null).map(String).filter((w) => w && w !== String(item.answer)))
    if (wrong.size < 3) return null
    i++
    return { ...item, wrong: [...wrong] }
  }
}

function stem(caption, block, ask) {
  return `${caption}\n${block}\n\n${ask}`
}

function niceStep(x) {
  const mag = 10 ** Math.floor(Math.log10(Math.max(Math.abs(x), 1e-6)))
  const f = Math.abs(x) / mag
  return (f < 1.5 ? 1 : f < 3.5 ? 2.5 : f < 7.5 ? 5 : 10) * mag
}

/**
 * Numeric distractors. Mistake-based candidates come first; the rank of the
 * correct answer among the four options is varied so it cannot be guessed.
 * Distractors share the answer's precision so format gives nothing away.
 */
function near(rng, ans, cands, o = {}) {
  const { show, max = Infinity, d = 1 } = o
  const min = o.min ?? (ans > 0 ? 1e-6 : 0)
  const prec = d === 0 || isInt(ans) ? 0 : d
  const unitStep = 10 ** -prec
  let step = o.step ?? niceStep(Math.max(Math.abs(ans) * 0.08, unitStep))
  step = Math.max(unitStep, Math.round(step / unitStep) * unitStep)
  const gap = Math.max(unitStep, o.gap ?? step * 0.6)
  const q = (v) => r2(Math.round(v / unitStep) * unitStep)
  const ok = (v, taken) =>
    Number.isFinite(v) && v >= min - 1e-9 && v <= max + 1e-9 &&
    Math.abs(v - ans) >= gap - 1e-9 && taken.every((t) => Math.abs(t - v) >= gap - 1e-9)
  const pool = cands.filter(Number.isFinite).map(q).filter((v) => ok(v, []))
  const taken = []
  const have = (lo) => taken.filter((t) => t < ans === lo).length
  let below = rng.int(0, 3)
  // Usually keep the most typical mistake, even if it shifts the chosen rank.
  if (pool.length && rng.next() < 0.6) {
    taken.push(pool.shift())
    below = Math.max(have(true), Math.min(3 - have(false), below))
  }
  const want = { true: below, false: 3 - below }
  for (const v of pool) {
    const lo = v < ans
    if (have(lo) < want[lo] && ok(v, taken)) taken.push(v)
  }
  const base = prec === 0 && step >= 5 ? Math.round(ans / step) * step : ans
  for (const lo of [true, false]) {
    for (let k = 1; have(lo) < want[lo] && k < 12; k++) {
      const v = q(base + (lo ? -1 : 1) * step * k)
      if (ok(v, taken)) taken.push(v)
    }
  }
  for (const v of pool) if (taken.length < 3 && ok(v, taken)) taken.push(v)
  for (let k = 1; taken.length < 3 && k < 20; k++) {
    for (const s of [1, -1]) {
      const v = q(base + s * step * k)
      if (taken.length < 3 && ok(v, taken)) taken.push(v)
    }
  }
  return taken.map(show)
}

function num(rng, question, ans, cands, explanation, o = {}) {
  const show = o.show ?? ((v) => `${signed(v)}${o.unit ?? ''}`)
  return { question, answer: show(ans), wrong: near(rng, ans, cands, { ...o, show }), explanation }
}

const P = (o = {}) => ({ show: pct, step: 2, gap: 1, ...o })
const I = (unit, o = {}) => ({ unit, d: 0, ...o })

function pickOne(labels, i) {
  return { answer: labels[i], wrong: labels.filter((_, j) => j !== i) }
}

/** Integer parts summing to total, each a multiple of step and at least lo. */
function split(rng, total, n, step, lo) {
  const parts = Array(n).fill(lo)
  let left = Math.round((total - lo * n) / step)
  const w = range(n).map(() => rng.next() + 0.2)
  const ws = sum(w)
  const add = w.map((x) => Math.floor((left * x) / ws))
  add.forEach((a, i) => (parts[i] += a * step))
  left -= sum(add)
  while (left-- > 0) parts[rng.int(0, n - 1)] += step
  return parts
}

const STEMS = ['甲', '乙', '丙', '丁', '戊', '己']
const named = (s, n = 4) => STEMS.slice(0, n).map((x) => x + s)
const years = (rng, n) => {
  const y = rng.int(2014, 2025 - n)
  return range(n).map((i) => y + i)
}
const Y = (y) => `${y}年`
const MONTHS = range(12).map((i) => `${i + 1}月`)
const months = (rng, n) => {
  const s = rng.int(0, 12 - n)
  return MONTHS.slice(s, s + n)
}
const QUARTERS = ['第一季', '第二季', '第三季', '第四季']

// Contexts for counts or amounts across groups.
const CTX = [
  { who: '某機構', what: '申請個案', u: '宗', g: '分處', one: '個分處', L: named('分處', 5) },
  { who: '某市', what: '圖書館借閱量', u: '千冊', g: '區域', one: '區', L: named('區', 5) },
  { who: '某運輸公司', what: '巴士客量', u: '萬人次', g: '路線', one: '條路線', L: named('線', 5) },
  { who: '某企業', what: '營業額', u: '萬元', g: '分店', one: '間分店', L: named('店', 5) },
  { who: '某培訓中心', what: '報讀人數', u: '人', g: '課程', one: '個課程', L: ['電腦', '英語', '會計', '設計', '烹飪'] },
  { who: '某展覽館', what: '入場人次', u: '千人次', g: '展館', one: '個展館', L: named('館', 5) },
  { who: '某服務中心', what: '查詢個案', u: '宗', g: '渠道', one: '種渠道', L: ['電話', '電郵', '親臨', '網上', '郵寄'] },
  { who: '某基金', what: '資助金額', u: '萬元', g: '範疇', one: '個範疇', L: ['文化', '體育', '教育', '環保', '社福'] },
  { who: '某物流公司', what: '派送包裹量', u: '千件', g: '區域', one: '區', L: ['東區', '南區', '西區', '北區', '中區'] },
  { who: '某出版社', what: '圖書銷量', u: '千本', g: '類別', one: '個類別', L: ['文學', '科技', '歷史', '藝術', '童書'] },
]
const ctx = (rng, n = 4) => {
  const c = rng.pick(CTX)
  return { ...c, L: c.L.slice(0, n) }
}

const BUDGET = [
  { who: '某機構', what: '年度開支', u: '萬元', g: '項目', L: ['人事', '租金', '設備', '培訓', '宣傳'] },
  { who: '某活動', what: '經費', u: '萬元', g: '項目', L: ['場地', '宣傳', '器材', '人手', '保險'] },
  { who: '某市', what: '公共工程開支', u: '億元', g: '類別', L: ['道路', '排水', '學校', '公園', '橋樑'] },
  { who: '某基金', what: '年度資助', u: '萬元', g: '範疇', L: ['文化', '體育', '教育', '環保', '社福'] },
  { who: '某公司', what: '營運成本', u: '萬元', g: '項目', L: ['原料', '工資', '運輸', '能源', '維修'] },
]

const grow = (b, r) => r2((b * (100 + r)) / 100)
const RATES = [5, 10, 15, 20, 25, 30, 40, 50, 60, 75]

// ---------- 430 topics ----------

// Four groups where the fastest-growing one is not the one with the largest increase.
function growthSet(rng) {
  const bases = rng.sample([40, 60, 80, 100, 120, 160, 200, 240, 300, 400], 4)
  const rates = rng.sample(RATES, 4)
  const next = bases.map((b, i) => grow(b, rates[i]))
  if (!next.every(isInt)) return null
  const inc = next.map((v, i) => v - bases[i])
  if (!distinct(inc) || !distinct(next)) return null
  const topR = argmax(rates)
  const topI = argmax(inc)
  if (topR === topI) return null
  return { bases, rates, next, inc, topR, topI }
}

const growthrate = cycle(
  (rng) => {
    const s = growthSet(rng)
    if (!s) return null
    const c = ctx(rng)
    const [a, b] = years(rng, 2)
    const i = s.topR
    return {
      question: stem(`${c.who}${Y(a)}及${Y(b)}${c.what}`, table([c.g, `${Y(a)}（${c.u}）`, `${Y(b)}（${c.u}）`], c.L.map((l, j) => [l, s.bases[j], s.next[j]]), 'bar'), `哪一${c.one}的${c.what}增長率最高？`),
      ...pickOne(c.L, i),
      explanation: `增長率 =（本年 − 上年）÷ 上年 × 100%。計算結果：${each(c.L, s.rates, pct)}。${c.L[i]}最高，即 (${s.next[i]} − ${s.bases[i]}) ÷ ${s.bases[i]} = ${pct(s.rates[i])}。${c.L[s.topI]}的增加量最大（${s.inc[s.topI]}${c.u}），但基數較大，增長率只有${pct(s.rates[s.topI])}。`,
    }
  },
  (rng) => {
    // Year-on-year on a line chart.
    const c = ctx(rng)
    const ys = years(rng, 5)
    const rates = rng.sample([5, 10, 15, 20, 25, 30, 40, 50], 4)
    const v = [rng.pick([100, 200, 400])]
    for (const r of rates) v.push(grow(v[v.length - 1], r))
    if (!v.every(isInt)) return null
    const inc = rates.map((_, i) => v[i + 1] - v[i])
    const i = argmax(rates)
    const j = argmax(inc)
    if (j < 0 || i === j) return null
    const L = ys.slice(1).map(Y)
    return {
      question: stem(`${c.who}歷年${c.what}`, table(['年份', `${c.what}（${c.u}）`], ys.map((y, k) => [Y(y), v[k]]), 'line'), '與上一年相比，哪一年的按年增長率最高？'),
      ...pickOne(L, i),
      explanation: `按年增長率須以上一年的數值為基數。${L[0]}至${L[3]}依次為${rates.map(pct).join('、')}，故${L[i]}最高。${L[j]}的增加量最大（${inc[j]}${c.u}），但增長率為${pct(rates[j])}。`,
    }
  },
  (rng) => {
    const c = ctx(rng, 3)
    const [a, b] = years(rng, 2)
    const bases = rng.sample([40, 60, 80, 100, 120, 160, 200], 3)
    const rates = rng.sample([-20, -10, 10, 15, 20, 25, 30, 40, 50], 3)
    const next = bases.map((x, i) => grow(x, rates[i]))
    const B = sum(bases)
    const N = sum(next)
    const g = ((N - B) / B) * 100
    const avg = sum(rates) / 3
    if (!next.every(isInt) || !clean(g) || g <= 0 || Math.abs(g - avg) < 1.5) return null
    return num(rng,
      stem(`${c.who}${Y(a)}及${Y(b)}${c.what}`, table([c.g, `${Y(a)}（${c.u}）`, `${Y(b)}（${c.u}）`], c.L.map((l, j) => [l, bases[j], next[j]])), `這三${c.one}合計的${c.what}增長率是多少？`),
      g, [avg, ((N - B) / N) * 100, Math.max(...rates)],
      `合計增長率應先分別加總再計算，不可把各項增長率直接平均（那會得到${approx(avg)}%）。${Y(a)}合計 ${B}，${Y(b)}合計 ${N}，增長率 = (${N} − ${B}) ÷ ${B} = ${pct(g)}。`, P())
  },
)

const growthamount = cycle(
  (rng) => {
    const s = growthSet(rng)
    if (!s) return null
    const c = ctx(rng)
    const [a, b] = years(rng, 2)
    const i = s.topI
    return {
      question: stem(`${c.who}${Y(b)}${c.what}及按年增長率`, table([c.g, `${Y(b)}（${c.u}）`, '按年增長率'], c.L.map((l, j) => [l, s.next[j], pct(s.rates[j])])), `與${Y(a)}相比，哪一${c.one}的增加量最大？`),
      ...pickOne(c.L, i),
      explanation: `增加量 = 本年數值 − 本年數值 ÷ (1 + 增長率)。各項增加量（${c.u}）：${each(c.L, s.inc)}，以${c.L[i]}最大（${s.next[i]} − ${s.next[i]} ÷ ${fmt(1 + s.rates[i] / 100)} = ${s.inc[i]}）。${c.L[s.topR]}增長率最高，但只增加${s.inc[s.topR]}${c.u}。`,
    }
  },
  (rng) => {
    const c = ctx(rng)
    const [, b] = years(rng, 2)
    const bases = rng.sample([80, 120, 160, 200, 240, 300, 400, 500], 4)
    const rates = rng.sample([10, 20, 25, 50, 60, -20, -25], 4)
    const next = bases.map((x, i) => grow(x, rates[i]))
    const i = rng.int(0, 3)
    if (rates[i] < 0 || !next.every(isInt)) return null
    const inc = next[i] - bases[i]
    return num(rng,
      stem(`${c.who}${Y(b)}${c.what}及按年變動率`, table([c.g, `${Y(b)}（${c.u}）`, '按年變動率'], c.L.map((l, j) => [l, next[j], pct(rates[j])])), `與上一年相比，${c.L[i]}的${c.what}增加了多少？`),
      inc, [(next[i] * rates[i]) / 100, (next[i] * rates[i]) / (100 - rates[i])],
      `先還原上一年數值：${next[i]} ÷ (1 + ${pct(rates[i])}) = ${bases[i]}，增加量 = ${next[i]} − ${bases[i]} = ${inc}${c.u}。直接用 ${next[i]} × ${pct(rates[i])} 會把基數弄錯。`, I(c.u))
  },
  (rng) => {
    const c = ctx(rng)
    const ys = years(rng, 5)
    const rates = rng.sample([5, 10, 15, 20, 25, 30, 40], 4)
    const v = [rng.pick([200, 400])]
    for (const r of rates) v.push(grow(v[v.length - 1], r))
    if (!v.every(isInt)) return null
    const inc = rates.map((_, i) => v[i + 1] - v[i])
    const i = argmax(inc)
    const j = argmax(rates)
    if (i < 0 || i === j) return null
    const L = ys.slice(1).map(Y)
    return {
      question: stem(`${c.who}歷年${c.what}`, table(['年份', `${c.what}（${c.u}）`], ys.map((y, k) => [Y(y), v[k]]), 'line'), '與上一年相比，哪一年的增加量最大？'),
      ...pickOne(L, i),
      explanation: `增加量是本年與上一年數值之差。${L[0]}至${L[3]}依次增加${inc.join('、')}${c.u}，以${L[i]}最多。${L[j]}的增長率最高（${pct(rates[j])}），但增加量只有${inc[j]}${c.u}。`,
    }
  },
)

const share = cycle(
  (rng) => {
    const c = rng.pick(BUDGET)
    const T = rng.pick([200, 400, 500, 800])
    const p = split(rng, 100, 5, 5, 5)
    if (p[0] === p[1]) return null
    const v = p.map((x) => (x * T) / 100)
    const [i, j] = rng.sample(range(5), 2)
    const ans = p[i] + p[j]
    return num(rng,
      stem(`${c.who}${c.what}分佈`, table([c.g, `金額（${c.u}）`], c.L.map((l, k) => [l, v[k]]), 'bar'), `「${c.L[i]}」與「${c.L[j]}」兩項合計佔總額的百分之幾？`),
      ans, [(ans / (100 - ans)) * 100, ans / 2, (ans / (100 - Math.min(...p))) * 100],
      `總額 = ${plus(v)} = ${T}${c.u}。兩項合計 ${v[i] + v[j]}，所佔比重 = ${v[i] + v[j]} ÷ ${T} = ${pct(ans)}。`, P({ max: 95, step: 5, gap: 2 }))
  },
  (rng) => {
    // Given one amount and a pie, find another amount.
    const c = rng.pick(BUDGET)
    const p = split(rng, 100, 5, 5, 10)
    const [i, j] = rng.sample(range(5), 2)
    if (p[i] === p[j]) return null
    const k = rng.int(2, 12)
    const T = 100 * k
    const ans = p[j] * k
    return num(rng,
      stem(`${c.who}${c.what}的組成`, table([c.g, '比重（%）'], c.L.map((l, m) => [l, p[m]]), 'pie'), `已知「${c.L[i]}」的金額為${p[i] * k}${c.u}，「${c.L[j]}」的金額是多少？`),
      ans, [(p[i] * k * p[j]) / 100, p[i] * k + (p[j] - p[i]), (p[i] * k * p[i]) / p[j], Math.abs(p[i] - p[j]) * k],
      `先由已知項目還原總額：${p[i] * k} ÷ ${pct(p[i])} = ${T}${c.u}。再求「${c.L[j]}」：${T} × ${pct(p[j])} = ${ans}${c.u}。`, I(c.u))
  },
  (rng) => {
    // Share after one item changes.
    const c = rng.pick(BUDGET)
    const L = c.L.slice(0, 4)
    const T = rng.pick([200, 300, 400, 600])
    const v = split(rng, T, 4, 20, 40)
    const i = rng.int(0, 3)
    const add = rng.pick([40, 60, 80, 100, 120, 200])
    const ans = ((v[i] + add) / (T + add)) * 100
    const naive = ((v[i] + add) / T) * 100
    if (!clean(ans) || naive - ans < 2) return null
    return num(rng,
      stem(`${c.who}${c.what}分佈`, table([c.g, `金額（${c.u}）`], L.map((l, k) => [l, v[k]]), 'bar'), `若「${L[i]}」增加${add}${c.u}，其餘各項不變，則「${L[i]}」佔新總額的百分之幾？`),
      ans, [naive, (v[i] / T) * 100, (v[i] / (T + add)) * 100],
      `單項增加時總額亦隨之改變。新總額 = ${T} + ${add} = ${T + add}，所佔比重 = (${v[i]} + ${add}) ÷ ${T + add} = ${pct(ans)}。若仍以原總額 ${T} 作分母，會誤得${approx(naive)}%。`, P({ max: 95 }))
  },
)

const WCTX = [
  { who: '某培訓機構', g: '班別', L: named('班'), n: '學員人數', nu: '人', v: '平均分', vu: '分', lo: 60, hi: 90, all: '全體學員的平均分' },
  { who: '某機構', g: '部門', L: named('部門'), n: '員工數目', nu: '人', v: '平均月薪', vu: '千元', lo: 15, hi: 40, all: '全體員工的平均月薪' },
  { who: '某服務中心', g: '櫃枱', L: named('櫃枱'), n: '個案數目', nu: '宗', v: '平均處理時間', vu: '分鐘', lo: 8, hi: 30, all: '全部個案的平均處理時間' },
  { who: '某市', g: '區域', L: named('區'), n: '住戶數目', nu: '千戶', v: '平均每月開支', vu: '千元', lo: 12, hi: 35, all: '全部住戶的平均每月開支' },
  { who: '某商店', g: '貨品', L: named('貨品'), n: '售出數量', nu: '件', v: '單價', vu: '元', lo: 20, hi: 80, all: '平均每件貨品的售價' },
]

const weighted = cycle(
  (rng) => {
    const c = rng.pick(WCTX)
    const n = rng.sample([10, 20, 30, 40, 50, 60], 3)
    const v = rng.sample(range(c.hi - c.lo + 1).map((x) => x + c.lo), 3)
    const tot = sum(n.map((x, i) => x * v[i]))
    const ans = tot / sum(n)
    const avg = sum(v) / 3
    if (!clean(ans) || Math.abs(ans - avg) < 1.5) return null
    return num(rng,
      stem(`${c.who}的統計資料`, table([c.g, `${c.n}（${c.nu}）`, `${c.v}（${c.vu}）`], n.map((x, i) => [c.L[i], x, v[i]])), `${c.all}是多少？`),
      ans, [avg, (Math.max(...v) + Math.min(...v)) / 2],
      `各組規模不同，須用加權平均。加權總和 = ${n.map((x, i) => `${x}×${v[i]}`).join(' + ')} = ${tot}，再除以總數 ${sum(n)}，得 ${fmt(ans)}${c.vu}。把三個數值直接平均會誤得${approx(avg)}。`, { unit: c.vu, step: 1, gap: 1 })
  },
  (rng) => {
    // Missing group mean.
    const c = rng.pick(WCTX)
    const n = rng.sample([10, 20, 30, 40, 50], 3)
    const v = rng.sample(range(c.hi - c.lo + 1).map((x) => x + c.lo), 3)
    const tot = sum(n.map((x, i) => x * v[i]))
    const m = tot / sum(n)
    const naive = 3 * m - v[0] - v[1]
    if (!clean(m) || Math.abs(naive - v[2]) < 2) return null
    const known = n[0] * v[0] + n[1] * v[1]
    return num(rng,
      stem(`${c.who}的統計資料`, table([c.g, `${c.n}（${c.nu}）`, `${c.v}（${c.vu}）`], n.map((x, i) => [c.L[i], x, i === 2 ? '？' : v[i]])), `已知${c.all}為${fmt(m)}${c.vu}，表中「？」應是多少？`),
      v[2], [naive, m],
      `加權總和 = ${fmt(m)} × ${sum(n)} = ${tot}。減去已知兩組的 ${known}，餘 ${tot - known}，再除以 ${n[2]} 得 ${v[2]}${c.vu}。`, { unit: c.vu, step: 2, gap: 1.5 })
  },
  (rng) => {
    // Weighted score ranking.
    const w = rng.pick([[50, 30, 20], [60, 30, 10], [40, 40, 20], [50, 20, 30], [20, 50, 30], [30, 20, 50]])
    const L = named('考生')
    const s = L.map(() => w.map(() => rng.int(12, 19) * 5))
    const sc = s.map((r) => sum(r.map((x, i) => x * w[i])) / 100)
    const raw = s.map(sum)
    const i = argmax(sc)
    const j = argmax(raw)
    if (i < 0 || j < 0 || i === j) return null
    return {
      question: stem('某開考四名考生的各項成績', table(['考生', `筆試（佔${w[0]}%）`, `面試（佔${w[1]}%）`, `履歷（佔${w[2]}%）`], L.map((l, k) => [l, ...s[k]])), '總成績按各項比重加權計算，哪一名考生的總成績最高？'),
      ...pickOne(L, i),
      explanation: `總成績 = 各項分數 × 比重之和。計算結果（分）：${each(L, sc)}，以${L[i]}最高。${L[j]}的三項總和最高，但加權後只有${fmt(sc[j])}分。`,
    }
  },
)

const baseperiod = cycle(
  (rng) => {
    const c = ctx(rng)
    const [a, b] = years(rng, 2)
    const bases = rng.sample([80, 120, 160, 200, 240, 300, 360, 400], 4)
    const rates = rng.sample([20, 25, 50, 60, -20, -25, -40, 150], 4)
    const next = bases.map((x, i) => grow(x, rates[i]))
    const i = rng.int(0, 3)
    const r = rates[i]
    if (!next.every(isInt)) return null
    const naive = (next[i] * (100 - r)) / 100
    return num(rng,
      stem(`${c.who}${Y(b)}${c.what}及按年變動率`, table([c.g, `${Y(b)}（${c.u}）`, '按年變動率'], c.L.map((l, j) => [l, next[j], pct(rates[j])])), `${Y(a)}${c.L[i]}的${c.what}是多少？`),
      bases[i], [naive, grow(next[i], r)],
      `基期數值 = 現期數值 ÷ (1 + 變動率) = ${next[i]} ÷ ${fmt(1 + r / 100)} = ${bases[i]}${c.u}。變動率以${Y(a)}為基數，不能直接在${Y(b)}數值上加減${pct(Math.abs(r))}。`, I(c.u, { min: 10 }))
  },
  (rng) => {
    const c = ctx(rng, 3)
    const [a, b] = years(rng, 2)
    const bases = rng.sample([80, 100, 120, 160, 200, 240, 300], 3)
    const rates = rng.sample([10, 20, 25, 50, -20, -25], 3)
    const next = bases.map((x, i) => grow(x, rates[i]))
    if (!next.every(isInt)) return null
    const naive = sum(next.map((x, i) => (x * (100 - rates[i])) / 100))
    const B = sum(bases)
    if (Math.abs(naive - B) < 5) return null
    return num(rng,
      stem(`${c.who}${Y(b)}${c.what}及按年變動率`, table([c.g, `${Y(b)}（${c.u}）`, '按年變動率'], c.L.map((l, j) => [l, next[j], pct(rates[j])])), `${Y(a)}這三${c.one}的${c.what}合計是多少？`),
      B, [naive, sum(next)],
      `須逐項以「現期 ÷ (1 + 變動率)」還原基期數值，分別為${bases.join('、')}，合計 ${B}${c.u}。`, I(c.u))
  },
  (rng) => {
    // Two steps back.
    const c = ctx(rng)
    const ys = years(rng, 3)
    const base = rng.pick([200, 400, 500, 800])
    const [r1, r2_] = rng.sample([10, 20, 25, 50, -10, -20], 2)
    const mid = grow(base, r1)
    const end = grow(mid, r2_)
    const naive = (end * (100 - r1 - r2_)) / 100
    if (!isInt(end) || Math.abs(naive - base) < 4 || end === base) return null
    return num(rng,
      stem(`${c.who}${c.what}資料`, table(['年份', `${c.what}（${c.u}）`, '按年變動率'], [[Y(ys[0]), '？', '—'], [Y(ys[1]), '—', pct(r1)], [Y(ys[2]), end, pct(r2_)]]), `表中「？」即${Y(ys[0])}的數值，應是多少？`),
      base, [naive, mid, end / (1 + (r1 + r2_) / 100)],
      `逐年倒推：${Y(ys[1])} = ${end} ÷ ${fmt(1 + r2_ / 100)} = ${mid}；${Y(ys[0])} = ${mid} ÷ ${fmt(1 + r1 / 100)} = ${base}${c.u}。`, I(c.u, { gap: 3 }))
  },
)

const percapita = cycle(
  (rng) => {
    const [what, u, per] = rng.pick([['醫療開支', '百萬元', '人均醫療開支'], ['教育開支', '百萬元', '人均教育開支'], ['文化開支', '百萬元', '人均文化開支']])
    const L = named('區')
    const pop = rng.sample([2, 4, 5, 8, 10, 20], 4)
    const pc = rng.sample([300, 400, 500, 600, 800, 1000, 1200, 1500], 4)
    const tot = pop.map((p, i) => (p * pc[i]) / 100)
    const i = argmax(pc)
    const j = argmax(tot)
    if (j < 0 || i === j) return null
    return {
      question: stem(`某市四區的人口及${what}`, table(['區域', '人口（萬人）', `${what}（${u}）`], L.map((l, k) => [l, pop[k], tot[k]])), `哪一區的${per}最高？`),
      ...pickOne(L, i),
      explanation: `人均 = 總開支 ÷ 人口，1百萬元 ÷ 1萬人 = 每人100元。各區人均（元）：${each(L, pc)}，以${L[i]}最高。${L[j]}總開支最多，但人口較多，人均只有${pc[j]}元。`,
    }
  },
  (rng) => {
    const [what, per] = rng.pick([['總收入', '人均收入'], ['總消費', '人均消費'], ['稅收總額', '人均稅收']])
    const ys = years(rng, 3)
    const pop = [rng.pick([10, 20, 40])]
    const g = rng.pick([10, 20, 25, 50])
    const h = rng.pick([10, 20, 25, -10, -20, 5])
    const pc0 = rng.pick([20, 40, 50])
    const pop2 = grow(pop[0], g)
    const pc2 = grow(pc0, h)
    const t0 = pop[0] * pc0
    const t2 = r2(pop2 * pc2)
    const tg = ((t2 - t0) / t0) * 100
    if (!clean(t2) || !clean(tg) || Math.abs(tg - g - h) < 1.5) return null
    const pop1 = r2((pop[0] + pop2) / 2)
    const t1 = Math.round((t0 + t2) / 2)
    return num(rng,
      stem(`某市的人口及${what}`, table(['年份', '人口（萬人）', `${what}（億元）`], [[Y(ys[0]), pop[0], t0], [Y(ys[1]), fmt(pop1), t1], [Y(ys[2]), fmt(pop2), fmt(t2)]]), `${Y(ys[2])}${per}與${Y(ys[0])}相比的變動率是多少？`),
      h, [tg - g, tg, g],
      `人均 = 總額 ÷ 人口。${Y(ys[0])}為 ${t0} ÷ ${pop[0]} = ${pc0} 萬元，${Y(ys[2])}為 ${fmt(t2)} ÷ ${fmt(pop2)} = ${fmt(pc2)} 萬元，變動率 = ${pct(h)}。把總額變動率 ${pct(tg)} 直接減去人口增長率 ${pct(g)} 並不準確。`, P({ min: -60 }))
  },
  (rng) => {
    const L = named('部門')
    const n = rng.sample([5, 8, 10, 12, 15, 20, 25], 4)
    const pc = rng.sample([12, 15, 16, 18, 20, 24, 25, 30], 4)
    const tot = n.map((x, i) => x * pc[i])
    const ans = sum(tot) / sum(n)
    const avg = sum(pc) / 4
    if (!clean(ans) || Math.abs(ans - avg) < 0.8) return null
    const what = rng.pick(['處理文件', '掃描檔案', '發出證明'])
    return num(rng,
      stem(`某機構各部門本月${what}的情況`, table(['部門', '人手（人）', `${what}（件）`], L.map((l, k) => [l, n[k], tot[k]])), `四個部門整體計算，平均每人${what}多少件？`),
      ans, [avg, sum(tot) / 4 / 10],
      `整體人均應以總件數除以總人數：${sum(tot)} ÷ ${sum(n)} = ${fmt(ans)}件。把各部門的人均數直接平均會得到${approx(avg)}件，忽略了各部門人數不同。`, { unit: '件', step: 1, gap: 0.6 })
  },
)

const cumulative = cycle(
  (rng) => {
    const c = ctx(rng)
    const inc = rng.sample([30, 40, 50, 60, 70, 80, 90, 110, 120], 6)
    const cum = inc.map((_, i) => sum(inc.slice(0, i + 1)))
    const i = argmax(inc.slice(1, 5)) + 1
    const L = MONTHS.slice(1, 5)
    return {
      question: stem(`${c.who}由1月起累計的${c.what}`, table(['截至', `累計（${c.u}）`], cum.map((v, k) => [`${MONTHS[k]}底`, v]), 'line'), `在下列月份中，哪一個月的單月${c.what}最多？`),
      ...pickOne(L, i - 1),
      explanation: `單月數值 = 本月底累計 − 上月底累計。2月至5月依次為${inc.slice(1, 5).join('、')}${c.u}，以${MONTHS[i]}最多（${cum[i]} − ${cum[i - 1]} = ${inc[i]}）。累計圖中線段越陡，該月數值越大。`,
    }
  },
  (rng) => {
    const c = ctx(rng)
    const inc = range(6).map(() => rng.int(4, 16) * 10)
    const cum = inc.map((_, i) => sum(inc.slice(0, i + 1)))
    const q1 = cum[2]
    const q2 = cum[5] - cum[2]
    const g = ((q2 - q1) / q1) * 100
    if (!clean(g) || g === 0) return null
    return num(rng,
      stem(`${c.who}上半年累計的${c.what}`, table(['截至', `累計（${c.u}）`], cum.map((v, k) => [`${MONTHS[k]}底`, v]), 'line'), `第二季（4月至6月）的${c.what}與第一季相比，變動率是多少？`),
      g, [(q2 / cum[5]) * 100, ((q2 - q1) / q2) * 100, (q2 / q1) * 100],
      `第一季 = 3月底累計 ${q1}；第二季 = ${cum[5]} − ${q1} = ${q2}。變動率 = (${q2} − ${q1}) ÷ ${q1} = ${pct(g)}。`, P({ min: -80, step: 5, gap: 3 }))
  },
  (rng) => {
    const c = ctx(rng)
    const inc = range(6).map(() => rng.int(3, 15) * 10)
    const cum = inc.map((_, i) => sum(inc.slice(0, i + 1)))
    const k = rng.int(2, 4)
    const T = cum[k - 1] + rng.int(1, inc[k] - 1)
    const t = Math.round(T / 5) * 5
    if (t <= cum[k - 1] || t >= cum[k]) return null
    const start = rng.int(Math.max(0, k - 3), Math.min(2, k))
    const L = MONTHS.slice(start, start + 4)
    return {
      question: stem(`${c.who}上半年各月${c.what}`, table(['月份', `${c.what}（${c.u}）`], inc.map((v, m) => [MONTHS[m], v]), 'bar'), `由1月起累計，${c.what}在哪一個月首次超過${t}${c.u}？`),
      ...pickOne(L, k - start),
      explanation: `逐月累加，各月底累計依次為${cum.slice(0, k + 1).join('、')}。${MONTHS[k - 1]}底為${cum[k - 1]}，尚未超過${t}；${MONTHS[k]}底達${cum[k]}，首次超過。`,
    }
  },
)

const RCTX = [
  { who: '某機構', what: '網上申請比率', g: '服務', L: named('服務') },
  { who: '某市', what: '疫苗接種率', g: '區域', L: named('區') },
  { who: '某培訓中心', what: '合格率', g: '課程', L: named('課程') },
  { who: '某酒店集團', what: '入住率', g: '酒店', L: named('酒店') },
  { who: '某市', what: '廢物回收率', g: '區域', L: named('區') },
]
const pp = (n) => `${signed(n)}個百分點`

const points = cycle(
  (rng) => {
    const c = rng.pick(RCTX)
    const [a, b] = years(rng, 2)
    const base = rng.sample([10, 20, 25, 40, 50, 60], 4)
    const d = rng.sample([2, 3, 4, 5, 6, 8, 10], 4)
    const rel = d.map((x, i) => (x / base[i]) * 100)
    const i = argmax(d)
    const j = argmax(rel)
    if (j < 0 || i === j) return null
    return {
      question: stem(`${c.who}的${c.what}`, table([c.g, `${Y(a)}（%）`, `${Y(b)}（%）`], c.L.map((l, k) => [l, base[k], base[k] + d[k]]), 'bar'), `以百分點計算，哪一項的${c.what}上升最多？`),
      ...pickOne(c.L, i),
      explanation: `百分點變動是兩個百分率直接相減。各項上升的百分點：${each(c.L, d)}，以${c.L[i]}最多。${c.L[j]}的相對升幅最大（${approx(rel[j])}%），但只上升${d[j]}個百分點。`,
    }
  },
  (rng) => {
    const c = rng.pick(RCTX)
    const [a, b] = years(rng, 2)
    const base = rng.sample([20, 25, 40, 50, 80], 4)
    const rel = rng.sample([10, 20, 25, 30, 40, 50, -20, -10], 4)
    const next = base.map((x, i) => grow(x, rel[i]))
    const i = rng.int(0, 3)
    const d = r2(next[i] - base[i])
    if (rel[i] < 0 || !next.every((x) => clean(x) && x < 100)) return null
    return num(rng,
      stem(`${c.who}的${c.what}`, table([c.g, `${Y(a)}（%）`, `${Y(b)}（%）`], c.L.map((l, k) => [l, base[k], fmt(next[k])]), 'bar'), `${c.L[i]}的${c.what}由${Y(a)}至${Y(b)}相對上升了百分之幾（即相對變動率）？`),
      rel[i], [d, (d / next[i]) * 100],
      `兩個百分率相減得上升 ${pp(d)}。相對變動率還要除以原來的比率：${fmt(d)} ÷ ${base[i]} = ${pct(rel[i])}。`, P({ step: 5, gap: 2 }))
  },
  (rng) => {
    const [a, b] = years(rng, 2)
    const T0 = rng.pick([200, 400, 500, 800])
    const T1 = rng.pick([400, 500, 800, 1000])
    const s0 = rng.pick([10, 15, 20, 25, 30, 40])
    const s1 = s0 + rng.pick([-10, -5, 5, 10, 15])
    if (T0 === T1 || s1 <= 0) return null
    const v0 = (T0 * s0) / 100
    const v1 = (T1 * s1) / 100
    const g = ((v1 - v0) / v0) * 100
    if (!clean(g) || Math.abs(g - (s1 - s0)) < 3) return null
    const [x, y] = rng.pick([['申請總數', '網上申請'], ['受訪總數', '表示滿意'], ['報考總數', '合格'], ['個案總數', '如期完成']])
    const o0 = rng.pick([200, 300, 600])
    const o1 = o0 + 100
    const w0 = (o0 * rng.pick([20, 30, 40])) / 100
    const w1 = (o1 * rng.pick([25, 35, 45])) / 100
    return num(rng,
      stem('某機構兩類項目的統計', table(['項目及年份', x, y], [[`甲類 ${Y(a)}`, T0, v0], [`甲類 ${Y(b)}`, T1, v1], [`乙類 ${Y(a)}`, o0, w0], [`乙類 ${Y(b)}`, o1, w1]]), `甲類中「${y}」佔「${x}」的比率，由${Y(a)}至${Y(b)}變動了多少個百分點？`),
      s1 - s0, [g, (v1 - v0) / 10, -(s1 - s0)],
      `${Y(a)}比率 = ${v0} ÷ ${T0} = ${pct(s0)}，${Y(b)}比率 = ${v1} ÷ ${T1} = ${pct(s1)}，變動 ${pp(s1 - s0)}。${pct(g)} 是「${y}」數量本身的變動率。`, { show: pp, min: -100, max: 100, step: 5, gap: 2 })
  },
)

// Statement factory: each maker returns [trueText, falseText] or null.
function statements(rng, makers, findFalse = false) {
  const list = rng.shuffle(makers).map((m) => m()).filter(Boolean)
  if (list.length < 4) return null
  const [t, f] = findFalse ? [1, 0] : [0, 1]
  return { answer: list[0][t], wrong: list.slice(1, 4).map((m) => m[f]), why: list.slice(0, 4).map((m) => m[2]) }
}

const statement = cycle(
  (rng) => {
    const s = growthSet(rng)
    if (!s) return null
    const c = ctx(rng)
    const [a, b] = years(rng, 2)
    const L = c.L
    const B = sum(s.bases)
    const N = sum(s.next)
    const g = ((N - B) / B) * 100
    const k = rng.int(0, 3)
    const sh0 = (s.bases[k] / B) * 100
    const sh1 = (s.next[k] / N) * 100
    const thr = Math.round(g / 5) * 5 + (g % 5 > 2.5 ? -5 : 5)
    const topN = argmax(s.next)
    const other = (i) => rng.pick(range(4).filter((j) => j !== i))
    const up = sh1 > sh0
    const m = rng.int(0, 3)
    const thr2 = s.rates[m] + rng.pick([-5, 5])
    const makers = [
      () => [`${L[s.topR]}的增長率最高`, `${L[s.topI]}的增長率最高`, `增長率最高的是${L[s.topR]}（${pct(s.rates[s.topR])}）`],
      () => [`${L[s.topI]}的增加量最大`, `${L[s.topR]}的增加量最大`, `增加量最大的是${L[s.topI]}（${s.inc[s.topI]}${c.u}）`],
      () => (Math.abs(g - thr) < 1.5 || thr <= 0 ? null : [
        `四項合計的增長率${g > thr ? '高' : '低'}於${thr}%`, `四項合計的增長率${g > thr ? '低' : '高'}於${thr}%`, `合計增長率達${approx(g)}%`]),
      () => (Math.abs(sh1 - sh0) < 1 ? null : [
        `${L[k]}佔四項合計的比重${up ? '上升' : '下降'}`, `${L[k]}佔四項合計的比重${up ? '下降' : '上升'}`, `${L[k]}的增長率${up ? '高' : '低'}於合計增長率，故比重${up ? '上升' : '下降'}`]),
      () => [`${Y(b)}以${L[topN]}的數值最高`, `${Y(b)}以${L[other(topN)]}的數值最高`, `${Y(b)}數值最高的是${L[topN]}`],
      () => (thr2 <= 0 ? null : [
        `${L[m]}的增長率${s.rates[m] > thr2 ? '高' : '低'}於${thr2}%`, `${L[m]}的增長率${s.rates[m] > thr2 ? '低' : '高'}於${thr2}%`, `${L[m]}的增長率為${pct(s.rates[m])}`]),
    ]
    const findFalse = rng.next() < 0.4
    const r = statements(rng, makers, findFalse)
    if (!r) return null
    return {
      question: stem(`${c.who}${Y(a)}及${Y(b)}${c.what}`, table([c.g, `${Y(a)}（${c.u}）`, `${Y(b)}（${c.u}）`], L.map((l, j) => [l, s.bases[j], s.next[j]]), 'bar'), `根據圖中資料，下列哪一項說法${findFalse ? '錯誤' : '正確'}？`),
      answer: r.answer, wrong: r.wrong,
      explanation: `逐項核對：${r.why.join('；')}。因此「${r.answer.replace(/「/g, '『').replace(/」/g, '』')}」是${findFalse ? '錯誤' : '正確'}的說法。`,
    }
  },
  (rng) => {
    const c = ctx(rng)
    const ys = years(rng, 5)
    const v = [rng.int(10, 30) * 10]
    for (let i = 0; i < 4; i++) v.push(v[i] + rng.int(-4, 9) * 10)
    const inc = v.slice(1).map((x, i) => x - v[i])
    if (Math.min(...v) < 50 || inc.includes(0)) return null
    const avg = sum(v) / 5
    const above = v.filter((x) => x > avg).length
    const falls = inc.filter((x) => x < 0).length
    const ti = argmax(inc)
    const tv = argmax(v)
    const g = ((v[4] - v[0]) / v[0]) * 100
    const thr = Math.round(g / 10) * 10 + (g > Math.round(g / 10) * 10 ? -10 : 10)
    const k = rng.int(1, 4)
    const makers = [
      () => (v.some((x) => x === avg) ? null : [`有${above}年的數值高於五年平均數`, `有${above + (above > 2 ? -1 : 1)}年的數值高於五年平均數`, `五年平均數為${fmt(avg)}，高於平均的有${above}年`]),
      () => (falls === 0 ? [`期間每年都比上一年多`, `期間有1年比上一年少`, `各年均按年上升`] : [`期間有${falls}年比上一年少`, `期間有${falls + 1}年比上一年少`, `按年下跌共${falls}次`]),
      () => (ti < 0 || inc[ti] <= 0 ? null : [`${Y(ys[ti + 1])}的按年增加量最大`, `${Y(ys[((ti + 1) % 4) + 1])}的按年增加量最大`, `按年增加量最大的是${Y(ys[ti + 1])}（${inc[ti]}）`]),
      () => (tv < 0 ? null : [`${Y(ys[tv])}的數值為五年中最高`, `${Y(ys[(tv + 2) % 5])}的數值為五年中最高`, `最高點在${Y(ys[tv])}`]),
      () => (Math.abs(g - thr) < 4 || thr <= 0 ? null : [`${Y(ys[4])}比${Y(ys[0])}增長${g > thr ? '超過' : '不足'}${thr}%`, `${Y(ys[4])}比${Y(ys[0])}增長${g > thr ? '不足' : '超過'}${thr}%`, `首尾兩年間增長${approx(g)}%`]),
      () => (inc[k - 1] === 0 ? null : [`${Y(ys[k])}的數值比上一年${inc[k - 1] > 0 ? '多' : '少'}${Math.abs(inc[k - 1])}${c.u}`, `${Y(ys[k])}的數值比上一年${inc[k - 1] > 0 ? '多' : '少'}${Math.abs(inc[k - 1]) + 20}${c.u}`, `${Y(ys[k])}與上一年相差${Math.abs(inc[k - 1])}`]),
    ]
    const findFalse = rng.next() < 0.4
    const r = statements(rng, makers, findFalse)
    if (!r) return null
    return {
      question: stem(`${c.who}歷年${c.what}`, table(['年份', `${c.what}（${c.u}）`], ys.map((y, i) => [Y(y), v[i]]), 'line'), `根據圖中資料，下列哪一項說法${findFalse ? '錯誤' : '正確'}？`),
      answer: r.answer, wrong: r.wrong,
      explanation: `逐項核對：${r.why.join('；')}。因此「${r.answer.replace(/「/g, '『').replace(/」/g, '』')}」是${findFalse ? '錯誤' : '正確'}的說法。`,
    }
  },
  (rng) => {
    const c = rng.pick(BUDGET)
    const L = c.L.slice(0, 4)
    const p = split(rng, 100, 4, 5, 10)
    if (!distinct(p)) return null
    const T = rng.pick([400, 600, 800, 1200])
    const val = (i) => (p[i] * T) / 100
    const ord = range(4).sort((i, j) => p[j] - p[i])
    const [i, j, k, m] = ord
    const two = p[i] + p[j]
    const dbl = p[i] / p[m]
    const makers = [
      () => [`「${L[i]}」的金額為${val(i)}${c.u}`, `「${L[i]}」的金額為${val(i) + T / 20}${c.u}`, `「${L[i]}」為 ${T} × ${p[i]}% = ${val(i)}`],
      () => [`「${L[i]}」比「${L[m]}」多${val(i) - val(m)}${c.u}`, `「${L[i]}」比「${L[m]}」多${val(i) - val(m) + T / 10}${c.u}`, `「${L[i]}」與「${L[m]}」相差 ${p[i] - p[m]} 個百分點，即${val(i) - val(m)}`],
      () => (two === 50 ? null : [`最大兩項合計${two > 50 ? '超過' : '不足'}總額的一半`, `最大兩項合計${two > 50 ? '不足' : '超過'}總額的一半`, `最大兩項合計佔${two}%`]),
      () => (dbl === 2 ? null : [`「${L[i]}」${dbl > 2 ? '超過' : '不足'}「${L[m]}」的兩倍`, `「${L[i]}」${dbl > 2 ? '不足' : '超過'}「${L[m]}」的兩倍`, `「${L[i]}」是「${L[m]}」的${clean(dbl, 2) ? '' : '約'}${fmt(dbl)}倍`]),
      () => (p[k] + p[m] === p[i] ? null : [`最小兩項合計${p[k] + p[m] > p[i] ? '多' : '少'}於「${L[i]}」`, `最小兩項合計${p[k] + p[m] > p[i] ? '少' : '多'}於「${L[i]}」`, `最小兩項合計佔${p[k] + p[m]}%，「${L[i]}」佔${p[i]}%`]),
    ]
    const findFalse = rng.next() < 0.4
    const r = statements(rng, makers, findFalse)
    if (!r) return null
    return {
      question: stem(`${c.who}${c.what}的組成（總額${T}${c.u}）`, table([c.g, '比重（%）'], L.map((l, n) => [l, p[n]]), 'pie'), `根據圖中資料，下列哪一項說法${findFalse ? '錯誤' : '正確'}？`),
      answer: r.answer, wrong: r.wrong,
      explanation: `逐項核對：${r.why.join('；')}。因此「${r.answer.replace(/「/g, '『').replace(/」/g, '』')}」是${findFalse ? '錯誤' : '正確'}的說法。`,
    }
  },
)

const projection = cycle(
  (rng) => {
    const c = ctx(rng)
    const ys = years(rng, 4)
    const r = rng.pick([10, 20, 50])
    const v0 = rng.pick([200, 400, 500, 800, 1000])
    const v1 = grow(v0, r)
    const v2 = grow(v1, r)
    const v3 = grow(v2, r)
    const v4 = grow(v3, r)
    if (![v1, v2, v3, v4].every(isInt)) return null
    const lin = v2 + 2 * (v2 - v1)
    return num(rng,
      stem(`${c.who}${c.what}`, table(['年份', `${c.what}（${c.u}）`], [v0, v1, v2].map((v, i) => [Y(ys[i]), v]), 'line'), `若此後每年維持相同的按年增長率，${Y(ys[2] + 2)}的${c.what}預計是多少？`),
      v4, [lin, grow(v2, 2 * r), v3],
      `每年增長率為 ${pct(r)}，須按複式推算兩年：${v2} × ${fmt(1 + r / 100)} × ${fmt(1 + r / 100)} = ${v4}${c.u}。若每年只加上固定的 ${v2 - v1}，會誤得 ${lin}。`, I(c.u))
  },
  (rng) => {
    const c = ctx(rng)
    const ys = years(rng, 5)
    const v = [rng.int(20, 40) * 10]
    for (let i = 0; i < 4; i++) v.push(v[i] + rng.int(1, 8) * 10)
    const d = (v[4] - v[0]) / 4
    const h = rng.int(2, 4)
    const ans = v[4] + d * h
    if (!isInt(d)) return null
    return num(rng,
      stem(`${c.who}歷年${c.what}`, table(['年份', `${c.what}（${c.u}）`], ys.map((y, i) => [Y(y), v[i]]), 'line'), `若此後每年的增加量都等於${Y(ys[0])}至${Y(ys[4])}的年均增加量，${Y(ys[4] + h)}的${c.what}預計是多少？`),
      ans, [v[4] + ((v[4] - v[0]) / 5) * h, v[4] + (v[4] - v[3]) * h, v[4] + d * (h + 1), v[4] + d * (h - 1)],
      `${Y(ys[0])}至${Y(ys[4])}共有4個年度間隔，年均增加量 = (${v[4]} − ${v[0]}) ÷ 4 = ${d}。${h}年後 = ${v[4]} + ${d} × ${h} = ${ans}${c.u}。`, I(c.u))
  },
  (rng) => {
    // Catch-up.
    const [A, B] = rng.shuffle(['甲', '乙'])
    const ys = years(rng, 4)
    const da = rng.int(2, 5) * 5
    const db = da + rng.int(2, 5) * 5
    const n = rng.int(2, 5)
    const gap = (db - da) * n
    const b3 = rng.int(10, 30) * 10 + db * 3
    const a3 = b3 + gap
    const rows = ys.map((y, i) => [Y(y), a3 - da * (3 - i), b3 - db * (3 - i)])
    const y = ys[3] + n
    const [nm, what, u] = rng.pick([['線', '乘客量', '萬人次'], ['會', '會員人數', '千人'], ['店', '訂單量', '千宗']])
    const [X, Z] = [A + nm, B + nm]
    const opts = [y - 1, y + 1, y + 2, y - 2, y + 3].filter((x) => x > ys[3])
    const pick = rng.shuffle(opts.slice(0, 4))
    return {
      question: stem(`某機構${X}與${Z}的${what}`, table(['年份', `${X}（${u}）`, `${Z}（${u}）`], rows, 'line'), `若兩者每年各自維持固定的增加量，${Z}的${what}會在哪一年與${X}相等？`),
      answer: Y(y), wrong: pick.map(Y),
      explanation: `${X}每年增加${da}，${Z}每年增加${db}，差距每年收窄${db - da}。${Y(ys[3])}相差 ${a3} − ${b3} = ${gap}，需 ${gap} ÷ ${db - da} = ${n}年，即${Y(y)}兩者同為${a3 + da * n}。`,
    }
  },
)

const BCTX = [
  { who: '某培訓課程', u: '人', p: '每人學費', v: '每人材料費', q: '報讀人數' },
  { who: '某出版物', u: '本', p: '每本售價', v: '每本印刷費', q: '銷量' },
  { who: '某工作坊', u: '人', p: '每人收費', v: '每人耗材費', q: '參加人數' },
  { who: '某紀念品', u: '件', p: '每件售價', v: '每件製作費', q: '銷量' },
  { who: '某導賞團', u: '人', p: '每人團費', v: '每人保險及膳食', q: '參加人數' },
]

function beData(rng) {
  const m = rng.pick([20, 25, 40, 50, 60, 80, 100])
  const vc = rng.pick([20, 30, 40, 50, 60, 100])
  const n = rng.pick([40, 50, 60, 80, 100, 120, 150, 200])
  return { m, vc, p: m + vc, n, F: m * n }
}
const beTable = (c, d, extra = []) => table(['項目', '金額（元）'], [['固定成本', d.F], [c.p, d.p], [c.v, d.vc], ...extra])

const breakeven = cycle(
  (rng) => {
    const c = rng.pick(BCTX)
    const d = beData(rng)
    return num(rng,
      stem(`${c.who}的收支資料`, beTable(c, d), `${c.q}為多少時剛好收支平衡？`),
      d.n, [d.F / d.p, d.F / d.vc, d.F / (d.p + d.vc)],
      `每${c.u}可貢獻 ${d.p} − ${d.vc} = ${d.m}元來抵銷固定成本。收支平衡點 = ${d.F} ÷ ${d.m} = ${d.n}${c.u}。`, I(c.u, { min: 5 }))
  },
  (rng) => {
    const c = rng.pick(BCTX)
    const d = beData(rng)
    const extra = rng.pick([10, 20, 25, 30, 40])
    const target = extra * d.m
    return num(rng,
      stem(`${c.who}的收支資料`, beTable(c, d, [['目標盈餘', target]]), `要取得表中的目標盈餘，${c.q}須達到多少？`),
      d.n + extra, [d.n, (d.F + target) / d.p, d.n - extra],
      `所需數量 =（固定成本 + 目標盈餘）÷ 單位貢獻 = (${d.F} + ${target}) ÷ (${d.p} − ${d.vc}) = ${d.n + extra}${c.u}。`, I(c.u, { min: 5 }))
  },
  (rng) => {
    // Two plans with equal cost at n.
    const [lo, hi] = rng.pick([[10, 20], [20, 30], [15, 25], [20, 40], [30, 50], [25, 50]])
    const n = rng.pick([20, 30, 40, 50, 60, 80])
    const f2 = rng.pick([0, 200, 400, 500])
    const f1 = f2 + (hi - lo) * n
    const [what, u] = rng.pick([['翻譯服務', '千字'], ['租車服務', '小時'], ['場地租用', '小時'], ['數據服務', 'GB']])
    return num(rng,
      stem(`某機構比較兩個${what}收費方案`, table(['方案', '固定月費（元）', `每${u}收費（元）`], [['甲方案', f1, lo], ['乙方案', f2, hi]]), `每月使用多少${u}時，兩個方案的總費用相同？`),
      n, [f1 / (hi - lo), f1 / hi, (f1 - f2) / hi, (f1 - f2) / lo],
      `設用量為 x：${f1} + ${lo}x = ${f2} + ${hi}x。固定月費相差 ${f1 - f2}元，單價相差 ${hi - lo}元，x = ${f1 - f2} ÷ ${hi - lo} = ${n}${u}。`, I(u, { min: 5 }))
  },
  (rng) => {
    const c = rng.pick(BCTX)
    const d = beData(rng)
    const cut = rng.pick([5, 10, 20, 25, 30, 40])
    if (cut >= d.m) return null
    const n2 = d.F / (d.m - cut)
    if (!isInt(n2)) return null
    return num(rng,
      stem(`${c.who}的收支資料`, beTable(c, d), `若${c.p}下調${cut}元，其他條件不變，收支平衡所需的${c.q}會增加多少${c.u}？`),
      n2 - d.n, [n2, (d.n * cut) / d.p, d.F / (d.p - cut) - d.F / d.p],
      `原平衡點 = ${d.F} ÷ ${d.m} = ${d.n}。下調後單位貢獻為 ${d.m - cut}，新平衡點 = ${d.F} ÷ ${d.m - cut} = ${n2}，增加 ${n2 - d.n}${c.u}。`, I(c.u, { min: 2 }))
  },
)

const ratio = cycle(
  (rng) => {
    const [A, B, what] = rng.pick([['男', '女', '某機構各部門員工'], ['全職', '兼職', '某機構各部門員工'], ['本地', '外地', '某展覽各日入場者'], ['網上', '親臨', '某中心各項服務申請']])
    const L = what.includes('部門') ? named('部門', 3) : what.includes('展覽') ? ['週五', '週六', '週日'] : named('服務', 3)
    const u = what.includes('展覽') ? '百人' : what.includes('申請') ? '宗' : '人'
    const [x, y] = rng.pick([[2, 3], [3, 4], [3, 5], [4, 5], [5, 3], [5, 4], [4, 3], [5, 6], [3, 2]])
    const k = rng.int(6, 15)
    const a = split(rng, x * k, 3, 1, 3)
    const b = split(rng, y * k, 3, 1, 3)
    const ans = ratioStr(x, y)
    const cands = [ratioStr(y, x), ratioStr(a[0], b[0]), ratioStr(x, x + y), ratioStr(a[1], b[1]), ratioStr(x + 1, y), ratioStr(x, y + 1)]
    const wrong = [...new Set(cands)].filter((w) => w !== ans && w.split('：').every((t) => +t <= 12))
    return {
      question: stem(`${what}數目`, table(['組別', `${A}（${u}）`, `${B}（${u}）`], L.map((l, i) => [l, a[i], b[i]]), 'bar'), `三組合計，${A}與${B}的數目之比是多少？`),
      answer: ans, wrong,
      explanation: `先分別加總：${A} = ${plus(a)} = ${x * k}，${B} = ${plus(b)} = ${y * k}。${x * k}：${y * k} 同除以 ${k}，化簡為 ${ans}。`,
    }
  },
  (rng) => {
    const [x, y] = rng.pick([[3, 2], [5, 3], [4, 3], [3, 1], [5, 2], [7, 3]])
    const k = rng.int(4, 12)
    const [x2, y2] = rng.pick([[1, 1], [2, 1], [5, 4], [3, 2], [4, 3]])
    if (x2 / y2 >= x / y) return null
    const A = x * k
    const B = y * k
    const nb = (A * y2) / x2
    if (!isInt(nb)) return null
    const [S1, S2, who, u] = rng.pick([['男會員', '女會員', '某學會', '人'], ['全職員工', '兼職員工', '某機構', '人'], ['紙本申請', '電子申請', '某服務中心', '宗']])
    const ys = years(rng, 3)
    const rows = [[Y(ys[0]), A - 6, B - 8], [Y(ys[1]), A - 3, B - 5], [Y(ys[2]), A, B]]
    return num(rng,
      stem(`${who}的${S1}與${S2}數目`, table(['年份', `${S1}（${u}）`, `${S2}（${u}）`], rows, 'bar'), `若${S1}維持${Y(ys[2])}的數目不變，${S2}須增加多少${u}，才能使${S1}與${S2}之比變為 ${x2}：${y2}？`),
      nb - B, [nb, A - B, (B * x2) / y2 - B],
      `${S1}固定為 ${A}，要達到 ${x2}：${y2}，${S2}應為 ${x2 === y2 ? nb : `${A} × ${y2}/${x2} = ${nb}`}，須增加 ${nb} − ${B} = ${nb - B}${u}。`, I(u, { min: 1 }))
  },
  (rng) => {
    const [A, B, what, u] = rng.pick([['收入', '支出', '某機構', '萬元'], ['出口', '進口', '某地', '億元'], ['錄取', '落選', '某課程', '人'], ['日班', '夜班', '某車隊班次', '班']])
    const a = range(4).map(() => rng.int(8, 40) * 10)
    const b = range(4).map(() => rng.int(6, 30) * 10)
    const r = a.map((v, i) => v / b[i])
    const d = a.map((v, i) => v - b[i])
    const i = argmax(r)
    const j = argmax(d)
    const sorted = [...r].sort((p, q) => q - p)
    if (i < 0 || j < 0 || i === j || sorted[0] - sorted[1] < 0.15) return null
    return {
      question: stem(`${what}各季${A}與${B}`, table(['季度', `${A}（${u}）`, `${B}（${u}）`], QUARTERS.map((q, k) => [q, a[k], b[k]]), 'bar'), `哪一季的「${A} ÷ ${B}」比值最高？`),
      ...pickOne(QUARTERS, i),
      explanation: `比值 = ${A} ÷ ${B}，各季約為：${each(QUARTERS, r)}，以${QUARTERS[i]}最高。${QUARTERS[j]}的差額最大（${d[j]}），但比值約為${fmt(r[j])}。`,
    }
  },
)

const combined = cycle(
  (rng) => {
    const c = rng.pick(BUDGET)
    const ys = years(rng, 4)
    const tot = rng.sample([400, 500, 600, 800, 1000, 1200], 4).sort((a, b) => a - b)
    const p = split(rng, 100, 4, 5, 10)
    const i = rng.int(0, 3)
    const L = c.L.slice(0, 4)
    const val = (tot[3] * p[i]) / 100
    const block = `${table(['年份', `總額（${c.u}）`], ys.map((y, k) => [Y(y), tot[k]]), 'bar')}\n${Y(ys[3])}${c.what}的組成\n${table([c.g, '比重（%）'], L.map((l, k) => [l, p[k]]), 'pie')}`
    const j = (i + 1) % 4
    if (p[i] === p[j]) return null
    const diff = Math.abs(p[i] - p[j])
    const [hi, lo] = p[i] > p[j] ? [i, j] : [j, i]
    return num(rng,
      stem(`${c.who}歷年${c.what}總額`, block, `${Y(ys[3])}「${L[hi]}」比「${L[lo]}」多多少${c.u}？`),
      (tot[3] * diff) / 100, [val, (tot[2] * diff) / 100, (sum(tot) * diff) / 400, (tot[0] * diff) / 100],
      `由第一幅圖讀出${Y(ys[3])}總額為 ${tot[3]}，由第二幅圖得兩項相差 ${p[hi]}% − ${p[lo]}% = ${diff} 個百分點。差額 = ${tot[3]} × ${diff}% = ${(tot[3] * diff) / 100}${c.u}。`, I(c.u, { min: 5 }))
  },
  (rng) => {
    const c = rng.pick(BUDGET)
    const [a, b] = years(rng, 2)
    const L = c.L.slice(0, 4)
    const [t0, t1] = rng.pick([[400, 500], [500, 1000], [800, 1000], [400, 600], [500, 600], [200, 300], [1000, 1200]])
    const p0 = split(rng, 100, 4, 5, 10)
    const p1 = split(rng, 100, 4, 5, 10)
    const i = rng.int(0, 3)
    const v0 = (t0 * p0[i]) / 100
    const v1 = (t1 * p1[i]) / 100
    const g = ((v1 - v0) / v0) * 100
    if (!isInt(g) || g <= 0 || g > 100 || p0[i] === p1[i]) return null
    const block = `${table(['年份', `總額（${c.u}）`], [[Y(a), t0], [Y(b), t1]])}\n${c.what}各項所佔比重\n${table([c.g, `${Y(a)}（%）`, `${Y(b)}（%）`], L.map((l, k) => [l, p0[k], p1[k]]), 'bar')}`
    return num(rng,
      stem(`${c.who}${c.what}總額`, block, `「${L[i]}」的金額由${Y(a)}至${Y(b)}增長了百分之幾？`),
      g, [((t1 - t0) / t0) * 100, ((p1[i] - p0[i]) / p0[i]) * 100, p1[i] - p0[i], ((t1 - t0) / t0) * 100 + p1[i] - p0[i]],
      `金額 = 總額 × 比重。${Y(a)}：${t0} × ${p0[i]}% = ${v0}；${Y(b)}：${t1} × ${p1[i]}% = ${v1}。增長率 = (${v1} − ${v0}) ÷ ${v0} = ${pct(g)}。`, P({ step: 5, gap: 3 }))
  },
  (rng) => {
    const ms = months(rng, 4)
    const n = rng.sample([20, 25, 30, 40, 50, 60], 4)
    const avg = rng.sample([3, 4, 5, 6, 7, 8], 4)
    const tot = n.map((x, i) => x * avg[i])
    const i = argmax(tot)
    if (i < 0 || i === argmax(avg) || i === argmax(n)) return null
    const [who, A, au, B, bu, T] = rng.pick([
      ['某機構', '當值員工', '人', '人均加班', '小時', '總加班時數'],
      ['某診所', '應診醫生', '人', '人均診症量', '宗', '總診症量'],
      ['某車隊', '營運車輛', '輛', '每車平均行程', '次', '總行程次數'],
    ])
    const block = `${table(['月份', `${A}（${au}）`], ms.map((m, k) => [m, n[k]]), 'bar')}\n${who}各月${B}\n${table(['月份', `${B}（${bu}）`], ms.map((m, k) => [m, avg[k]]), 'line')}`
    return {
      question: stem(`${who}各月${A}數目`, block, `哪一個月的${T}最多？`),
      ...pickOne(ms, i),
      explanation: `${T} = ${A}數目 × 平均數。各月（${bu}）：${each(ms, tot)}，以${ms[i]}（${n[i]} × ${avg[i]} = ${tot[i]}）最多。只看其中一幅圖的最高點會選錯。`,
    }
  },
)

const compound = cycle(
  (rng) => {
    const c = ctx(rng)
    const ys = years(rng, 3)
    const [r1, r2_] = rng.pick([[10, 20], [20, 30], [50, 20], [20, 50], [25, 20], [10, 30], [30, 20], [10, 50], [40, 25], [60, 25], [25, 40], [50, 10]])
    const g = r2(((100 + r1) * (100 + r2_)) / 100 - 100)
    const first = rng.pick([5, 8, 12, 15])
    return num(rng,
      stem(`${c.who}${c.what}的按年變動率`, table(['年份', '按年變動率（%）'], [[Y(ys[0]), first], [Y(ys[1]), r1], [Y(ys[2]), r2_]], 'bar'), `與${Y(ys[0])}相比，${Y(ys[2])}的${c.what}累計變動了百分之幾？`),
      g, [r1 + r2_, (r1 + r2_) / 2, ((100 + first) * (100 + g)) / 100 - 100],
      `由${Y(ys[0])}到${Y(ys[2])}只經過${Y(ys[1])}和${Y(ys[2])}兩次變動，須連乘：${fmt(1 + r1 / 100)} × ${fmt(1 + r2_ / 100)} − 1 = ${pct(g)}。${Y(ys[0])}本身的變動率不應計入。`, P({ min: -50 }))
  },
  (rng) => {
    const c = ctx(rng)
    const ys = years(rng, 3)
    const [r, v0] = rng.pick([[10, 500], [20, 500], [30, 300], [50, 200], [10, 800], [20, 300], [40, 200], [50, 300], [20, 600], [30, 500], [-10, 500], [-20, 500]])
    const v1 = grow(v0, r)
    const v2 = grow(v1, r)
    const tot = r2((v2 / v0 - 1) * 100)
    return num(rng,
      stem(`${c.who}${c.what}`, table(['年份', `${c.what}（${c.u}）`], [v0, v1, v2].map((v, i) => [Y(ys[i]), v]), 'line'), '這段期間每年的按年變動率相同，該變動率是多少？'),
      r, [tot / 2, tot / 3, tot],
      `年均變動率按複式計算：(1 + r)² = ${v2} ÷ ${v0} = ${fmt(v2 / v0)}，得 r = ${pct(r)}，可用 ${v0} × ${fmt(1 + r / 100)} = ${v1} 驗證。把兩年總變動 ${pct(tot)} 除以 2 會有偏差。`, P({ min: -60, step: 3, gap: 0.5 }))
  },
  (rng) => {
    const c = ctx(rng)
    const ys = years(rng, 4)
    const v = [rng.pick([100, 200, 400])]
    const rs = rng.sample([-10, 10, 20, 25, 50], 3)
    for (const r of rs) v.push(grow(v[v.length - 1], r))
    const g = r2((v[3] / v[0] - 1) * 100)
    if (!v.every(isInt) || !clean(g) || Math.abs(g - sum(rs)) < 1) return null
    return num(rng,
      stem(`${c.who}歷年${c.what}`, table(['年份', `${c.what}（${c.u}）`], ys.map((y, i) => [Y(y), v[i]]), 'line'), `${Y(ys[3])}的${c.what}與${Y(ys[0])}相比，整體變動了百分之幾？`),
      g, [sum(rs), ((v[3] - v[0]) / v[3]) * 100, ((v[3] - v[1]) / v[1]) * 100],
      `整體變動率直接比較首尾兩年：(${v[3]} − ${v[0]}) ÷ ${v[0]} = ${pct(g)}。把各年變動率（${rs.map(pct).join('、')}）相加得 ${pct(sum(rs))}，忽略了基數逐年改變。`, P({ min: -60 }))
  },
)

const contribution = cycle(
  (rng) => {
    const c = ctx(rng)
    const [a, b] = years(rng, 2)
    const T = rng.pick([100, 200, 300, 400])
    const p = split(rng, 100, 4, 5, 10)
    const inc = p.map((x) => (x * T) / 100)
    const base = range(4).map(() => rng.int(10, 60) * 10)
    const i = rng.int(0, 3)
    const sh = ((base[i] + inc[i]) / (sum(base) + T)) * 100
    if (Math.abs(sh - p[i]) < 3) return null
    return num(rng,
      stem(`${c.who}${Y(a)}及${Y(b)}${c.what}`, table([c.g, `${Y(a)}（${c.u}）`, `${Y(b)}（${c.u}）`], c.L.map((l, k) => [l, base[k], base[k] + inc[k]])), `「${c.L[i]}」的增加量佔四項合計增加量的百分之幾？`),
      p[i], [sh, (inc[i] / base[i]) * 100, (base[i] / sum(base)) * 100],
      `合計增加量 = ${plus(inc)} = ${T}。${c.L[i]}增加 ${inc[i]}，佔 ${inc[i]} ÷ ${T} = ${pct(p[i])}。這與${c.L[i]}在${Y(b)}總量中的比重（${approx(sh)}%）不同。`, P({ max: 95, step: 5, gap: 3 }))
  },
  (rng) => {
    const c = ctx(rng, 4)
    const [a, b] = years(rng, 2)
    const T = rng.pick([400, 500, 800, 1000])
    const base = split(rng, T, 4, 20, 60)
    const i = rng.int(0, 3)
    const pull = rng.pick([3, 4, 5, 6, 8, 10])
    const inc = range(4).map((k) => (k === i ? (T * pull) / 100 : rng.int(1, 8) * 10))
    const own = (inc[i] / base[i]) * 100
    if (Math.abs(own - pull) < 3) return null
    return num(rng,
      stem(`${c.who}${Y(a)}及${Y(b)}${c.what}`, table([c.g, `${Y(a)}（${c.u}）`, `${Y(b)}（${c.u}）`], c.L.map((l, k) => [l, base[k], base[k] + inc[k]])), `「拉動增長」定義為某項的增加量 ÷ 上一年四項的總量 × 100%。「${c.L[i]}」拉動總量增長多少個百分點？`),
      pull, [(inc[i] / sum(inc)) * 100, (inc[i] / (T + sum(inc))) * 100, own],
      `按定義，分母是${Y(a)}的總量 ${T}：${inc[i]} ÷ ${T} = ${pct(pull)}，即拉動 ${pp(pull)}。`, { show: pp, step: 1, gap: 1, min: 1, max: 60 })
  },
)

const index = cycle(
  (rng) => {
    const ys = years(rng, 5)
    const what = rng.pick(['某市消費物價指數', '某市租金指數', '某行業生產指數', '某市零售業銷售指數'])
    const v = [100]
    for (let i = 0; i < 4; i++) v.push(v[i] + rng.pick([5, 10, 15, 20, 25]))
    const i = rng.int(1, 2)
    const j = rng.int(i + 1, 4)
    const g = ((v[j] - v[i]) / v[i]) * 100
    if (!clean(g) || Math.abs(g - (v[j] - v[i])) < 2) return null
    return num(rng,
      stem(`${what}（${Y(ys[0])} = 100）`, table(['年份', '指數'], ys.map((y, k) => [Y(y), v[k]]), 'line'), `按指數計算，${Y(ys[j])}比${Y(ys[i])}上升了百分之幾？`),
      g, [v[j] - v[i], v[j] - 100, ((v[j] - v[i]) / v[j]) * 100],
      `比較兩個非基年時，應以較早一年的指數為分母：(${v[j]} − ${v[i]}) ÷ ${v[i]} = ${pct(g)}。指數相差 ${v[j] - v[i]} 點並不等於上升 ${v[j] - v[i]}%。`, P())
  },
  (rng) => {
    const ys = years(rng, 4)
    const g = rng.pick([10, 20, 25, 50])
    const real = rng.pick([-20, -10, 0, 10, 20, -4, 4, 5])
    const nom = r2(((100 + g) * (100 + real)) / 100 - 100)
    const w0 = rng.pick([10, 20, 25])
    const w3 = grow(w0, nom)
    if (!clean(nom) || !clean(w3) || Math.abs(nom - g - real) < 0.8) return null
    const idx = [100, 100 + Math.round(g / 3), 100 + Math.round((2 * g) / 3), 100 + g]
    const w = [w0, Math.round(w0 + (w3 - w0) / 3), Math.round(w0 + ((w3 - w0) * 2) / 3), fmt(w3)]
    return num(rng,
      stem('某市平均月薪及物價指數', table(['年份', '平均月薪（千元）', '物價指數'], ys.map((y, k) => [Y(y), w[k], idx[k]])), `實質工資 = 名義工資 ÷ 物價指數 × 100。${Y(ys[3])}的實質工資與${Y(ys[0])}相比變動了百分之幾？`),
      real, [nom - g, nom, -g],
      `${Y(ys[3])}實質工資 = ${fmt(w3)} ÷ ${100 + g} × 100 = ${fmt(grow(w0, real))}千元，與${Y(ys[0])}的 ${w0}千元相比變動 ${pct(real)}。名義升幅 ${pct(nom)} 直接減去物價升幅只是近似值。`, P({ min: -60, step: 2, gap: 0.8 }))
  },
  (rng) => {
    const ys = years(rng, 4)
    const v = [100, ...rng.sample([110, 120, 125, 150, 160, 200], 3).sort((a, b) => a - b)]
    const i = rng.int(1, 2)
    const j = 3
    const ans = (v[j] / v[i]) * 100
    if (!clean(ans)) return null
    const what = rng.pick(['某市客運量指數', '某市出口指數', '某行業工資指數'])
    return num(rng,
      stem(`${what}（${Y(ys[0])} = 100）`, table(['年份', '指數'], ys.map((y, k) => [Y(y), v[k]]), 'line'), `若改以${Y(ys[i])}為基年（${Y(ys[i])} = 100），${Y(ys[j])}的指數應是多少？`),
      ans, [100 + v[j] - v[i], v[j], (v[i] / v[j]) * 100],
      `轉換基年 = 原指數 ÷ 新基年的原指數 × 100 = ${v[j]} ÷ ${v[i]} × 100 = ${fmt(ans)}。`, { step: 5, gap: 2, min: 10 })
  },
)

const balance = cycle(
  (rng) => {
    const [who, A, B, S, u] = rng.pick([['某基金', '收入', '支出', '盈餘', '萬元'], ['某地', '出口', '進口', '貿易順差', '億元'], ['某機構', '收入', '開支', '結餘', '萬元']])
    const ys = years(rng, 4)
    const b = range(4).map(() => rng.int(20, 60) * 10)
    const d = rng.sample([-60, -40, -30, -20, 20, 30, 50, 70, 80, 90], 4)
    const ans = sum(d)
    if (ans <= 0 || !d.some((x) => x < 0)) return null
    return num(rng,
      stem(`${who}歷年${A}與${B}`, table(['年份', `${A}（${u}）`, `${B}（${u}）`], ys.map((y, k) => [Y(y), b[k] + d[k], b[k]]), 'bar'), `這四年累計的${S}（${A}減${B}）是多少？`),
      ans, [sum(d.filter((x) => x > 0)), sum(d.map(Math.abs)), ans / 4],
      `逐年計算${A}減${B}：${d.map(paren).join(' + ')} = ${ans}${u}。出現負數的年份必須扣除。`, I(u, { min: -200, step: 10, gap: 10 }))
  },
  (rng) => {
    const ms = months(rng, 5)
    const start = rng.int(10, 30) * 10
    const inn = range(5).map(() => rng.int(5, 20) * 10)
    const out = range(5).map(() => rng.int(5, 22) * 10)
    let cur = start
    const bal = inn.map((x, i) => (cur += x - out[i]))
    if (Math.min(...bal) <= 0) return null
    const i = argmin(bal)
    if (i < 1) return null
    const L = ms.slice(1)
    return {
      question: stem(`某倉庫的貨物進出紀錄（${ms[0]}初庫存為${start}件）`, table(['月份', '入庫（件）', '出庫（件）'], ms.map((m, k) => [m, inn[k], out[k]])), '在下列月份中，哪一個月月底的庫存最低？'),
      ...pickOne(L, i - 1),
      explanation: `月底庫存 = 上月底庫存 + 入庫 − 出庫。由 ${start} 起逐月推算，依次為${bal.join('、')}件，故${ms[i]}底最低。`,
    }
  },
  (rng) => {
    const [a, b] = years(rng, 2)
    const d0 = rng.pick([40, 50, 80, 100, 200])
    const g = rng.pick([10, 20, 25, 50, -20, -25, 40])
    const d1 = grow(d0, g)
    const e0 = rng.pick([400, 500, 800])
    const e1 = e0 + rng.pick([50, 100, 200])
    const i0 = e0 + d0
    const i1 = e1 + d1
    const gi = ((i1 - i0) / i0) * 100
    const ge = ((e1 - e0) / e0) * 100
    return num(rng,
      stem('某機構的收入與開支', table(['年份', '收入（萬元）', '開支（萬元）'], [[Y(a), i0, e0], [Y(b), i1, e1]], 'bar'), `盈餘 = 收入 − 開支。${Y(b)}的盈餘與${Y(a)}相比變動了百分之幾？`),
      g, [gi - ge, gi, ((d1 - d0) / d1) * 100],
      `${Y(a)}盈餘 = ${i0} − ${e0} = ${d0}，${Y(b)}盈餘 = ${i1} − ${e1} = ${d1}。變動率 = (${d1} − ${d0}) ÷ ${d0} = ${pct(g)}。`, P({ min: -60, step: 5, gap: 3 }))
  },
)

const distribution = cycle(
  (rng) => {
    // Median from a frequency table.
    const [who, x, u, n, nu] = rng.pick([['某機構員工', '每月加班日數', '日', '人數', '人'], ['某區住戶', '每戶人數', '人', '戶數', '戶'], ['某批申請', '補交文件次數', '次', '申請數目', '宗']])
    const xs = [1, 2, 3, 4, 5]
    const f = xs.map(() => rng.int(2, 15))
    const N = sum(f)
    if (N % 2 === 0) return null
    const mid = (N + 1) / 2
    let acc = 0
    const med = xs.find((_, i) => (acc += f[i]) >= mid)
    const mode = argmax(f)
    const mean = sum(xs.map((v, i) => v * f[i])) / N
    if (mode < 0 || xs[mode] === med) return null
    const wrong = [xs[mode], 3, med + 1, med - 1, 5, 1].filter((v) => v >= 1 && v <= 5)
    return {
      question: stem(`${who}的${x}分佈`, table([`${x}（${u}）`, `${n}（${nu}）`], xs.map((v, i) => [v, f[i]]), 'bar'), `${x}的中位數是多少？`),
      answer: `${med}${u}`, wrong: wrong.map((v) => `${v}${u}`),
      explanation: `共有 ${N}${nu}，中位數是排序後第 ${mid} 個數值。由小至大累加次數，第 ${mid} 個落在 ${med}${u}。${xs[mode]}${u}是出現次數最多的眾數，平均數是${approx(mean)}${u}。`,
    }
  },
  (rng) => {
    const xs = [0, 1, 2, 3, 4]
    const N = rng.pick([20, 25, 40, 50])
    const f = split(rng, N, 5, 1, 1)
    const tot = sum(xs.map((v, i) => v * f[i]))
    const mean = tot / N
    if (!clean(mean) || Math.abs(mean - 2) < 0.2) return null
    const [who, x, u] = rng.pick([['某機構員工本季', '參加培訓次數', '次'], ['某批受訪者上月', '使用公共圖書館次數', '次'], ['某部門員工本月', '遲到次數', '次']])
    return num(rng,
      stem(`${who}${x}分佈`, table([`${x}（${u}）`, `人數（人）`], xs.map((v, i) => [v, f[i]]), 'bar'), `平均每人${x.replace('次數', '')}多少次？`),
      mean, [2, tot / (N - f[0])],
      `總次數 = ${xs.map((v, i) => `${v}×${f[i]}`).join(' + ')} = ${tot}，總人數 = ${N}（包括 0 次的人）。平均數 = ${tot} ÷ ${N} = ${fmt(mean)}次。`, { unit: '次', step: 0.2, gap: 0.2, max: 4 })
  },
  (rng) => {
    const L = ['40以下', '40–49', '50–59', '60–69', '70–79', '80或以上']
    const N = rng.pick([200, 250, 400, 500])
    const f = split(rng, N, 6, 10, 10)
    const k = rng.int(2, 4)
    const pass = sum(f.slice(k))
    const ans = (pass / N) * 100
    const cut = L[k].slice(0, 2)
    return num(rng,
      stem('某考試考生成績分佈', table(['分數', '人數（人）'], L.map((l, i) => [l, f[i]]), 'bar'), `若${cut}分或以上為合格，合格考生佔全體考生的百分之幾？`),
      ans, [100 - ans, (sum(f.slice(k + 1)) / N) * 100, (sum(f.slice(k - 1)) / N) * 100],
      `全體考生共 ${N}人，${cut}分或以上有 ${plus(f.slice(k))} = ${pass}人。合格率 = ${pass} ÷ ${N} = ${pct(ans)}。`, P({ max: 98, step: 4, gap: 2 }))
  },
)

const target = cycle(
  (rng) => {
    const c = ctx(rng)
    const v = range(3).map(() => rng.int(10, 30) * 10)
    const need = rng.int(15, 40) * 10
    const T = sum(v) + need
    const g = ((need - v[2]) / v[2]) * 100
    if (!clean(g) || g <= 0 || g > 100) return null
    return num(rng,
      stem(`${c.who}首三季${c.what}`, table(['季度', `${c.what}（${c.u}）`], v.map((x, i) => [QUARTERS[i], x]), 'bar'), `全年目標為${T}${c.u}。要剛好達標，第四季須比第三季增長百分之幾？`),
      g, [((need - v[2]) / need) * 100, (need / T) * 100, ((need - sum(v) / 3) / (sum(v) / 3)) * 100],
      `首三季合計 ${sum(v)}，第四季需要 ${T} − ${sum(v)} = ${need}。所需增長率 = (${need} − ${v[2]}) ÷ ${v[2]} = ${pct(g)}。`, P({ step: 5, gap: 3 }))
  },
  (rng) => {
    const c = ctx(rng)
    const k = rng.pick([3, 4])
    const v = range(k).map(() => rng.int(8, 20) * 10)
    const left = 12 - k
    const need = rng.int(12, 30) * 5
    const T = sum(v) + need * left
    return num(rng,
      stem(`${c.who}本年首${k}個月的${c.what}`, table(['月份', `${c.what}（${c.u}）`], v.map((x, i) => [MONTHS[i], x]), 'bar'), `全年目標為${T}${c.u}。餘下各月平均每月須達到多少才能剛好達標？`),
      need, [(T - sum(v)) / (left + 1), (T - sum(v)) / (left - 1), T / 12, sum(v) / k],
      `尚欠 ${T} − ${sum(v)} = ${T - sum(v)}，餘下 12 − ${k} = ${left} 個月，平均每月需要 ${T - sum(v)} ÷ ${left} = ${need}${c.u}。`, I(c.u, { step: 5, gap: 3 }))
  },
  (rng) => {
    const L = named('項目')
    const bud = rng.sample([200, 250, 400, 500, 800, 1000], 4)
    const r = rng.sample([40, 50, 60, 70, 75, 80, 90], 4)
    const used = bud.map((b, i) => (b * r[i]) / 100)
    const left = bud.map((b, i) => b - used[i])
    const i = argmax(left)
    const j = argmin(r)
    if (i < 0 || i === j || !used.every(isInt)) return null
    return {
      question: stem('某機構各項目的預算執行情況', table(['項目', '預算（萬元）', '已使用（萬元）'], L.map((l, k) => [l, bud[k], used[k]]), 'bar'), '哪一個項目尚未使用的預算金額最多？'),
      ...pickOne(L, i),
      explanation: `未使用金額 = 預算 − 已使用，各項（萬元）：${each(L, left)}，以${L[i]}最多。${L[j]}的執行率最低（${pct(r[j])}），但未使用金額只有${left[j]}萬元。`,
    }
  },
)

const derived = cycle(
  (rng) => {
    const [who, A, au, B, bu, T, tu] = rng.pick([
      ['某機構', '員工數目', '人', '人均培訓', '小時', '總培訓時數', '小時'],
      ['某巴士公司', '每日班次', '班', '平均每班載客', '人', '每日總載客量', '人'],
      ['某服務中心', '開放櫃枱', '個', '每個櫃枱平均處理', '宗', '總處理量', '宗'],
    ])
    const a = rng.sample([6, 8, 10, 12, 15, 16, 20], 4)
    const b = rng.sample([5, 6, 8, 9, 10, 12, 15], 4)
    const t = a.map((x, i) => x * b[i])
    const i = argmax(t)
    if (i < 0 || i === argmax(a) || i === argmax(b)) return null
    return {
      question: stem(`${who}各季營運資料`, table(['季度', `${A}（${au}）`, `${B}（${bu}）`], QUARTERS.map((q, k) => [q, a[k], b[k]])), `哪一季的${T}最多？`),
      ...pickOne(QUARTERS, i),
      explanation: `${T} = ${A} × 平均數。各季（${tu}）：${each(QUARTERS, t)}，以${QUARTERS[i]}（${a[i]} × ${b[i]} = ${t[i]}）最多。`,
    }
  },
  (rng) => {
    const [a, b] = years(rng, 2)
    const L = ['成人票', '優惠票']
    const p0 = [rng.pick([80, 100, 120, 150]), rng.pick([40, 50, 60])]
    const p1 = p0.map((p) => p + rng.pick([0, 10, 20]))
    const q0 = L.map(() => rng.int(2, 9) * 100)
    const q1 = L.map(() => rng.int(2, 9) * 100)
    const r0 = sum(p0.map((p, i) => p * q0[i])) / 10000
    const r1 = sum(p1.map((p, i) => p * q1[i])) / 10000
    const ans = r1 - r0
    if (ans <= 0 || p0.every((p, i) => p === p1[i])) return null
    const naive = sum(p0.map((p, i) => p * q1[i])) / 10000 - r0
    return num(rng,
      stem('某場館兩年的票價及售票量', table(['票種', `${a}票價（元）`, `${a}售出（張）`, `${b}票價（元）`, `${b}售出（張）`], L.map((l, i) => [l, p0[i], q0[i], p1[i], q1[i]])), `${Y(b)}的門票總收入比${Y(a)}增加了多少萬元？`),
      r2(ans), [naive, sum(p1.map((p, i) => (p - p0[i]) * q1[i])) / 10000],
      `總收入 = 各票種票價 × 售出量之和。${Y(a)}為 ${fmt(r0)}萬元，${Y(b)}為 ${fmt(r1)}萬元，增加 ${fmt(ans)}萬元。`, { unit: '萬元', step: 0.5, gap: 0.3, min: 0.1 })
  },
  (rng) => {
    const [g, h] = rng.pick([[20, -10], [25, -20], [50, -20], [10, 20], [-20, 50], [25, 20], [50, -10], [-10, 50], [20, 25], [60, -25]])
    const [a, b] = years(rng, 2)
    const L = named('產品', 3)
    const q = L.map(() => rng.int(2, 8) * 100)
    const p = L.map(() => rng.pick([20, 40, 60, 80]))
    const i = rng.int(0, 2)
    const q1 = q.map((x, k) => (k === i ? grow(x, g) : x + 100))
    const p1 = p.map((x, k) => (k === i ? grow(x, h) : x + 5))
    const ans = r2(((100 + g) * (100 + h)) / 100 - 100)
    return num(rng,
      stem('某公司各產品的銷量及單價', table(['產品', `${a}銷量（件）`, `${a}單價（元）`, `${b}銷量（件）`, `${b}單價（元）`], L.map((l, k) => [l, q[k], p[k], q1[k], fmt(p1[k])])), `${L[i]}的銷售收入由${Y(a)}至${Y(b)}變動了百分之幾？`),
      ans, [g + h, g, h],
      `銷售收入 = 銷量 × 單價。銷量變動 ${pct(g)}，單價變動 ${pct(h)}，收入變動 = ${fmt(1 + g / 100)} × ${fmt(1 + h / 100)} − 1 = ${pct(ans)}。`, P({ min: -60 }))
  },
)

const efficiency = cycle(
  (rng) => {
    const L = named('店')
    const rev = rng.sample([200, 400, 500, 800, 1000], 4)
    const m = rng.sample([10, 15, 20, 25, 30, 40], 4)
    const prof = rev.map((r, i) => (r * m[i]) / 100)
    const i = argmax(m)
    const j = argmax(prof)
    if (j < 0 || i === j) return null
    return {
      question: stem('某企業四間分店的收入與成本', table(['分店', '收入（萬元）', '成本（萬元）'], L.map((l, k) => [l, rev[k], rev[k] - prof[k]]), 'bar'), '利潤率 =（收入 − 成本）÷ 收入。哪一間分店的利潤率最高？'),
      ...pickOne(L, i),
      explanation: `四店利潤率：${each(L, m, pct)}，以${L[i]}最高。${L[j]}的利潤金額最大（${prof[j]}萬元），但利潤率為${pct(m[j])}。`,
    }
  },
  (rng) => {
    const L = named('部門', 3)
    const bud = rng.sample([100, 200, 300, 400, 500, 600], 3)
    const r = rng.sample([50, 60, 70, 75, 80, 90, 95], 3)
    const used = bud.map((b, i) => (b * r[i]) / 100)
    const ans = (sum(used) / sum(bud)) * 100
    const avg = sum(r) / 3
    if (!clean(ans) || Math.abs(ans - avg) < 1.5) return null
    return num(rng,
      stem('某機構三個部門的預算執行情況', table(['部門', '預算（萬元）', '實際開支（萬元）'], L.map((l, k) => [l, bud[k], used[k]])), '預算執行率 = 實際開支 ÷ 預算。三個部門整體的預算執行率是多少？'),
      ans, [avg, Math.max(...r), Math.min(...r)],
      `整體執行率 = 實際開支總和 ÷ 預算總和 = ${sum(used)} ÷ ${sum(bud)} = ${pct(ans)}。把三個執行率直接平均會誤得${approx(avg)}%。`, P({ max: 100, gap: 1.2 }))
  },
  (rng) => {
    const L = named('中心')
    const n = rng.sample([200, 250, 400, 500, 800], 4)
    const r = rng.sample([60, 70, 80, 90, 96, 75], 4)
    const done = n.map((x, i) => (x * r[i]) / 100)
    const i = rng.int(0, 3)
    const goal = rng.pick([80, 90, 100])
    if (goal <= r[i] || !done.every(isInt)) return null
    const ans = (n[i] * goal) / 100 - done[i]
    return num(rng,
      stem('某機構各中心的個案處理情況', table(['中心', '接獲（宗）', '已完成（宗）'], L.map((l, k) => [l, n[k], done[k]])), `在接獲數目不變下，${L[i]}還須多完成多少宗，完成率才能達到${goal}%？`),
      ans, [n[i] - done[i], (done[i] * (goal - r[i])) / 100, (n[i] * goal) / 100],
      `目標完成數 = ${n[i]} × ${goal}% = ${(n[i] * goal) / 100}宗，減去已完成的 ${done[i]}宗，尚欠 ${ans}宗。`, I('宗', { min: 1 }))
  },
)

const composition = cycle(
  (rng) => {
    const c = rng.pick(BUDGET)
    const L = c.L.slice(0, 4)
    const p = split(rng, 100, 4, 5, 10)
    const [i, j] = rng.sample(range(4), 2)
    const s = p[i] + p[j]
    return num(rng,
      stem(`${c.who}${c.what}的組成`, table([c.g, '比重（%）'], L.map((l, k) => [l, p[k]]), 'pie'), `在圓形圖中，「${L[i]}」與「${L[j]}」兩個扇形的圓心角合計是多少度？`),
      s * 3.6, [s * 1.8, s, p[i] * 3.6, (100 - s) * 3.6],
      `整個圓是 360°，每 1% 對應 3.6°。兩項合計 ${s}%，圓心角 = ${s}% × 360° = ${fmt(s * 3.6)}°。`, I('°', { step: 18, gap: 9, min: 9, max: 350 }))
  },
  (rng) => {
    const c = rng.pick(BUDGET)
    const L = c.L.slice(0, 4)
    const p = split(rng, 100, 4, 10, 10)
    const i = rng.int(0, 3)
    const T = rng.pick([200, 400, 500, 600])
    const v = (T * p[i]) / 100
    const goal = rng.pick([40, 50, 60])
    if (goal <= p[i]) return null
    const rest = T - v
    const newT = (rest * 100) / (100 - goal)
    const ans = newT - T
    if (!isInt(ans)) return null
    return num(rng,
      stem(`${c.who}${c.what}的組成（總額${T}${c.u}）`, table([c.g, '比重（%）'], L.map((l, k) => [l, p[k]]), 'pie'), `若其餘各項金額不變，只增加「${L[i]}」，須增加多少${c.u}才能令其比重升至${goal}%？`),
      ans, [(T * (goal - p[i])) / 100, newT - v, (rest * goal) / 100 - v],
      `其餘各項合計 ${rest}，調整後應佔 ${100 - goal}%，故新總額 = ${rest} ÷ ${100 - goal}% = ${newT}。須增加 ${newT} − ${T} = ${ans}${c.u}。`, I(c.u, { min: 5 }))
  },
  (rng) => {
    const [who, L, sub, u] = rng.pick([
      ['某市就業人口', ['服務業', '製造業', '建造業', '其他'], '酒店及餐飲', '千人'],
      ['某機構開支', ['人事', '設施', '活動', '其他'], '津貼', '萬元'],
      ['某展覽入場者', ['本地', '鄰近地區', '其他亞洲地區', '歐美'], '65歲或以上', '人'],
    ])
    const p = split(rng, 100, 4, 10, 10)
    const T = rng.pick([200, 400, 500, 800])
    const s = rng.pick([20, 25, 30, 40, 50])
    const part = (T * p[0]) / 100
    const ans = (part * s) / 100
    if (!isInt(ans)) return null
    return num(rng,
      stem(`${who}的組成（總數${T}${u}）`, table(['類別', '比重（%）'], L.map((l, k) => [l, p[k]]), 'pie'), `已知「${L[0]}」之中有${s}%屬於「${sub}」，這部分是多少${u}？`),
      ans, [(T * s) / 100, part, (T * (p[0] - s)) / 100, part - ans],
      `先求「${L[0]}」：${T} × ${p[0]}% = ${part}；再求其中的 ${s}%：${part} × ${s}% = ${ans}${u}。`, I(u, { min: 2 }))
  },
)

const allocation = cycle(
  (rng) => {
    const L = named('區', 3)
    const w = rng.sample([2, 3, 4, 5, 6, 7, 8], 3)
    const k = rng.int(3, 12) * 5
    const T = sum(w) * k
    const i = rng.int(0, 2)
    const [what, basis, bu] = rng.pick([['撥款', '人口', '萬人'], ['資助', '會員人數', '千人'], ['經費', '學生人數', '千人']])
    return num(rng,
      stem(`某機構各分區的${basis}`, table(['分區', `${basis}（${bu}）`], L.map((l, m) => [l, w[m]]), 'bar'), `現把${T}萬元${what}按${basis}比例分配給三區，${L[i]}可獲多少？`),
      w[i] * k, [T / 3, (T * w[i]) / (sum(w) - w[i]), (T * w[i]) / 10],
      `${basis}合計 ${sum(w)}${bu}，每 1${bu}分配 ${T} ÷ ${sum(w)} = ${k}萬元。${L[i]}可獲 ${w[i]} × ${k} = ${w[i] * k}萬元。`, I('萬元', { min: 5 }))
  },
  (rng) => {
    const L = named('部門', 3)
    const w = rng.sample([1, 2, 3, 4, 5, 6], 3)
    const fixed = rng.pick([20, 30, 50])
    const k = rng.pick([10, 15, 20, 25, 30])
    const T = fixed * 3 + sum(w) * k
    const i = argmax(w)
    const ans = fixed + w[i] * k
    return num(rng,
      stem('某機構各部門的人手', table(['部門', '人手（人）'], L.map((l, m) => [l, w[m] * 10])), `總預算${T}萬元的分配方法：每個部門先獲固定的${fixed}萬元，餘額再按人手比例分配。${L[i]}合共可獲多少？`),
      ans, [(T * w[i]) / sum(w), w[i] * k, ((T - fixed) * w[i]) / sum(w) + fixed],
      `扣除固定部分後餘額 = ${T} − ${fixed} × 3 = ${T - fixed * 3}。${L[i]}按比例分得 ${T - fixed * 3} × ${w[i] * 10}/${sum(w) * 10} = ${w[i] * k}，加回固定部分共 ${ans}萬元。`, I('萬元', { min: 5 }))
  },
  (rng) => {
    const L = named('組', 3)
    const v = L.map(() => rng.int(4, 16) * 5)
    const T = sum(v)
    if (T % 3) return null
    const i = argmax(v)
    if (i < 0) return null
    const avg = T / 3
    const j = argmin(v)
    if (j < 0) return null
    return num(rng,
      stem('某中心三個小組現有的待辦個案', table(['小組', '個案（宗）'], L.map((l, m) => [l, v[m]]), 'bar'), `若重新分配使三組的個案數目相同，${L[i]}須轉出多少宗？`),
      v[i] - avg, [v[i] - v[j], (v[i] - v[j]) / 2, avg - v[j]],
      `總數 ${T}宗，平均每組 ${avg}宗。${L[i]}須轉出 ${v[i]} − ${avg} = ${v[i] - avg}宗。`, I('宗', { min: 1, step: 5, gap: 2 }))
  },
)

const crosstab = cycle(
  (rng) => {
    const L = ['18–34歲', '35–54歲', '55歲或以上']
    const yes = L.map(() => rng.int(4, 20) * 10)
    const no = L.map(() => rng.int(4, 20) * 10)
    const i = rng.int(0, 2)
    const ans = (yes[i] / sum(yes)) * 100
    const within = (yes[i] / (yes[i] + no[i])) * 100
    if (!clean(ans) || Math.abs(ans - within) < 3) return null
    const [A, B, what] = rng.pick([['支持', '反對', '對某計劃的意見'], ['滿意', '不滿意', '對某服務的評價'], ['使用過', '未使用過', '使用某網上服務的情況']])
    return num(rng,
      stem(`某調查受訪者${what}（人）`, table(['年齡組別', A, B], L.map((l, k) => [l, yes[k], no[k]])), `在所有「${A}」的受訪者中，${L[i]}組別佔百分之幾？`),
      ans, [within, (yes[i] / (sum(yes) + sum(no))) * 100, ((yes[i] + no[i]) / (sum(yes) + sum(no))) * 100],
      `題目限定在「${A}」的受訪者之內，分母是該欄總和 ${sum(yes)}：${yes[i]} ÷ ${sum(yes)} = ${pct(ans)}。${approx(within)}% 則是${L[i]}組別內「${A}」的比率。`, P({ max: 95, step: 5, gap: 3 }))
  },
  (rng) => {
    const L = named('區', 3)
    const n = rng.sample([100, 200, 300, 400, 500], 3)
    const r = rng.sample([20, 30, 40, 50, 60, 70, 80], 3)
    const yes = n.map((x, i) => (x * r[i]) / 100)
    const ans = (sum(yes) / sum(n)) * 100
    const avg = sum(r) / 3
    if (!clean(ans) || Math.abs(ans - avg) < 2) return null
    const what = rng.pick(['贊成', '滿意', '有意參加'])
    return num(rng,
      stem(`某調查各區受訪人數及「${what}」比率`, table(['區域', '受訪人數（人）', `${what}比率（%）`], L.map((l, k) => [l, n[k], r[k]])), `三區合計，「${what}」的受訪者佔全體受訪者的百分之幾？`),
      ans, [avg, 100 - ans],
      `先還原各區人數：${yes.join('、')}，合計 ${sum(yes)}人。整體比率 = ${sum(yes)} ÷ ${sum(n)} = ${pct(ans)}，不能把三個比率直接平均。`, P({ max: 95 }))
  },
  (rng) => {
    const L = ['上午', '下午', '晚上']
    const a = L.map(() => rng.int(3, 12) * 10)
    const b = L.map(() => rng.int(3, 12) * 10)
    const c = L.map(() => rng.int(3, 12) * 10)
    const i = rng.int(0, 2)
    const row = a[i] + b[i] + c[i]
    const ans = (b[i] / row) * 100
    const col = (b[i] / sum(b)) * 100
    if (!clean(ans) || Math.abs(ans - col) < 3) return null
    return num(rng,
      stem('某體育館各時段入場人次', table(['時段', '泳池', '健身室', '球場'], L.map((l, k) => [l, a[k], b[k], c[k]])), `${L[i]}時段的入場人次中，健身室佔百分之幾？`),
      ans, [col, (b[i] / (sum(a) + sum(b) + sum(c))) * 100, (b[i] / (row - b[i])) * 100],
      `分母是${L[i]}時段的合計 ${row}：${b[i]} ÷ ${row} = ${pct(ans)}。若以健身室全日合計 ${sum(b)} 為分母，求的是另一個比率。`, P({ max: 100, step: 5, gap: 3, min: 1 }))
  },
)

const topics430 = {
  growthrate, growthamount, share, weighted, baseperiod, percapita, cumulative, points,
  statement, projection, breakeven, ratio, combined, compound, contribution, index,
  balance, distribution, target, derived, efficiency, composition, allocation, crosstab,
}

export const questions430 = generateBank({ examType: '430', category: 'chart', perTopic: 10, topics: topics430 })

// ---------- 260 generated topics ----------

const COLS = ['A', 'B', 'C', 'D']
const sheet = (rows) => table(['儲存格', ...COLS.slice(0, rows[0].length)], rows.map((r, i) => [i + 1, ...r]))
const N0 = (o = {}) => ({ d: 0, ...o })
const PEOPLE = ['陳先生', '李小姐', '黃先生', '張小姐', '何先生', '林小姐', '吳先生', '梁小姐']

const LEDGER = [
  { cap: '某部門本月開支紀錄', g: '類別', cats: ['文具', '交通', '印刷'], v: '金額', vals: [120, 150, 180, 200, 240, 250, 300, 350, 400, 450, 500] },
  { cap: '某中心本週收件紀錄', g: '渠道', cats: ['親臨', '郵寄', '網上'], v: '件數', vals: [8, 12, 15, 16, 20, 24, 25, 30, 35] },
  { cap: '某部門培訓出席紀錄', g: '單位', cats: ['人事處', '財務處', '總務處'], v: '時數', vals: [3, 4, 5, 6, 8, 9, 10, 12] },
  { cap: '某倉庫物料領用紀錄', g: '物料', cats: ['文件夾', '碳粉', '信紙'], v: '數量', vals: [4, 5, 6, 8, 10, 12, 15, 18] },
]

function ledger(rng) {
  const c = rng.pick(LEDGER)
  const [x, y, z] = rng.shuffle(c.cats)
  const k = rng.int(2, 3)
  const cats = rng.shuffle([...Array(k).fill(x), y, ...(k === 2 ? [y] : []), z])
  const vals = rng.sample(c.vals, 5)
  const rows = [['編號', c.g, c.v], ...cats.map((t, i) => [101 + i, t, vals[i]])]
  const hit = vals.filter((_, i) => cats[i] === x)
  return { c, x, y, cats, vals, hit, block: sheet(rows), cap: `${c.cap}（Excel 工作表）` }
}

const reference = [
  (rng) => {
    // Copy down with an absolute reference.
    const rate = rng.pick([5, 10, 20, 25])
    const v = rng.sample([200, 300, 400, 500, 600, 800, 1000, 1200], 4)
    const r = rng.int(3, 5)
    const ans = (v[r - 2] * rate) / 100
    const [what, lab] = rng.pick([['津貼', '津貼率'], ['折扣額', '折扣率'], ['手續費', '費率'], ['預留款', '預留率']])
    const rows = [[lab, `${rate}%`], ...v.map((x, i) => [x, i === 0 ? '=A2*$B$1' : '？'])]
    return num(rng,
      stem(`計算${what}的 Excel 工作表（A2:A5 為各筆金額）`, sheet(rows), `把 B2 的公式 =A2*$B$1 複製到 B${r}，B${r} 的計算結果是多少？`),
      ans, [(v[0] * rate) / 100, v[r - 2] - ans, (v[r - 3] * rate) / 100],
      `複製後相對引用 A2 變為 A${r}，絕對引用 $B$1 保持不變，公式成為 =A${r}*$B$1。結果 = ${v[r - 2]} × ${rate}% = ${ans}。`, N0({ min: 5 }))
  },
  (rng) => {
    const g = range(4).map(() => range(3).map(() => rng.int(1, 20)))
    const rows = g.map((r) => [...r, '？'])
    const a = rng.int(1, 2)
    const b = rng.int(1, 2)
    const k = rng.int(1, 2)
    const mode = rng.pick(['$B$', '$B', 'B$', 'B'])
    const col = rng.pick(['A', 'B'])
    const ref = mode.replace('B', col)
    const fixedRow = mode.endsWith('$')
    const src = `=C${a}+${ref}${b}`
    rows[a - 1][3] = src
    const nb = fixedRow ? b : b + k
    const ci = COLS.indexOf(col)
    const ans = g[a - 1 + k][2] + g[nb - 1][ci]
    const alt = fixedRow ? b + k : b
    return num(rng,
      stem('Excel 工作表內容', sheet(rows), `把 D${a} 的公式 ${src} 複製到 D${a + k}，D${a + k} 的計算結果是多少？`),
      ans, [g[a - 1 + k][2] + g[alt - 1][ci], g[a - 1][2] + g[b - 1][ci], g[a - 1][2] + g[b - 1 + k][ci]],
      `公式向下移動 ${k} 格，C${a} 變為 C${a + k}；${ref}${b} ${fixedRow ? `的數字前有 $，保持為 ${ref}${b}` : `的數字前沒有 $，變為 ${ref}${nb}`}。結果 = ${g[a - 1 + k][2]} + ${g[nb - 1][ci]} = ${ans}。`, N0({ step: 2, gap: 1, min: 1 }))
  },
  (rng) => {
    const v = rng.sample([40, 60, 80, 100, 120, 150, 200], 4)
    const T = sum(v)
    const r = rng.int(3, 5)
    const rows = [['項目', '開支', '比重'], ...v.map((x, i) => [STEMS[i], x, '？']), ['合計', T, '？']]
    const form = rng.pick(['$B$6', 'B$6'])
    return {
      question: stem('各項目開支比重的 Excel 工作表', sheet(rows), `在 C2 輸入 =B2/${form} 後向下複製到 C${r}，C${r} 的公式是甚麼？`),
      answer: `=B${r}/${form}`,
      wrong: [`=B${r}/${form.replace('6', String(6 + r - 2))}`, `=B2/${form}`, `=B2/${form.replace('6', String(6 + r - 2))}`],
      explanation: `向下複製 ${r - 2} 格時，相對引用 B2 變為 B${r}；${form} 的數字 6 前有 $ 鎖定，不會改變，所以公式是 =B${r}/${form}。`,
    }
  },
]

const sumif = [
  (rng) => {
    const { c, x, vals, hit, block, cap } = ledger(rng)
    const ans = sum(hit)
    return num(rng,
      stem(cap, block, `公式 =SUMIF(B2:B6,"${x}",C2:C6) 的結果是多少？`),
      ans, [sum(vals), sum(vals) - ans, hit[0], hit.length],
      `SUMIF 只加總 B2:B6 中等於「${x}」的對應${c.v}：${plus(hit)} = ${ans}。`, N0({ min: 1 }))
  },
  (rng) => {
    const c = rng.pick(LEDGER)
    const vals = rng.sample(c.vals, 5)
    const sorted = [...vals].sort((a, b) => a - b)
    const t = sorted[rng.int(1, 3)]
    const op = rng.pick(['>', '>=', '<', '<='])
    const f = { '>': (v) => v > t, '>=': (v) => v >= t, '<': (v) => v < t, '<=': (v) => v <= t }
    const flip = { '>': '>=', '>=': '>', '<': '<=', '<=': '<' }[op]
    const hit = vals.filter(f[op])
    const ans = sum(hit)
    const rows = [['編號', c.v], ...vals.map((v, i) => [201 + i, v])]
    const word = { '>': '大於', '>=': '大於或等於', '<': '小於', '<=': '小於或等於' }[op]
    return num(rng,
      stem(`${c.cap}（Excel 工作表）`, sheet(rows), `公式 =SUMIF(B2:B6,"${op}${t}") 的結果是多少？`),
      ans, [sum(vals.filter(f[flip])), sum(vals) - ans, hit.length],
      `SUMIF 省略第三個參數時，直接加總符合條件的儲存格。條件是${word} ${t}：${plus(hit)} = ${ans}。`, N0({ min: 1 }))
  },
  (rng) => {
    const { c, x, vals, hit, block, cap } = ledger(rng)
    const s = sum(hit)
    if (s * 2 === sum(vals)) return null
    return num(rng,
      stem(cap, block, `公式 =SUM(C2:C6)-SUMIF(B2:B6,"${x}",C2:C6) 的結果是多少？`),
      sum(vals) - s, [s, sum(vals), sum(vals) - hit.length],
      `C2:C6 總和為 ${sum(vals)}，其中「${x}」合計 ${plus(hit)} = ${s}。相減得 ${sum(vals) - s}，即「${x}」以外各項${c.v}的總和。`, N0({ min: 1 }))
  },
]

const CNT = (max = 6) => N0({ step: 1, gap: 1, min: 0, max })

const countif = cycle(
  (rng) => {
    const t = rng.pick([50, 60, 70, 80])
    const vals = rng.shuffle([t, ...rng.sample([-15, -8, -5, -2, 3, 5, 9, 12, 16], 5).map((d) => t + d)])
    const op = rng.pick(['>', '>=', '<', '<='])
    const f = { '>': (v) => v > t, '>=': (v) => v >= t, '<': (v) => v < t, '<=': (v) => v <= t }
    const flip = { '>': '>=', '>=': '>', '<': '<=', '<=': '<' }[op]
    const word = { '>': '大於', '>=': '大於或等於', '<': '小於', '<=': '小於或等於' }[op]
    const hit = vals.filter(f[op])
    const ppl = rng.sample(PEOPLE, 6)
    return num(rng,
      stem('培訓測驗成績（Excel 工作表）', sheet(vals.map((v, i) => [ppl[i], v])), `公式 =COUNTIF(B1:B6,"${op}${t}") 的結果是多少？`),
      hit.length, [vals.filter(f[flip]).length, 6 - hit.length],
      `COUNTIF 計算符合條件的儲存格數目。${word} ${t} 的有 ${hit.join('、')}，共 ${hit.length} 個；等於 ${t} 的一格${op.includes('=') ? '要' : '不'}計算在內。`, CNT())
  },
  (rng) => {
    const st = rng.pick([['已完成', '處理中', '待補件'], ['已批准', '審批中', '已撤回'], ['已付款', '未付款', '已取消']])
    const vals = rng.shuffle([st[0], st[0], st[1], st[1], st[2], rng.pick(st)])
    const x = rng.pick(st)
    const n = vals.filter((v) => v === x).length
    const neg = rng.next() < 0.6
    const ans = neg ? 6 - n : n
    return num(rng,
      stem('個案狀態紀錄（Excel 工作表）', sheet(vals.map((v, i) => [301 + i, v])), `公式 =COUNTIF(B1:B6,"${neg ? '<>' : ''}${x}") 的結果是多少？`),
      ans, [6 - ans, 6],
      neg ? `「<>」表示不等於。B1:B6 共 6 格，其中 ${n} 格是「${x}」，其餘 ${ans} 格符合條件。` : `COUNTIF 計算 B1:B6 中內容為「${x}」的儲存格數目，共 ${n} 個。`, CNT())
  },
  (rng) => {
    const vals = rng.sample([10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60], 6)
    const s = [...vals].sort((a, b) => a - b)
    const lo = s[rng.int(1, 2)]
    const hi = s[rng.int(3, 4)]
    const a = vals.filter((v) => v >= lo).length
    const b = vals.filter((v) => v > hi).length
    return num(rng,
      stem('各櫃枱每日處理個案數目（Excel 工作表）', sheet(vals.map((v, i) => [`櫃枱${i + 1}`, v])), `公式 =COUNTIF(B1:B6,">=${lo}")-COUNTIF(B1:B6,">${hi}") 的結果是多少？`),
      a - b, [a - b - 1, a, a - b + 1],
      `大於或等於 ${lo} 的有 ${a} 個，大於 ${hi} 的有 ${b} 個，相減得 ${a - b}，即介乎 ${lo} 至 ${hi}（包括兩端）的數目。`, CNT())
  },
)

const iffunc = [
  (rng) => {
    const t1 = rng.pick([80, 85, 90])
    const t2 = rng.pick([65, 70])
    const t3 = rng.pick([50, 55])
    const G = ['優異', '良好', '合格', '不合格']
    const x = rng.pick([t1, t2, t3, t1 - 1, t2 - 1, t3 + rng.int(1, 8), t2 + rng.int(1, 8)])
    const vals = rng.shuffle([x, ...rng.sample([42, 58, 63, 72, 78, 93], 4)])
    const r = vals.indexOf(x) + 2
    const k = x >= t1 ? 0 : x >= t2 ? 1 : x >= t3 ? 2 : 3
    const ppl = rng.sample(PEOPLE, 5)
    const f = `=IF(B${r}>=${t1},"優異",IF(B${r}>=${t2},"良好",IF(B${r}>=${t3},"合格","不合格")))`
    const why = [`符合 >=${t1}`, `不符合 >=${t1}，但符合 >=${t2}`, `不符合首兩個條件，但符合 >=${t3}`, '三個條件都不符合'][k]
    return {
      question: stem('工作評核分數（Excel 工作表）', sheet([['人員', '分數'], ...vals.map((n, i) => [ppl[i], n])]), `公式 ${f} 會顯示甚麼結果？`),
      ...pickOne(G, k),
      explanation: `巢狀 IF 由外至內逐一判斷，「>=」包括剛好等於該數。B${r} 為 ${x}，${why}，所以顯示「${G[k]}」。`,
    }
  },
  (rng) => {
    const t = rng.pick([500, 800, 1000])
    const rate = rng.pick([5, 10, 20])
    const vals = rng.shuffle([t, t - 200, t + 200, t + rng.pick([400, 600, 1000])])
    const r = rng.next() < 0.5 ? vals.indexOf(t) + 2 : rng.int(2, 5)
    const x = vals[r - 2]
    const strict = rng.next() < 0.5
    const op = strict ? '>' : '>='
    const pass = strict ? x > t : x >= t
    const disc = (x * (100 - rate)) / 100
    const ans = pass ? disc : x
    return num(rng,
      stem('採購報價（Excel 工作表，金額以元計）', sheet([['供應商', '金額'], ...vals.map((n, i) => [STEMS[i], n])]), `公式 =IF(B${r}${op}${t},B${r}*${fmt((100 - rate) / 100)},B${r}) 的結果是多少？`),
      ans, [pass ? x : disc, (x * rate) / 100, (x * (100 + rate)) / 100],
      `B${r} 為 ${x}，條件 B${r}${op}${t} ${pass ? `成立，計算 ${x} × ${fmt((100 - rate) / 100)} = ${ans}` : `不成立，直接傳回 ${x}`}。`, N0({ min: 10 }))
  },
  (rng) => {
    const useAnd = rng.next() < 0.6
    const t1 = rng.pick([60, 70])
    const t2 = rng.pick([8, 10, 12])
    const kinds = rng.shuffle([[1, 1], [1, 0], [0, 1], rng.pick([[1, 1], [0, 0], [1, 0]]), rng.pick([[0, 0], [0, 1], [1, 1]])])
    const data = kinds.map(([a, b]) => [a ? t1 + rng.int(0, 20) : t1 - rng.int(2, 15), b ? t2 + rng.int(0, 8) : t2 - rng.int(1, 5)])
    const and = kinds.filter(([a, b]) => a && b).length
    const or = kinds.filter(([a, b]) => a || b).length
    const fn = useAnd ? 'AND' : 'OR'
    const ans = useAnd ? and : or
    return num(rng,
      stem('培訓紀錄（Excel 工作表）', sheet([['學員', '分數', '出席時數'], ...data.map((d, i) => [STEMS[i], ...d])]), `在 D2 輸入 =IF(${fn}(B2>=${t1},C2>=${t2}),"合格","不合格") 並向下複製到 D6，共有多少格顯示「合格」？`),
      ans, [useAnd ? or : and, 5 - ans],
      `${fn} 要求兩個條件${useAnd ? '同時成立' : '最少一個成立'}。逐一檢查五名學員的紀錄，共有 ${ans} 名學員顯示「合格」。`, CNT(5))
  },
]

const average = cycle(
  (rng) => {
    const k = rng.pick([4, 5])
    const m = rng.int(12, 16) * 5
    const d = k === 4 ? [rng.int(1, 3) * 5, rng.int(1, 3) * 5] : [5, 10]
    const vals = rng.shuffle([...d.map((x) => m + x), ...d.map((x) => m - x), ...(k === 5 ? [m] : [])])
    const cells = rng.shuffle([...vals, ...Array(6 - k).fill('缺席')])
    const ppl = rng.sample(PEOPLE, 6)
    const tot = sum(vals)
    return num(rng,
      stem('測驗成績（Excel 工作表）', sheet(cells.map((v, i) => [ppl[i], v])), '公式 =AVERAGE(B1:B6) 的結果是多少？'),
      m, [tot / 6, tot / (k - 1)],
      `AVERAGE 會略過範圍內的文字儲存格，只計算 ${k} 個數值：${tot} ÷ ${k} = ${m}。把「缺席」當作 0 會誤得${approx(tot / 6)}。`, { step: 5, gap: 3, max: 100 })
  },
  (rng) => {
    const m = rng.int(3, 8) * 5
    const d1 = rng.int(3, 8)
    const d2 = rng.int(1, 5)
    const vals = rng.shuffle([m + d1, m - d1, m + d2, m - d2])
    const zero = rng.int(0, 3)
    const cells = [...vals]
    cells.splice(zero, 0, 0)
    const tot = sum(vals)
    const ans = tot / 5
    if (!clean(ans)) return null
    return num(rng,
      stem('本週每日收到的查詢宗數（Excel 工作表）', sheet(cells.map((v, i) => [`星期${'一二三四五'[i]}`, v])), '公式 =AVERAGE(B1:B5) 的結果是多少？'),
      ans, [m, tot / 6],
      `數值 0 會被 AVERAGE 計算在內，只有空白或文字儲存格才會略過。結果 = ${tot} ÷ 5 = ${fmt(ans)}。`, { step: 2, gap: 1 })
  },
  (rng) => {
    const vals = rng.sample([12, 16, 20, 24, 28, 30, 36, 40, 44, 48], 5)
    const hi = Math.max(...vals)
    const lo = Math.min(...vals)
    const tot = sum(vals)
    const mode = rng.int(0, 1)
    const rows = sheet(vals.map((v, i) => [MONTHS[i], v]))
    if (mode === 0) {
      const ans = (tot - hi) / 4
      if (!clean(ans)) return null
      return num(rng,
        stem('每月處理文件數目（Excel 工作表）', rows, '公式 =(SUM(B1:B5)-MAX(B1:B5))/4 的結果是多少？'),
        ans, [(tot - hi) / 5, tot / 5, (tot - lo) / 4],
        `SUM 為 ${tot}，MAX 為 ${hi}。(${tot} − ${hi}) ÷ 4 = ${fmt(ans)}，即剔除最大值後其餘四個月的平均數。`, { step: 2, gap: 1 })
    }
    const avg = tot / 5
    if (!clean(avg)) return null
    return num(rng,
      stem('每月處理文件數目（Excel 工作表）', rows, '公式 =MAX(B1:B5)-AVERAGE(B1:B5) 的結果是多少？'),
      r2(hi - avg), [hi - lo, avg - lo, avg],
      `MAX 為 ${hi}，AVERAGE = ${tot} ÷ 5 = ${fmt(avg)}，兩者相差 ${fmt(hi - avg)}。`, { step: 2, gap: 1 })
  },
)

const rounding = cycle(
  (rng) => {
    const whole = rng.int(12, 480)
    const ds = [rng.int(1, 9), rng.int(1, 9), rng.int(1, 9)]
    const d = rng.int(0, 2)
    if (ds[d] === 5 || ds[d] === 0) return null
    const x = Number(`${whole}.${ds.join('')}`)
    const scaled = Math.round(x * 1000)
    const unit = 10 ** (3 - d)
    const rnd = (Math.round(scaled / unit) * unit) / 1000
    const trunc = (Math.floor(scaled / unit) * unit) / 1000
    const up = trunc + unit / 1000
    const show = (v) => v.toFixed(d)
    const other = d === 2 ? (Math.round(scaled / 100) / 10) : Math.round(scaled / (unit / 10)) / 10 ** (d + 1)
    const r = rng.int(2, 4)
    const vals = [0, 1, 2].map((i) => (i === r - 2 ? x.toFixed(3) : `${rng.int(10, 400)}.${rng.int(111, 999)}`))
    const place = ['整數', '小數點後一位', '小數點後兩位'][d]
    const wrong = [show(rnd === trunc ? up : trunc), String(other), show(rnd + (rnd === trunc ? -1 : 1) / 10 ** d), show(rnd + 2 / 10 ** d)]
    return {
      question: stem('費用計算（Excel 工作表）', sheet([['項目', '金額'], ...vals.map((v, i) => [STEMS[i], v])]), `公式 =ROUND(B${r},${d}) 的結果是多少？`),
      answer: show(rnd), wrong,
      explanation: `ROUND(數值, ${d}) 把數值四捨五入至${place}。${x.toFixed(3)} 在該位之後的數字是 ${ds[d]}，應${ds[d] >= 5 ? '進位' : '捨去'}，結果為 ${show(rnd)}。`,
    }
  },
  (rng) => {
    const d = rng.pick([-1, -2, -3])
    const unit = 10 ** -d
    const x = rng.int(12000, 98000)
    const digit = Math.floor((x % unit) / (unit / 10))
    if (digit === 5 || x % unit === 0) return null
    const rnd = Math.round(x / unit) * unit
    const trunc = Math.floor(x / unit) * unit
    const alt = d === -1 ? 100 : unit / 10
    const vals = [x, rng.int(12000, 98000), rng.int(12000, 98000)]
    const r = rng.int(2, 4)
    ;[vals[0], vals[r - 2]] = [vals[r - 2], vals[0]]
    const place = { '-1': '十位', '-2': '百位', '-3': '千位' }[d]
    return {
      question: stem('各項目預算（Excel 工作表）', sheet([['項目', '預算'], ...vals.map((v, i) => [STEMS[i], v])]), `公式 =ROUND(B${r},${d}) 的結果是多少？`),
      answer: String(rnd),
      wrong: [rnd === trunc ? trunc + unit : trunc, Math.round(x / alt) * alt, Math.round(x / (unit * 10)) * unit * 10, rnd + unit * (rnd === trunc ? -1 : 1)].map(String),
      explanation: `ROUND 的第二個參數為負數時，表示四捨五入至小數點左邊：${d} 即${place}。${x} 四捨五入至${place}為 ${rnd}。`,
    }
  },
  (rng) => {
    const n = rng.pick([3, 6, 7, 8, 9])
    const tot = rng.int(100, 900)
    const q = tot / n
    const frac1 = (q * 10) % 1
    if (isInt(q) || Math.abs(frac1 - 0.5) < 0.02 || clean(q, 1)) return null
    const rnd = Math.round(q * 10) / 10
    const trunc = Math.floor(q * 10) / 10
    const wrong = [rnd === trunc ? trunc + 0.1 : trunc, Math.round(q), Math.round(q * 100) / 100, rnd + (rnd === trunc ? -0.1 : 0.1)]
    return {
      question: stem('活動費用分攤（Excel 工作表）', sheet([['總費用', '人數'], [tot, n]]), '公式 =ROUND(A2/B2,1) 的結果是多少？'),
      answer: rnd.toFixed(1), wrong: wrong.map((v, i) => (i === 0 || i === 3 ? v.toFixed(1) : String(v))),
      explanation: `先計算 ${tot} ÷ ${n} ≈ ${q.toFixed(3)}，再四捨五入至小數點後一位，得 ${rnd.toFixed(1)}。`,
    }
  },
)

const [fSumif, fRef, fIf] = [
  (rng) => {
    const { c, x, block, cap } = ledger(rng)
    return {
      question: stem(cap, block, `要計算「${x}」的${c.v}總和，應使用哪一條公式？`),
      answer: `=SUMIF(B2:B6,"${x}",C2:C6)`,
      wrong: [`=SUMIF(C2:C6,"${x}",B2:B6)`, `=COUNTIF(B2:B6,"${x}")`, `=SUMIF(B2:B6,"${x}",A2:A6)`],
      explanation: `SUMIF 的參數次序是：條件範圍、條件、加總範圍。條件在 B2:B6 判斷，加總的是 C2:C6 的${c.v}；COUNTIF 只會計算數目。`,
    }
  },
  (rng) => {
    const v = rng.sample([120, 150, 180, 200, 250, 300], 4)
    const rows = [['部門', '開支', '佔比'], ...v.map((n, i) => [STEMS[i], n, '？']), ['合計', '=SUM(B2:B5)', '？']]
    return {
      question: stem('各部門開支（Excel 工作表）', sheet(rows), '要在 C2 輸入一條公式計算該部門開支佔合計的比例，並可直接向下複製到 C5，應使用哪一條？'),
      answer: '=B2/$B$6', wrong: ['=B2/B6', '=$B$2/$B$6', '=$B$2/B6'],
      explanation: '分子 B2 要隨位置改變，用相對引用；分母合計固定在 B6，用絕對引用 $B$6。若寫成 =B2/B6，複製後分母會移到 B7、B8 等空白位置。',
    }
  },
  (rng) => {
    const t = rng.pick([30, 45, 60])
    const vals = rng.sample([15, 20, 30, 35, 45, 50, 60, 70, 90], 5)
    const rows = [['個案', '處理日數', '狀態'], ...vals.map((n, i) => [401 + i, n, '？'])]
    return {
      question: stem('個案處理日數（Excel 工作表）', sheet(rows), `處理日數超過${t}日（不包括${t}日）顯示「逾期」，否則顯示「正常」。C2 應輸入哪一條公式？`),
      answer: `=IF(B2>${t},"逾期","正常")`,
      wrong: [`=IF(B2>=${t},"逾期","正常")`, `=IF(B2>${t},"正常","逾期")`, `=IF(B2<${t},"逾期","正常")`],
      explanation: `IF(條件, 成立時的結果, 不成立時的結果)。「超過」不包括 ${t} 本身，所以用 >${t}，並把「逾期」放在第二個參數。`,
    }
  },
]

const ids = (rng, n) => rng.sample(range(40).map((i) => `R${String(i + 11)}`), n)

const sorting = cycle(
  (rng) => {
    const id = ids(rng, 5)
    const [g1, g2] = rng.sample([1, 2, 3, 4], 2).sort()
    const grp = rng.shuffle([g1, g1, g1, g2, g2])
    const amt = rng.sample([120, 180, 240, 300, 360, 420, 480, 540], 5)
    const rec = id.map((d, i) => ({ d, g: grp[i], a: amt[i] }))
    const by = (f) => [...rec].sort(f)
    const k = rng.int(1, 3)
    const ans = by((p, q) => p.g - q.g || q.a - p.a)[k].d
    const wrong = [by((p, q) => p.g - q.g || p.a - q.a), by((p, q) => q.g - p.g || q.a - p.a), by((p, q) => q.a - p.a), by((p, q) => p.a - q.a)].map((l) => l[k].d)
    return {
      question: stem('報銷紀錄', table(['編號', '組別', '金額（元）'], rec.map((r) => [r.d, r.g, r.a])), `先按「組別」由小至大排序，組別相同者再按「金額」由大至小排序。排序後第${k + 1}筆紀錄是哪一筆？`),
      answer: ans, wrong: [...wrong, ...id],
      explanation: `先排主要條件「組別」，同組內再按次要條件「金額」遞減排列。次序為 ${by((p, q) => p.g - q.g || q.a - p.a).map((r) => r.d).join('、')}，第${k + 1}筆是 ${ans}。`,
    }
  },
  (rng) => {
    const id = ids(rng, 5)
    const days = rng.sample([2, 3, 5, 8, 9, 11, 14, 17, 20, 23, 26, 28], 5)
    const mon = rng.int(3, 11)
    const rec = id.map((d, i) => ({ d, day: days[i] }))
    const asc = [...rec].sort((p, q) => p.day - q.day)
    const desc = [...asc].reverse()
    const newest = rng.next() < 0.5
    const k = rng.int(1, 3)
    const ord = newest ? desc : asc
    const oth = newest ? asc : desc
    const show = (n) => `${mon}月${n}日`
    return {
      question: stem('收文登記', table(['編號', '收文日期'], rec.map((r) => [r.d, show(r.day)])), `把紀錄按收文日期${newest ? '由新至舊' : '由舊至新'}排序，排在第${k + 1}位的是哪一筆？`),
      answer: ord[k].d, wrong: [oth[k].d, ord[k - 1].d, ord[k + 1].d],
      explanation: `${newest ? '由新至舊即日期較後者排先' : '由舊至新即日期較早者排先'}，次序為 ${ord.map((r) => `${r.d}（${show(r.day)}）`).join('、')}。第${k + 1}位是 ${ord[k].d}。`,
    }
  },
  (rng) => {
    const ppl = rng.sample(PEOPLE, 5)
    const sc = rng.int(70, 85)
    const scores = rng.shuffle([sc + 6, sc, sc, sc, sc - 5])
    const yrs = rng.sample([2, 4, 5, 7, 9, 11, 13], 5)
    const rec = ppl.map((p, i) => ({ p, s: scores[i], y: yrs[i] }))
    const ord = [...rec].sort((a, b) => b.s - a.s || b.y - a.y)
    const k = rng.int(1, 3)
    return {
      question: stem('人員評分及年資', table(['人員', '評分', '年資（年）'], rec.map((r) => [r.p, r.s, r.y])), `按評分由高至低排列，評分相同則年資較長者排先。排第${k + 1}位的是誰？`),
      answer: ord[k].p, wrong: [ord[k === 1 ? 3 : k === 3 ? 1 : 1].p, ...ord.map((r) => r.p)],
      explanation: `同分的三人以年資決定先後。完整次序為${ord.map((r) => r.p).join('、')}，第${k + 1}位是${ord[k].p}。`,
    }
  },
)

const filtering = cycle(
  (rng) => {
    const id = ids(rng, 6)
    const t = rng.pick([10, 15, 20])
    const kinds = rng.shuffle([[1, 1], [1, 1], [1, 0], [0, 1], rng.pick([[1, 1], [0, 0], [1, 0]]), rng.pick([[0, 1], [0, 0], [1, 0]])])
    let edge = true
    const rec = kinds.map(([a, b], i) => {
      let n = b ? t + rng.int(1, 15) : t - rng.int(1, 8)
      if (b && a && edge) { n = t; edge = false }
      return [id[i], a ? '處理中' : '已完成', n]
    })
    const both = kinds.filter(([a, b]) => a && b).length
    const either = kinds.filter(([a, b]) => a || b).length
    return num(rng,
      stem('個案跟進表', table(['編號', '狀態', '已等候日數'], rec), `篩選出狀態為「處理中」而且已等候${t}日或以上的紀錄，會顯示多少筆？`),
      both, [both - 1, either, kinds.filter(([a]) => a).length],
      `「而且」要求兩個條件同時符合，「${t}日或以上」包括剛好${t}日。符合的紀錄是 ${rec.filter((r) => r[1] === '處理中' && r[2] >= t).map((r) => r[0]).join('、')}，共 ${both} 筆。`, CNT())
  },
  (rng) => {
    const id = ids(rng, 6)
    const kinds = rng.shuffle([[1, 1], [1, 0], [0, 1], [0, 0], rng.pick([[0, 0], [1, 0], [0, 1]]), rng.pick([[0, 0], [1, 1], [0, 1]])])
    const rec = kinds.map(([a, b], i) => [id[i], a ? '緊急' : '一般', b ? '未回覆' : '已回覆'])
    const either = kinds.filter(([a, b]) => a || b).length
    const both = kinds.filter(([a, b]) => a && b).length
    const one = kinds.filter(([a, b]) => a !== b).length
    return num(rng,
      stem('來函處理表', table(['編號', '類別', '回覆情況'], rec), '要列出類別為「緊急」或回覆情況為「未回覆」的來函（符合其中一項即列出），共有多少筆？'),
      either, [both, one, both + either],
      `「或」表示符合最少一項即可，兩項都符合的只計一次。共有 ${either} 筆：${rec.filter((r) => r[1] === '緊急' || r[2] === '未回覆').map((r) => r[0]).join('、')}。`, CNT(8))
  },
  (rng) => {
    const id = ids(rng, 5)
    const [x, y] = rng.sample(['人事處', '財務處', '總務處', '傳訊處'], 2)
    const kinds = rng.shuffle([[1, 1], [1, 1], [1, 0], [0, 1], rng.pick([[1, 1], [0, 0], [0, 1]])])
    const amt = rng.sample([200, 300, 400, 500, 600, 800, 900], 5)
    const rec = kinds.map(([a, b], i) => [id[i], a ? x : y, b ? '已批核' : '待批核', amt[i]])
    const pick = (f) => sum(amt.filter((_, i) => f(...kinds[i])))
    const ans = pick((a, b) => a && b)
    return num(rng,
      stem('採購申請表', table(['編號', '單位', '狀態', '金額（元）'], rec), `篩選出${x}「已批核」的申請，這些申請的金額合計是多少？`),
      ans, [pick((a) => a), pick((a, b) => b), pick((a, b) => a || b)],
      `只加總同時符合「${x}」和「已批核」的紀錄：${plus(amt.filter((_, i) => kinds[i][0] && kinds[i][1]))} = ${ans}元。`, I('元', { min: 100 }))
  },
)

const consistency = cycle(
  (rng) => {
    const L = rng.sample(['人事處', '財務處', '總務處', '傳訊處', '法律處'], 4)
    const bad = rng.int(0, 3)
    const err = rng.pick([-10, 10, -2, 2, 20, -20])
    const rows = L.map((l, i) => {
      const a = rng.int(15, 60)
      const b = rng.int(15, 60)
      const c = rng.int(15, 60)
      return [l, a, b, c, a + b + c + (i === bad ? err : 0)]
    })
    const r = rows[bad]
    return {
      question: stem('各單位收文統計', table(['單位', '親臨', '郵寄', '網上', '合計'], rows), '「合計」應等於三個渠道之和。哪一個單位的紀錄有誤？'),
      ...pickOne(L, bad),
      explanation: `逐一覆核每筆紀錄的合計。${r[0]}：${r[1]} + ${r[2]} + ${r[3]} = ${r[1] + r[2] + r[3]}，但表中記為 ${r[4]}，相差 ${Math.abs(err)}。`,
    }
  },
  (rng) => {
    const id = ids(rng, 4)
    const bad = rng.int(0, 3)
    const m = rng.int(1, 11)
    const rows = id.map((d, i) => {
      const a = rng.int(18, 27)
      const b = rng.int(2, 12)
      return i === bad ? [d, `${m + 1}月${b}日`, `${m}月${a}日`] : [d, `${m}月${a}日`, `${m + 1}月${b}日`]
    })
    return {
      question: stem('申請處理紀錄（同一年份）', table(['編號', '收件日期', '完成日期'], rows), '完成日期不可能早於收件日期。哪一筆紀錄明顯有誤？'),
      ...pickOne(id, bad),
      explanation: `${id[bad]} 的完成日期（${rows[bad][2]}）早於收件日期（${rows[bad][1]}）。比較日期要先看月份再看日子；其餘紀錄雖然完成的「日」數較小，但已是下一個月。`,
    }
  },
  (rng) => {
    const items = rng.sample(['原子筆', '文件夾', '釘書機', '記事簿', '計算器', '檔案盒'], 4)
    const bad = rng.int(0, 3)
    const rows = items.map((it, i) => {
      const p = rng.int(3, 19) * 5
      const q = rng.int(3, 12)
      const err = i === bad ? rng.pick([p, -p, 50, 30]) : 0
      return [it, p, q, p * q + err]
    })
    const r = rows[bad]
    return {
      question: stem('文具採購清單', table(['物品', '單價（元）', '數量', '小計（元）'], rows), '「小計」應等於單價乘以數量。哪一項物品的紀錄有誤？'),
      ...pickOne(items, bad),
      explanation: `逐項以單價 × 數量覆核。${r[0]}：${r[1]} × ${r[2]} = ${r[1] * r[2]}，但表中小計為 ${r[3]}。`,
    }
  },
  (rng) => {
    const ms = months(rng, 4)
    const start = rng.int(10, 20) * 10
    const bad = rng.int(1, 3)
    const err = rng.pick([10, -10, 20])
    let cur = start
    let truth = 0
    const rows = ms.map((m, i) => {
      const a = rng.int(3, 12) * 10
      const b = rng.int(3, 12) * 10
      cur = cur + a - b
      if (i === bad) { truth = cur; cur += err }
      return [m, a, b, cur]
    })
    const prev = rows[bad - 1][3]
    const r = rows[bad]
    return {
      question: stem(`物料庫存紀錄（期初結存${start}件）`, table(['月份', '收入', '發出', '月底結存'], rows), '月底結存 = 上月結存 + 收入 − 發出，其後各月沿用表中記錄的結存計算。錯誤最先出現在哪一個月？'),
      ...pickOne(ms, bad),
      explanation: `逐月覆核。${r[0]}應為 ${prev} + ${r[1]} − ${r[2]} = ${truth}，表中卻記為 ${r[3]}；其餘月份按表中上月結存推算均吻合。`,
    }
  },
)

const admintable = cycle(
  (rng) => {
    const ppl = rng.sample(PEOPLE, 4)
    const ent = ppl.map(() => rng.pick([18, 20, 22, 25]))
    const carry = ppl.map(() => rng.int(1, 6))
    const used = ppl.map(() => rng.int(5, 15))
    const i = rng.int(0, 3)
    const ans = ent[i] + carry[i] - used[i]
    return num(rng,
      stem('員工年假紀錄（日）', table(['員工', '本年應得', '上年轉入', '已享用'], ppl.map((p, k) => [p, ent[k], carry[k], used[k]])), `尚餘年假 = 本年應得 + 上年轉入 − 已享用。${ppl[i]}尚餘多少日年假？`),
      ans, [ent[i] - used[i], ent[i] - carry[i] - used[i], ent[i] + carry[i]],
      `${ppl[i]}尚餘年假 = ${ent[i]} + ${carry[i]} − ${used[i]} = ${ans}日。`, I('日', { step: 2, gap: 1, min: 0 }))
  },
  (rng) => {
    const items = rng.sample(['影印紙', '信封', '文件夾', '碳粉匣', '標籤紙'], 4)
    const stock = items.map(() => rng.int(5, 40))
    const minS = stock.map((s) => s + rng.int(5, 30))
    const i = rng.int(0, 3)
    const use = rng.int(3, Math.min(15, stock[i]))
    const ans = minS[i] - (stock[i] - use)
    return num(rng,
      stem('辦公室物料庫存表（盒）', table(['物料', '現有庫存', '目標庫存'], items.map((t, k) => [t, stock[k], minS[k]])), `今天再發出${use}盒${items[i]}後才補貨。要把${items[i]}補足至目標庫存，須購入多少盒？`),
      ans, [minS[i] - stock[i], minS[i] - stock[i] - use, minS[i] - use],
      `發出後庫存 = ${stock[i]} − ${use} = ${stock[i] - use}盒，須購入 ${minS[i]} − ${stock[i] - use} = ${ans}盒。`, I('盒', { step: 3, gap: 2, min: 1 }))
  },
  (rng) => {
    const L = ['影印', '郵費', '交通', '清潔']
    const bud = L.map(() => rng.int(10, 40) * 100)
    const q1 = bud.map(() => rng.int(3, 6) * 100)
    const q2 = bud.map(() => rng.int(1, 3) * 100 + 50)
    const i = rng.int(0, 3)
    const ans = bud[i] - q1[i] - q2[i]
    return num(rng,
      stem('部門雜項開支表（元）', table(['項目', '全年預算', '第一季開支', '第二季開支'], L.map((l, k) => [l, bud[k], q1[k], q2[k]])), `上半年過後，「${L[i]}」一項尚餘多少預算？`),
      ans, [bud[i] - q1[i], bud[i] - q2[i], q1[i] + q2[i]],
      `尚餘預算 = ${bud[i]} − ${q1[i]} − ${q2[i]} = ${ans}元。`, I('元', { step: 100, gap: 50, min: 0 }))
  },
  (rng) => {
    const fees = [['證明書', rng.pick([50, 60, 80])], ['副本', rng.pick([10, 20, 30])], ['加急附加費', rng.pick([100, 120, 150])]]
    const a = rng.int(1, 3)
    const b = rng.int(2, 6)
    const ans = a * fees[0][1] + b * fees[1][1] + fees[2][1]
    return num(rng,
      stem('某服務收費表', table(['項目', '收費（元）'], [[`${fees[0][0]}（每份）`, fees[0][1]], [`${fees[1][0]}（每份）`, fees[1][1]], [`${fees[2][0]}（每次申請）`, fees[2][1]]]), `市民在同一次申請中申領${a}份證明書及${b}份副本，並選用加急服務。合共須繳付多少？`),
      ans, [ans - fees[2][1], fees[0][1] + fees[1][1] + fees[2][1], ans + fees[2][1] * (a + b - 1)],
      `證明書 ${a} × ${fees[0][1]} = ${a * fees[0][1]}，副本 ${b} × ${fees[1][1]} = ${b * fees[1][1]}，加急附加費每次申請只收一次 ${fees[2][1]}，合共 ${ans}元。`, I('元', { step: 20, gap: 10, min: 10 }))
  },
)

const topics260 = {
  reference: cycle(...reference, fRef), sumif: cycle(...sumif, fSumif), countif, iffunc: cycle(...iffunc, fIf),
  average, rounding, sorting, filtering, consistency, admintable,
}

// ---------- 260 hand-written topics ----------

const fixed260 = {
  correspondence: [
    ['甲局需要向乙局正式索取某項統計資料，以便編製年度計劃。甲局最適宜採用哪一種文書？',
      '公函', ['建議書', '會議紀錄', '內部通知'],
      '公函是公共部門之間或部門與外界就公務往來的正式信函，適合用於部門之間商洽、查詢或索取資料。建議書和內部通知一般在部門內部使用。'],
    ['某主管部門要把同一項行政指引一次過發送給所有公共部門遵照執行。最適宜採用哪一種文書？',
      '傳閱公函', ['建議書', '報告書', '意見書'],
      '傳閱公函把內容相同的公務信息同時發給多個收文實體，常用於向各公共部門傳達統一的指引或安排。建議書、報告書和意見書主要供上級審閱或決策參考。'],
    ['傳閱公函與一般公函相比，最主要的特點是甚麼？',
      '以同一內容同時發給多個收文實體', ['內容只限發文部門的內部人員參閱', '必須先刊登於公報然後才能正式發出', '所有收文實體一律須在限期內回覆'],
      '傳閱公函的特點是以相同內容同時發送給多個收文實體。它同樣是對外的公務通訊，無須先刊登公報，是否需要回覆則視乎內容而定。'],
    ['回覆另一部門的來函時，公函上「來函編號」一欄應填寫甚麼？',
      '對方來函上所載的發函編號', ['本部門接收來函時編配的收文編號', '本部門為這封覆函編配的編號', '本部門上一次致函對方的編號'],
      '「來函編號」填寫所回覆的那封來函的編號，即對方的發函編號，方便對方對照原有卷宗。本部門為覆函編配的編號應填在「發函編號」一欄。'],
    ['某部門主動致函一個社團，邀請其出席開幕典禮，此前雙方並無書信往來。公函上「來函編號」和「來函日期」兩欄應如何處理？',
      '兩欄都保持空白不填', ['填上本函的編號和日期', '填上典禮日期及邀請編號', '填上該社團的登記編號'],
      '「來函編號」和「來函日期」只在回覆對方來函時填寫。主動發出的公函沒有對應的來函，這兩欄應留空。'],
    ['公函中「事由」一欄的寫法，下列哪一項最恰當？',
      '以簡短字句概括全函的主要事項', ['完整抄錄來函正文的第一段內容', '列明收文人的姓名、職銜和地址', '寫上發函人對收文人的問候語'],
      '「事由」是公函內容的提要，應簡明扼要地點出主題，讓收文人一看便知來函所為何事，也方便日後歸檔和查找。'],
    ['某公函隨附三份文件寄出。為免收件時遺漏，擬稿人最應做甚麼？',
      '在函內註明附件的名稱和數量', ['把附件內容全部抄入正文之內', '只在信封背面寫上附件的總頁數', '待對方查詢時才告知附件清單'],
      '隨函附送文件時，應在公函內註明附件名稱和數量，收件人便可核對是否齊全，日後查卷也有依據。'],
    ['根據規範澳門公務通訊的第5/98/M號法令，涉及秘密事宜的紙本信函應如何寄送？',
      '用雙信封，在文件及內信封註明「密件」', ['用單信封，在信封正面註明「密件」', '用雙信封，只在外信封正面註明「密件」', '用單信封，只在文件首頁註明「密件」'],
      '該法令規定，涉及秘密事宜的信函應裝入兩個信封，並在文件及內信封上註明「密件」字樣，僅可由受文實體開啟。'],
    ['下列哪一句最適合用於回覆平行部門的公函？',
      '有關事宜，本局將於下月十日前函覆。', ['有關事宜，我們下月十號前再跟你說啦。', '有關事宜，着你局靜候至下月十日。', '有關事宜，本局或會於稍後某時函覆。'],
      '公函用語應莊重、清晰、明確，並符合雙方的關係。「着你局」是上級命令下級的語氣；其餘兩句過於口語化或含糊。'],
  ],
  proposal: [
    ['某技術員擬為部門購置一批新電腦，需要說明理由、比較報價並列出開支，呈交局長批准。最適宜撰寫哪一種文書？',
      '建議書', ['公函', '通告', '會議紀錄'],
      '建議書是下屬向上級提出具體方案、請求審批的內部文書。涉及開支的採購，通常以建議書說明依據、方案和費用，待有權限者作出批示。'],
    ['一名人員完成外訪交流後，須向上級匯報行程、所見所聞和成果。最適宜撰寫哪一種文書？',
      '報告書', ['建議書', '傳閱公函', '公告'],
      '報告書主要用於向上級匯報已發生的事情、工作進度或調查結果。建議書則側重在事前提出方案，請求批准。'],
    ['建議書與一般工作報告書最主要的分別是甚麼？',
      '建議書重在提出方案請批，報告書重在匯報情況', ['建議書發給其他部門，報告書只發給本部門的同事', '建議書無須說明理由，報告書必須附上法律依據', '建議書在事後撰寫，報告書必須在事情開始前提交'],
      '兩者都是呈交上級的文書。建議書的重點是提出擬採取的行動並請求批准；報告書的重點是陳述事實、進度和結果，讓上級掌握情況。'],
    ['一份申請舉辦活動經費的建議書，下列哪一項內容最不可或缺？',
      '舉辦理由、預算金額及請求批准的事項', ['過往同類活動全體參加者的報名紀錄', '各協辦單位負責人的詳細工作履歷', '擬稿過程中每次內部討論的發言紀錄'],
      '建議書要讓上級能夠作出決定，因此必須交代背景和理由、所需開支，以及明確請求批准的事項。與決定無直接關係的資料不應列入。'],
    ['建議書呈交後，有權限的上級在其上作出批准與否的決定，這項決定一般稱為甚麼？',
      '批示', ['事由', '附件', '簡簽'],
      '上級對下屬呈交的建議書或請示所作的決定稱為「批示」。事由是文書的主題，簡簽則是人員為確認經手或核對而作的簡單簽署。'],
    ['下屬撰寫的採購建議書尚未獲得有權限者批准。下列哪一種做法正確？',
      '等待批示後才按批准內容進行採購', ['先向供應商確認訂單，獲批後再補文件', '取得最低報價供應商的確認後便可採購', '建議書送交上級辦公室登記後便可採購'],
      '建議書只是提出方案，須經有權限者批示批准後才能執行。未經批准先行採購，違反開支審批程序。'],
    ['下級單位遇到規章沒有明確規定的事項，需要上級給予指示後才能辦理。這種向上級請求指示的行文屬於哪一類？',
      '請示', ['通知', '公告', '批示'],
      '請示是下級向上級請求指示或批准的上行文。通知用於告知事項，公告面向公眾，批示則是上級作出的決定。'],
    ['撰寫向上級請求指示的文書時，下列哪一項做法最恰當？',
      '事前行文，並集中處理一項主要事項', ['先行辦理，完成後才補寫文書備案', '把多項互不相關的事項合併在同一份文書', '只提出問題，不交代背景和相關依據'],
      '請求指示應在事前提出，並以一文一事為原則，同時交代背景、依據和擬辦意見，方便上級及時審批。'],
    ['某部門在審批一項工程前，請法律人員就申請是否符合法規提交書面專業判斷。這份文書最適宜稱為甚麼？',
      '意見書', ['通知書', '證明書', '聲明書'],
      '意見書是就特定問題提供專業分析、理由和結論的文書，供有權限作決定的機關參考。'],
    ['根據《行政程序法典》，意見書的內容應符合哪一項要求？',
      '說明理由，並對所詢問題作明確結論', ['只列結論，理由留待會議上口頭補充', '羅列各種可能性，無須就問題作結論', '只就其中最重要的一個問題作出結論'],
      '《行政程序法典》規定，意見書內應說明理由，並以明確及清楚的方式對諮詢中所指出的所有問題作出結論。'],
    ['撰寫一份服務滿意度調查報告時，下列哪一種寫法最恰當？',
      '把調查所得的事實與撰寫人的分析分開表述', ['只選用支持原定結論的數據，略去相反結果', '以個別受訪者的意見代表全體使用者的看法', '多用「極大多數」等概括說法以代替具體數字'],
      '報告應客觀準確，清楚區分事實與分析，如實呈現正反數據，並以具體數字和資料來源支持結論。'],
  ],
  notice: [
    ['某公共部門舉行人員招聘開考，須把報考資格、期限和甄選方式公開讓社會知悉。應採用哪一種文書？',
      '開考通告', ['內部通知', '建議書', '傳閱公函'],
      '面向公眾招聘人員的開考，須以開考通告公開報考條件、期限和甄選方法，讓所有合資格人士都有機會知悉和報考。'],
    ['在澳門，公共部門依法須公布的開考通告，正式刊登於下列哪一份刊物？',
      '《澳門特別行政區公報》', ['《行政》雜誌', '《澳門年鑑》', '《施政報告》'],
      '《澳門特別行政區公報》是特區政府的官方刊物，公共部門的通告及公告刊登於公報第二組。'],
    ['某部門將於下月起暫停一項櫃枱服務兩星期，需要讓廣大市民預先得悉。下列哪一種方式最合適？',
      '提前在部門網頁及服務地點發布通告', ['服務暫停當天才在櫃枱口頭告知市民', '向部門全體人員發出一份內部通知', '把暫停安排記錄在部門的會議紀錄內'],
      '影響公眾的服務變動應預先透過公開渠道發布，例如部門網頁和服務地點的通告，讓市民有時間另作安排。'],
    ['根據《行政程序法典》，如不能直接通知利害關係人而須作出公示通知，應如何進行？',
      '張貼告示，並在中、葡文報章各一份刊登公告', ['張貼告示，並在任何兩份中文報章刊登公告', '在部門網頁刊登公告，並以掛號信寄往原址', '在兩份葡文報章刊登公告，無須張貼告示'],
      '公示通知須在常貼告示處張貼告示，並在澳門較多人閱讀的兩份報章刊登公告，其中一份為中文報章，另一份為葡文報章。'],
    ['行政財政處要告知本部門全體人員下週五進行消防演習。最適宜發出哪一種文書？',
      '內部通知', ['建議書', '報告書', '意見書'],
      '內部通知用於把事項告知部門內的有關人員，對象明確，內容著重時間、地點和須配合的事項。'],
    ['根據《行政程序法典》，把一項不批准申請的決定通知申請人時，通知內應包括下列哪一項？',
      '可受理申訴的機關及提出申訴的期間', ['草擬人員與上級之間的全部內部意見', '同期其他同類申請的決定內容摘要', '部門日後重新接受同類申請的時間表'],
      '通知內應包括行政行為全文、程序的認別資料、有權限審查申訴的機關及申訴期間，並指出可否提起司法上訴，以保障利害關係人的申訴權利。'],
  ],
  minutes: [
    ['根據《行政程序法典》，合議機關的會議紀錄由誰繕立，通過後由誰簽署？',
      '由秘書繕立，由主席及秘書簽署', ['由主席繕立，由全體成員共同簽署', '由秘書繕立，只須由秘書一人簽署', '由記錄員繕立，由上級監督實體簽署'],
      '《行政程序法典》規定，會議紀錄由秘書繕立，交所有成員通過後，由主席及秘書簽署。'],
    ['根據《行政程序法典》，下列哪一項是合議機關會議紀錄應載明的內容？',
      '所作決議及表決的方式與結果', ['各成員在會上發言的逐字記錄', '秘書對各項決議是否恰當的評價', '各成員會前私下交換的意見'],
      '會議紀錄應載有會議中發生情事的摘要，尤其是日期與地點、出席成員、審議事項、所作決議及表決的方式與結果，無須逐字記錄。'],
    ['根據《行政程序法典》，合議機關成員在表決中落敗，可以怎樣做？',
      '要求把其落敗票及理由載於會議紀錄', ['要求秘書把該項決議從會議紀錄中刪去', '拒絕讓會議紀錄獲得通過直至重新表決', '在會議紀錄通過後自行修改表決結果'],
      '合議機關成員有權要求將其落敗票以及解釋投該票的理由載於會議紀錄內。'],
    ['撰寫一般工作會議的紀錄時，下列哪一種寫法最恰當？',
      '客觀扼要記錄討論要點和議定事項', ['盡量逐字記下每位與會者的全部發言', '只記錄最終決定，刪去所有討論要點', '附上紀錄人員對各項意見的可行性評語'],
      '會議紀錄應真實、客觀、扼要，記錄討論要點、決定和跟進事項，一般無須逐字記錄，也不應加入紀錄人員的主觀評價。'],
    ['會議紀錄擬稿完成後，一般應先經過哪一個步驟才正式存檔？',
      '交與會者或主持會議者核實確認', ['由紀錄人員自行簽署後直接存檔', '交檔案管理人員審定決議是否恰當', '先發給部門全體人員傳閱一個月'],
      '會議紀錄須經與會者或主持人核實，確認內容與會議實況相符後才定稿存檔，以確保紀錄準確可靠。'],
  ],
  fileformat: [
    ['要把一份名單從舊系統匯出，再匯入另一套不同的資料庫系統，只須保留純文字的表格數據。下列哪一種格式最通用？',
      'CSV', ['DOCX', 'PNG', 'PPTX'],
      'CSV 以逗號分隔欄位，是純文字的表格格式，絕大多數試算表和資料庫軟件都能讀取，適合在不同系統之間交換數據。'],
    ['把一個包含公式、多個工作表和圖表的 Excel 活頁簿另存為 CSV 格式，會有甚麼結果？',
      '只保留目前工作表的數值資料', ['完整保留所有工作表和公式', '保留公式但失去全部工作表名稱', '檔案會自動轉為唯讀的 PDF'],
      'CSV 是單一表格的純文字格式，不支援多個工作表、公式、格式設定和圖表。要完整保留這些內容，應使用 XLSX 等活頁簿格式。'],
    ['需要把二十多份文件一次過以電郵附件寄出，並希望減少總容量和保持為單一附件。最適宜怎樣處理？',
      '把文件壓縮成一個 ZIP 檔', ['把每份文件轉成 BMP 圖片', '把文件副檔名逐一改為 .zip', '把所有文件內容貼入電郵正文'],
      'ZIP 可把多個檔案打包成一個壓縮檔，通常能減少容量，也方便傳送。只更改副檔名並不會壓縮檔案。'],
    ['部門標誌需要在名片和大型展板上同樣清晰顯示，放大後不失真。最適宜保存哪一種格式的原稿？',
      'SVG 向量圖', ['JPG 點陣圖', 'BMP 點陣圖', 'GIF 點陣圖'],
      'SVG 是向量圖格式，以數學方式描述圖形，任意縮放都能保持清晰。JPG、BMP、GIF 屬點陣圖，放大後會出現鋸齒或模糊。'],
    ['需要一張背景透明的圖示，放在不同顏色的網頁背景上。下列哪一種格式最合適？',
      'PNG', ['JPG', 'BMP', 'CSV'],
      'PNG 支援透明背景，而且採用無損壓縮，適合圖示和標誌。JPG 不支援透明背景。'],
    ['收到一份掃描成影像的紙本合約 PDF，想把其中文字轉為可搜尋和複製的文字。應使用哪一種技術？',
      '光學字元識別（OCR）', ['檔案壓縮技術（ZIP）', '虛擬私人網絡（VPN）', '統一資源定位（URL）'],
      '掃描所得的 PDF 每頁只是影像。光學字元識別（OCR）能辨認影像中的文字，轉換成可搜尋、可複製的文字。'],
    ['同事把檔案「報告.docx」的副檔名直接改成「報告.pdf」。最可能出現甚麼情況？',
      '檔案實際格式不變，可能無法正常開啟', ['檔案內容會自動轉換成真正的 PDF', '檔案會變成唯讀並自動加上密碼', '檔案容量會因改名而明顯減少'],
      '副檔名只標示檔案類型，改名不會轉換內容。要得到 PDF，應使用「另存新檔」或匯出功能進行轉換。'],
  ],
  email: [
    ['部門以一封電郵通知五十名互不相識的活動參加者，並要避免他們看到彼此的電郵地址。參加者的地址應放在哪一欄？',
      '密件副本（BCC）', ['副本（CC）', '收件人（To）', '主旨（Subject）'],
      '放在密件副本（BCC）欄的地址不會向其他收件人顯示，可保障參加者的個人資料。收件人和副本欄的地址則所有收件人都能看到。'],
    ['你發信請另一部門的陳先生跟進一項工作，同時希望自己的主管公開知悉此事，但主管無須處理。下列哪一種安排最適當？',
      '陳先生放收件人欄，主管放副本（CC）欄', ['主管放收件人欄，陳先生放副本（CC）欄', '兩人都放在密件副本（BCC）欄', '陳先生放收件人欄，主管放密件副本欄'],
      '收件人欄填寫需要採取行動的人；副本（CC）欄用於讓相關人士知悉，各方都能看到誰收到副本。密件副本會隱藏收信人，不符合公開知悉的要求。'],
    ['甲發信給乙，副本（CC）給丙，密件副本（BCC）給丁。下列哪一項正確？',
      '乙知道丙收到此信，但不知道丁也收到', ['乙知道丁收到此信，但不知道丙也收到', '丙同時知道乙和丁都收到此信', '丁看不到乙是此信的收件人'],
      '收件人和副本欄的地址對所有收信人公開，密件副本欄的地址則被隱藏。因此乙只看得到丙，丁則能看到乙和丙。'],
    ['你收到一封發給三十名同事的通知電郵，只想向寄件人確認自己會出席。最適宜使用哪一個功能？',
      '回覆', ['全部回覆', '轉寄', '以附件轉寄'],
      '「回覆」只寄給寄件人。使用「全部回覆」會把只與寄件人有關的內容發給所有人，造成不必要的滋擾。'],
    ['下列哪一個公務電郵主旨最恰當？',
      '「請於5月8日前提交第二季培訓計劃」', ['「有關一些事項的通知，請各位同事查收」', '「急件！關於上次提過的那件事的跟進」', '「行政財政處某某同事發出的電子郵件」'],
      '主旨應具體點出事項和要求，有期限的可一併寫明，方便收件人判斷緩急和日後搜尋。'],
    ['要把一封載有多輪內部討論的電郵轉寄給外部機構前，最應先做甚麼？',
      '檢查並刪去不宜外傳的內部內容', ['把主旨改為「緊急」以提醒對方', '把所有內部同事加入副本欄', '把整串電郵內容轉成圖片寄出'],
      '轉寄會連同先前的往來內容一併送出。轉寄給外部人士前，必須檢查並移除內部討論、個人資料等不宜外傳的內容。'],
    ['你將休假兩星期，期間由同事代理職務。為免來信者久候，最適當的安排是甚麼？',
      '設定自動回覆，列明假期及代理人資料', ['把郵箱密碼交給代理人，由其代為登入', '休假結束後逐一回覆並解釋延誤的原因', '把來信自動轉寄到私人郵箱以便查看'],
      '自動回覆可讓來信者即時知道你不在辦公室，並聯絡代理人。交出密碼或把公務郵件轉往私人郵箱都違反安全規定。'],
    ['發現剛寄出的公務電郵誤附了另一名市民的申請表。最適當的做法是甚麼？',
      '立即通知收件人刪除，並向上級報告', ['在自己的寄件備份中刪除該電郵', '再寄一封正確的電郵，不作任何說明', '等待收件人提出後才決定是否處理'],
      '誤發個人資料屬資料外洩事故，應立即要求收件人刪除，並按程序向上級或負責人員報告，以評估影響和採取補救措施。'],
  ],
  records: [
    ['收發人員收到一封寄給部門的公函後，一般首先辦理哪一項手續？',
      '登記收文編號和收文日期', ['把公函直接歸入檔案室', '擬寫覆函並寄回發函部門', '影印多份分發給全體人員'],
      '收文一般先登記編號和日期，再按其內容分送主管或負責單位處理，辦結後才歸檔。登記可確保文件去向有跡可循。'],
    ['把同一宗申請的來往函件、報告和批示集中存放在同一卷宗。這種整理方式主要依據甚麼？',
      '按事項或個案分類', ['按文件紙張大小分類', '按經辦人姓氏筆劃分類', '按文件所用語言分類'],
      '把同一事項的全部文件集中成卷，能完整反映事情的來龍去脈，方便跟進和查閱。'],
    ['一批保存期已屆滿的部門檔案，應如何處理？',
      '依程序鑑定，經批准後方可銷毀', ['期滿當日由經辦人員直接銷毀', '掃描存檔後即可自行銷毀原件', '一律移交澳門檔案館作永久保存'],
      '檔案保存期屆滿後，須按既定程序處理：具保存價值的移交或繼續保存，可銷毀的經批准後以安全方式銷毀並作記錄，經辦人員不得自行處置。'],
    ['同事借閱一份人事卷宗。檔案管理人員最應做甚麼？',
      '核實權限並登記借閱人和日期', ['核對工作證後即可借出，無須登記', '登記借閱人姓名後即可借給任何人', '先借出卷宗，歸還時再補辦手續'],
      '人事卷宗載有個人資料，借閱前須核實權限，並記錄借閱人、日期和歸還情況，確保責任清晰、檔案不致散失。'],
    ['下列哪一種電子檔案命名方式最便於按時間排序和查找？',
      '2026-03-15_會議紀錄_v1', ['15-03-2026_會議紀錄_v1', '會議紀錄_最終版_三月十五', '三月_會議紀錄_2026_新版'],
      '以「年-月-日」開頭，再加上內容名稱和版本號，按檔名排序時便會自動依時間先後排列。以日或月份開頭則無法正確排序。'],
    ['多名同事共同修改一份計劃書，經常弄不清哪個才是最新版本。最有效的改善方法是甚麼？',
      '集中存放並訂立統一的版本編號規則', ['各人在自己電腦保存一份並各自修改', '每次修改後都以電郵發給全體人員', '所有版本一律使用完全相同的檔名'],
      '集中存放配合統一的版本編號和修改紀錄，可確保大家使用同一份最新文件，也便於追溯修改。'],
    ['為防範火災或勒索軟件令電子檔案全部遺失，下列哪一種備份安排最穩妥？',
      '定期備份，並把其中一份存放在另一地點', ['把檔案複製到同一部電腦的另一個文件夾', '每年備份一次，存放在同一辦公室的硬碟', '只依靠電腦的資源回收筒還原檔案'],
      '有效的備份應定期進行、保留多份，並最少有一份存放在異地或離線環境，同時定期測試能否還原。'],
  ],
  security: [
    ['收到一封自稱來自系統管理員的電郵，要求在一小時內點擊連結並輸入帳戶密碼，否則停用帳戶。最適當的處理方法是甚麼？',
      '不點擊連結，循官方途徑核實並報告', ['先點擊連結查看網頁，確認可疑才報告', '直接回覆該電郵，詢問寄件人是否屬實', '輸入一個舊密碼試探網站是否真確'],
      '這是典型的網絡釣魚。不應點擊連結或提供任何密碼，應透過已知的官方聯絡途徑核實，並通知負責網絡安全的人員。'],
    ['在辦公室門外拾獲一個來歷不明的 USB 記憶體。最適當的做法是甚麼？',
      '交給負責人員處理，切勿插入電腦', ['插入電腦查看內容，以便找出物主', '用防毒軟件掃描後便可開啟檔案', '在公用電腦上格式化後再行使用'],
      '來歷不明的 USB 裝置可能藏有惡意程式，插入任何辦公電腦都有風險，防毒掃描也不保證安全，應交由負責人員處理。'],
    ['工作人員需要暫時離開座位到另一樓層開會。離開前應怎樣處理正在使用的電腦？',
      '鎖定電腦螢幕', ['把視窗縮到最小', '只關掉顯示器電源', '把螢幕轉向牆壁'],
      '鎖定螢幕後須重新驗證身份才能使用，可防止他人趁機查看或更改資料。關掉顯示器或縮小視窗都不能阻止他人操作。'],
    ['部門為同事開設系統帳戶時，只授予其執行職務所需的最少權限。這做法主要體現哪一項原則？',
      '最小權限原則', ['權責分離原則', '預設開放原則', '單一登入原則'],
      '最小權限原則指使用者只獲授予完成工作所必需的權限，可減少誤用和帳戶被盜後造成的損害。'],
    ['登入系統時除輸入密碼外，還須輸入手機收到的一次性驗證碼。這種安排的主要好處是甚麼？',
      '即使密碼外洩，他人也較難登入', ['使用者此後無須再更換或保護密碼', '可以完全防止電腦感染惡意程式', '登入後傳送的檔案會自動加密'],
      '雙重認證結合「所知的密碼」和「所持有的裝置」。攻擊者只取得密碼，仍難以通過第二重驗證。'],
    ['必須以電郵向外傳送載有個人資料的檔案時，下列哪一種做法較安全？',
      '為檔案加密，並以另一途徑告知密碼', ['為檔案加密，並把密碼寫在同一封電郵', '把檔案壓縮成不設密碼的 ZIP 檔', '在電郵主旨註明「機密」便可直接傳送'],
      '加密可保護檔案內容，密碼經電話或短訊等另一途徑傳遞，即使電郵被截取或寄錯，他人也不能輕易開啟檔案。'],
    ['同事發現辦公電腦突然出現勒索訊息，大量檔案無法開啟。首先應怎樣做？',
      '中斷網絡連線並立即通報', ['把其餘檔案複製到共用磁碟機', '自行重裝系統，然後繼續工作', '依照指示聯絡對方查詢解鎖方法'],
      '懷疑感染勒索軟件時，應先中斷網絡連線以阻止擴散，並立即通知技術人員處理。複製檔案可能令感染擴散，自行重裝系統則會破壞追查所需的證據。'],
  ],
  privacy: [
    ['某部門為報名參加講座的市民收集資料，報名表同時要求填寫宗教信仰和收入。這做法最可能違反哪一項個人資料處理原則？',
      '資料應適當及不超越收集目的', ['資料應保持準確並適時更新', '資料保存期間不應超過所需時間', '處理資料時應採取保安措施'],
      '《個人資料保護法》要求個人資料須適合、適當及不超越收集目的。講座報名一般無須收集宗教信仰和收入。'],
    ['根據澳門《個人資料保護法》，下列哪一項屬於敏感資料？',
      '健康狀況', ['辦公電話', '職銜', '工作電郵地址'],
      '與健康和性生活、政治信仰、宗教信仰、種族和民族本源等有關的個人資料屬敏感資料，原則上禁止處理，符合法定例外情況者除外。'],
    ['市民發現部門紀錄中自己的地址有誤，要求更正。這是行使《個人資料保護法》下的哪一項權利？',
      '查閱和更正的權利', ['不受自動化決定約束的權利', '獲得損害賠償的權利', '拒絕資料跨境轉移的權利'],
      '資料當事人享有查閱權，可查閱與自身有關的資料，並要求更正不準確或不完整的資料。'],
    ['一名曾處理大量申請人資料的工作人員已經離職。他對在職時知悉的個人資料負有甚麼責任？',
      '離職之後仍然負有保密義務', ['離職後保密義務隨即終止', '離職滿一年後便可自由披露', '只要不收取報酬便可披露'],
      '《個人資料保護法》規定，在履行職務時知悉所處理個人資料的人士，即使職務終止後亦負有職業保密義務。'],
    ['部門為統計服務使用情況而收集的電話號碼，其後有同事建議轉交某商戶作推廣之用。下列判斷哪一項正確？',
      '偏離原收集目的，不應轉交', ['資料由政府持有，可自由轉交', '只要商戶在澳門註冊便可轉交', '先刪去姓名便可轉交電話號碼'],
      '個人資料須為特定、明確、正當的目的而收集，其後的處理不得偏離該目的。電話號碼本身仍可識別當事人。'],
    ['需要棄置載有市民身份證副本的過期紙本文件，並已獲准銷毀。應如何處理？',
      '以碎紙機切碎或交指定機構銷毀', ['撕成兩半後放入廢紙回收箱', '把文件密封在公文袋內再棄置路旁', '塗去姓名後當作內部草稿用紙'],
      '載有個人資料的文件須以不能還原的方式銷毀，例如使用碎紙機或交由指定機構銷毀，並按規定記錄。'],
  ],
  reception: [
    ['市民到櫃枱查詢的事項屬另一部門的職責。接待人員最適當的做法是甚麼？',
      '說明負責部門，並提供地址和聯絡方法', ['告知不屬本部門範圍，請市民自行查找', '先收下申請文件，有空時再轉交', '憑印象代另一部門答覆審批結果'],
      '接待人員應以禮待人並提供協助。事項不屬本部門職責時，宜清楚指引市民前往有權限的部門，避免市民奔波。'],
    ['根據《行政程序法典》，私人因可宥恕的錯誤，在限期內向無權限的機關提出申請。該機關應怎樣處理？',
      '依職權轉交有權限機關，並通知該私人', ['把文件退回私人，要求其向別處重新提交', '依職權轉交有權限機關，無須通知私人', '受理該申請，並代有權限機關作出決定'],
      '《行政程序法典》規定，遇有可宥恕的錯誤，機關應依職權將文件送交有權限的機關，並將此事通知私人。'],
    ['市民遞交的申請表漏填了一項必要資料，而他本人正在櫃枱前。工作人員最適當的做法是甚麼？',
      '即場指出遺漏之處，請他補正', ['不作說明，直接把申請表退回', '收下後不作處理，等候他來查詢', '由工作人員代他估計並填上資料'],
      '申請有缺陷時應請申請人補正。申請人在場時即時指出，可節省雙方時間；工作人員不得代為填寫未經確認的資料。'],
    ['一名市民因輪候多時而在櫃枱大聲抱怨。接待人員首先應怎樣回應？',
      '保持冷靜，耐心聆聽並了解其需要', ['立即反駁，指出輪候是市民自己來遲', '不予理會，繼續接待下一位市民', '為盡快平息事件，答應其一切要求'],
      '處理投訴應先保持冷靜、耐心聆聽，讓對方感到受重視，再了解具體問題並在規定範圍內協助解決。'],
    ['接聽電話時，來電者查詢的技術問題超出你所知的範圍。最適當的做法是甚麼？',
      '記下內容和聯絡方法，轉交同事跟進', ['參考類似個案，先給對方一個估計答案', '請對方改以書面來函，才可獲得處理', '告知對方自行瀏覽部門網頁尋找答案'],
      '不確定答案時不應猜測。應記錄查詢內容和來電者的聯絡方法，轉交負責同事跟進，確保對方得到準確答覆。'],
    ['有人來電自稱是某申請人的朋友，查詢該申請的審批進度和申請人住址。工作人員應怎樣做？',
      '在未能核實身份和權限前拒絕提供', ['對方能說出申請人全名便可提供', '只提供審批進度，住址則要書面申請', '請對方留下姓名後便可全部提供'],
      '申請資料涉及個人私隱。提供前必須核實查詢者的身份和是否獲授權，不能單憑對方自稱的關係披露。'],
    ['市民在櫃枱遞交申請後要求取回收據。根據《行政程序法典》，下列哪一項正確？',
      '市民有權要求發給證明已遞交的收據', ['只有繳付了費用的申請才可獲發收據', '須待申請獲批准後才補發收據', '是否發出收據完全由接待人員決定'],
      '《行政程序法典》規定，利害關係人得要求發給證明已遞交申請的收據，收據可在申請的複本或影印本上作成。'],
    ['為同事記下一個電話口訊。下列哪一組內容最完整有用？',
      '來電者、事由、回電號碼及來電時間', ['來電者姓名、所屬單位及來電時間', '來電事由、緊急程度及接聽人姓名', '回電號碼、通話長度及接聽部門'],
      '完整的口訊應包括來電者是誰、所為何事、如何回覆和來電時間，讓同事無須猜測便能跟進。'],
  ],
  word: [
    ['要為一百名學員發出內容相同、只有姓名和地址不同的邀請信，名單已存放在 Excel。最有效率的做法是甚麼？',
      '使用合併列印', ['使用尋找及取代', '使用自動校正', '逐封複製再修改'],
      '合併列印把 Word 主文件與 Excel 等資料來源連結，自動把每筆紀錄的姓名、地址填入對應位置，批量產生個人化信件。'],
    ['主管審閱同事草擬的文件時，希望對方清楚看到每一處增刪，並可逐項接受或拒絕。應使用哪一項功能？',
      '追蹤修訂', ['合併列印', '自動校正', '限制編輯'],
      '「追蹤修訂」會標記所有插入、刪除和格式變更，之後可逐項接受或拒絕。'],
    ['一份長篇報告需要在修改章節後快速更新目錄和頁碼。撰寫時應先做好哪一項準備？',
      '為章節標題套用標題樣式', ['把章節標題手動加粗加大', '在每章之間加入多個空行', '把章節標題放進文字方塊'],
      'Word 的自動目錄依據標題樣式產生。套用標題樣式後，章節或頁碼有變動時只需更新目錄。'],
    ['一份直向的 Word 報告中，只有其中一頁需要改為橫向以容納寬表格。應先在該頁前後插入甚麼？',
      '分節符號', ['分欄符號', '分頁符號', '定位字元'],
      '紙張方向、邊界等版面設定以「節」為單位。在該頁前後插入分節符號，使它自成一節，便可單獨改為橫向。分頁符號只會換頁，前後仍屬同一節。'],
    ['希望 Word 文件每一頁底部都自動顯示頁碼。最適宜把頁碼插入在哪裏？',
      '頁尾', ['註腳', '交互參照', '目錄'],
      '頁尾位於每頁底部，內容會在各頁重複出現，適合放置自動更新的頁碼。註腳是針對個別位置的註解。'],
  ],
  excel: [
    ['在 Excel 輸入以 0 開頭的檔案編號「00127」，並希望保留前面的兩個 0。輸入前可把儲存格設為哪一種格式？',
      '文字', ['數值', '百分比', '貨幣'],
      '數值格式會把開頭的 0 去掉。先把儲存格設為文字格式，Excel 便會原樣保留「00127」。'],
    ['Excel 某儲存格的公式原本是 =B2+C2，後來 C 欄整欄被刪除，儲存格顯示哪一種錯誤？',
      '#REF!', ['#DIV/0!', '#NAME?', '#N/A'],
      '#REF! 表示公式引用了已不存在的儲存格。#DIV/0! 是除以零，#NAME? 是無法識別公式中的名稱。'],
    ['要讓「逾期日數」大於 30 的儲存格自動顯示紅色，並在數值改變後自動更新。應使用哪一項功能？',
      '條件格式', ['資料驗證', '凍結窗格', '移除重複項'],
      '條件格式（Conditional Formatting）會按指定條件自動套用格式，數值改變時格式亦隨之更新。資料驗證則用於限制可輸入的內容。'],
    ['希望同事在「部門」一欄只能從預設的下拉清單中選擇，避免輸入不一致的名稱。應使用哪一項功能？',
      '資料驗證', ['合併儲存格', '自動篩選', '小計'],
      '資料驗證（Data Validation）可限制儲存格可輸入的內容，並提供下拉清單，確保資料輸入一致。'],
    ['一份有數百行紀錄的工作表，向下捲動時希望首行標題一直保持可見。應使用哪一項功能？',
      '凍結窗格', ['隱藏格線', '保護工作表', '設定列印範圍'],
      '「凍結窗格」可把標題所在的位置固定，捲動瀏覽其餘資料時標題仍然可見。'],
    ['要從數千筆開支紀錄中，快速按部門和月份匯總金額，並可隨時調整分析角度。最適合使用哪一項工具？',
      '樞紐分析表', ['凍結窗格', '選擇性貼上', '拼字檢查'],
      '樞紐分析表能迅速按不同欄位分類、匯總大量資料，拖放欄位即可改變分析角度，無須逐一編寫公式。'],
    ['在 Excel 對一份名單使用「篩選」，只顯示財務處的人員。其他人員的紀錄會怎樣？',
      '暫時隱藏，清除篩選便會重現', ['已被刪除，須用復原功能取回', '被自動移到另一個新工作表', '仍會顯示，但改以灰色字標示'],
      '篩選只是暫時隱藏不符合條件的紀錄，資料本身不受影響，清除篩選條件後便會全部重新顯示。'],
  ],
  powerpoint: [
    ['要令一份簡報的每張投影片都在相同位置顯示部門標誌，並方便日後一次過更換。最適宜在哪裏加入標誌？',
      '投影片母片', ['備忘稿頁面', '講義母片', '首張投影片'],
      '投影片母片控制整份簡報的統一版面。在母片加入或更換標誌，所有套用該母片的投影片都會同步更新。'],
    ['講者希望在簡報時看到提示文字，但不讓觀眾在投影畫面上看到。應把提示寫在哪裏？',
      '備忘稿', ['投影片頁尾', '投影片母片', '版面配置區'],
      '備忘稿供講者記錄提示，使用簡報者檢視畫面時只有講者看到，觀眾看到的投影畫面不會顯示。'],
    ['要展示某部門過去十年每年開支的變化趨勢，下列哪一種圖表最合適？',
      '折線圖', ['圓形圖', '雷達圖', '組織結構圖'],
      '折線圖最適合顯示數值隨時間變化的趨勢。圓形圖適合顯示單一時點各部分佔整體的比例。'],
    ['要展示某年度預算中五個開支項目各佔總額的比例，下列哪一種圖表最合適？',
      '圓形圖', ['折線圖', '散佈圖', '股價圖'],
      '圓形圖把整體分成若干部分，能直觀顯示各項目佔總額的比例，適合項目不多的組成分析。'],
    ['在 PowerPoint 中，想讓投影片上的要點在講者按下滑鼠時逐項出現。應設定甚麼？',
      '動畫效果', ['投影片大小', '佈景主題色彩', '講義母片'],
      '動畫效果可控制同一張投影片內個別物件出現的方式和次序，讓要點逐項顯示。'],
  ],
}

export const questions260 = [
  ...fixedBank({ examType: '260', category: 'chart', topics: fixed260 }),
  ...generateBank({ examType: '260', category: 'chart', perTopic: 9, topics: topics260 }),
]
