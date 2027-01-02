// Logic question bank for the 430 and 260 exams.
// Parametric items are solved in code; puzzles are accepted only when full
// enumeration of the solution space leaves exactly one answer.
import { generateBank, fixedBank, createRng } from '../lib/build.js'

const range = (n, f = (i) => i) => Array.from({ length: n }, (_, i) => f(i))
const sum = (xs) => xs.reduce((a, b) => a + b, 0)
const uniq = (xs) => [...new Set(xs)]
const list = (xs) => xs.join('、')
const CN = ['零', '一', '兩', '三', '四', '五', '六', '七', '八', '九', '十']
const ORD = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十']
const signed = (n) => (n < 0 ? `− ${-n}` : `+ ${n}`)
const num = (n) => (n < 0 ? `−${-n}` : String(n))
const stepText = (d) => (d < 0 ? `減 ${-d}` : `加 ${d}`)
const clues = (xs) => xs.map((c, i) => `（${i + 1}）${c.text}`).join('\n')

const NAMES = ['甲', '乙', '丙', '丁', '戊', '己']
const PEOPLE = ['陳先生', '李小姐', '黃先生', '梁小姐', '何先生', '林小姐', '吳先生', '鄭小姐', '劉先生', '張小姐', '周先生', '馮小姐', '葉先生', '蘇小姐', '高先生', '譚小姐']

// ---------------------------------------------------------------- series core

const diffs = (s) => s.slice(1).map((v, i) => v - s[i])
const allEq = (xs) => xs.every((v) => v === xs[0])
const isArith = (s) => allEq(diffs(s))
const isGeom = (s) => s.every((v) => v !== 0) && s.slice(2).every((v, i) => v * s[i] === s[i + 1] * s[i + 1])
const isQuad = (s) => isArith(diffs(s))
const isAffine = (s) => {
  const d = diffs(s)
  return d.slice(2).every((v, i) => v * d[i] === d[i + 1] * d[i + 1])
}
const isFib = (s) => allEq(s.slice(2).map((v, i) => v - s[i + 1] - s[i]))
const isFibDiff = (s) => s.slice(2).every((v, i) => v === s[i] - s[i + 1])
const isTrib = (s) => s.slice(3).every((v, i) => v === s[i] + s[i + 1] + s[i + 2])
const isProd = (s) => s.slice(2).every((v, i) => v === s[i] * s[i + 1])
const sameOp = (pairs) =>
  allEq(pairs.map(([a, b]) => b - a)) ||
  (pairs.every(([a, b]) => a !== 0 && b !== 0) && pairs.every(([a, b]) => b * pairs[0][0] === a * pairs[0][1]))
const isAlt = (s, k = 2) => {
  const pairs = s.slice(1).map((v, i) => [s[i], v])
  return range(k).every((r) => sameOp(pairs.filter((_, i) => i % k === r)))
}
const isInter = (s, test) => test(s.filter((_, i) => i % 2 === 0)) && test(s.filter((_, i) => i % 2 === 1))
const simple = (s) => isArith(s) || isGeom(s)
const isPower = (s, p) => {
  for (let n = 1; n <= 15; n++) {
    const c = s[0] - n ** p
    if (Math.abs(c) > 12) continue
    for (const dir of [1, -1]) {
      if (n + dir * (s.length - 1) < 0) continue
      if (s.every((v, i) => v === (n + dir * i) ** p + c)) return true
    }
  }
  return false
}

// Each family lists how many terms it needs before a fit counts as a real rival.
const FAMILIES = [
  [4, isArith],
  [4, isGeom],
  [5, isQuad],
  [5, isAffine],
  [5, isFib],
  [5, isFibDiff],
  [6, isTrib],
  [5, isProd],
  [6, (s) => isAlt(s, 2)],
  [7, (s) => isInter(s, simple)],
  [5, (s) => isPower(s, 2)],
  [5, (s) => isPower(s, 3)],
]

/** True when some standard rule fits the shown terms but disagrees with the key. */
function ambiguous(seq, gap, candidates) {
  const families = FAMILIES.filter(([min]) => seq.length >= min).map(([, f]) => f)
  const trial = [...seq]
  const rivals = (v) => {
    if (v === seq[gap]) return false
    trial[gap] = v
    return families.some((f) => f(trial))
  }
  if (candidates.some(rivals)) return true
  // Every family here is pinned down by a few terms, so the rival value, if any,
  // lies among the extrapolations from neighbouring terms.
  const known = seq.map((v, i) => [i, v]).filter(([i]) => i !== gap)
  const guesses = new Set()
  const at = (i) => (i === gap || i < 0 || i >= seq.length ? undefined : seq[i])
  for (const [i, a] of known) {
    for (const [j, b] of known) {
      if (i >= j) continue
      const slope = (b - a) / (j - i)
      guesses.add(a + slope * (gap - i))
      if (a > 0 && b > 0) guesses.add(Math.round(a * (b / a) ** ((gap - i) / (j - i))))
      for (const [k, c] of known) {
        if (k <= j) continue
        // quadratic through three points
        const q = (a * (gap - j) * (gap - k)) / ((i - j) * (i - k)) + (b * (gap - i) * (gap - k)) / ((j - i) * (j - k)) + (c * (gap - i) * (gap - j)) / ((k - i) * (k - j))
        guesses.add(Math.round(q))
        // geometric differences through three equally spaced points
        if (j - i === k - j && b !== a && c !== b) {
          const r = (c - b) / (b - a)
          if (r > 0 && r !== 1) {
            const lim = a + (b - a) / (1 - r)
            guesses.add(Math.round(lim + (a - lim) * r ** ((gap - i) / (j - i))))
          }
        }
      }
    }
  }
  const [m3, m2, m1, p1, p2, p3] = [-3, -2, -1, 1, 2, 3].map((d) => at(gap + d))
  const m4 = at(gap - 4)
  const p4 = at(gap + 4)
  const add = (...xs) => xs.forEach((x) => Number.isFinite(x) && guesses.add(x))
  add(m1 + m2, m2 - m1, m1 * m2, m1 + m2 + m3, p1 - m1, p2 - p1, m1 - p1, p1 + p2, p1 / m1, p2 / p1, p1 - m1 - m2, p2 - p1 - m1, p3 - p2 - p1)
  add(m1 + (m3 - m4), (m1 * m3) / m4, p1 - (p3 - p2), (p1 * p2) / p3, m1 + (p2 - p1), (m1 * p2) / p1, p1 - (m1 - m2), (p1 * m2) / m1, m1 + (p4 - p3))
  for (let i = 2; i + 1 < seq.length; i++) {
    const c = at(i) - at(i - 1) - at(i - 2)
    if (Number.isFinite(c)) add(m1 + m2 + c, p1 - m1 - c, p2 - p1 - c)
  }
  return [...guesses].some((v) => Number.isInteger(v) && rivals(v))
}

function numWrong(rng, answer, preferred, { min = -Infinity, spread = 1, avoid = [] } = {}) {
  const ok = (v) => Number.isInteger(v) && v !== answer && v >= min && !avoid.includes(v)
  const good = uniq(preferred.filter(ok))
  const step = Math.max(1, Math.round(spread))
  const filler = rng.shuffle([1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6]).map((k) => answer + k * step).filter(ok)
  const pool = uniq([...good, ...filler])
  const picked = pool.slice(0, 2)
  // Choose the last distractor so the key's rank among the options varies.
  const wantLow = rng.next() < 0.5
  const rest = pool.slice(2)
  const third = rest.find((v) => (v < answer) === wantLow) ?? rest[0]
  if (third !== undefined) picked.push(third)
  return picked
}

const seenSeries = new Set()
const freshSeries = (key) => {
  if (seenSeries.has(key)) return false
  seenSeries.add(key)
  return true
}

function seriesItem(rng, seq, explanation, preferred, gap = seq.length - 1) {
  if (seq.some((v) => !Number.isInteger(v) || v < 0 || v > 2000)) return null
  const key = seq.slice(0, 4).join()
  const shape = `${seq.length}:${diffs(seq).slice(0, 4).join()}`
  if (seenSeries.has(key) || seenSeries.has(shape)) return null
  if (ambiguous(seq, gap, preferred.filter(Number.isInteger))) return null
  freshSeries(key)
  freshSeries(shape)
  const shown = seq.map((v, i) => (i === gap ? '？' : num(v))).join('，')
  const answer = seq[gap]
  const d = Math.abs(seq[seq.length - 1] - seq[seq.length - 2])
  const spread = d > 60 ? 6 : d > 20 ? 2 : 1
  const near = preferred.filter((v) => Math.abs(v - answer) <= Math.max(30, Math.abs(answer) * 1.2))
  const wrong = numWrong(rng, answer, near, { min: 1, spread, avoid: [seq[gap - 1], seq[gap + 1]] })
  return {
    question: `${gap === seq.length - 1 ? '找出下列數列的規律，「？」處應填上哪個數？' : '下列數列按某一規律排列，「？」處應填上哪個數？'}\n${shown}`,
    answer: num(answer),
    wrong: wrong.map(num),
    explanation,
  }
}

const build = (start, n, next) => {
  const s = [start]
  while (s.length < n) s.push(next(s[s.length - 1], s.length - 1, s))
  return s
}
const showDiffs = (s) => diffs(s).map(num).join('、')
const tail = (s) => s[s.length - 1]
const prev = (s, k = 1) => s[s.length - 1 - k]

function seconddiff(rng, hard, v) {
  const kinds = hard ? ['geomdiff', 'third', 'shrink', 'sqdiff', 'neg'] : ['grow', 'grow', 'fall']
  const kind = kinds[v % kinds.length]
  if (kind === 'grow' || kind === 'fall' || kind === 'neg') {
    const k = kind === 'grow' ? rng.int(1, 6) : kind === 'fall' ? -rng.int(1, 4) : -rng.int(2, 4)
    const d0 = kind === 'grow' ? rng.int(1, 9) : kind === 'fall' ? -rng.int(1, 6) : rng.int(7, 14)
    const a = kind === 'fall' ? rng.int(120, 200) : rng.int(2, 40)
    const s = build(a, 6, (x, i) => x + d0 + k * i)
    const d = tail(s) - prev(s)
    if (kind === 'fall') {
      return seriesItem(rng, s, `數列遞減，每次減少的量依次為 ${list(diffs(s.slice(0, 5)).map((x) => -x))}，逐次多減 ${-k}。所以下一步減 ${-d}：${prev(s)} − ${-d} = ${tail(s)}。`,
        [prev(s) + d - k, prev(s) + d + k, prev(s) + d - 2 * k])
    }
    const how = `相鄰兩項之差依次為 ${showDiffs(s.slice(0, 5))}，每個差都比前一個${k > 0 ? '多' : '少'} ${Math.abs(k)}。`
    return seriesItem(rng, s, `${how}下一個差是 ${num(d)}，所以 ${num(prev(s))} ${signed(d)} = ${num(tail(s))}。`,
      [prev(s) + d - k, prev(s) + d + k, prev(s) + d - 2 * k])
  }
  if (kind === 'geomdiff') {
    const r = rng.pick([2, 2, 3])
    const d0 = r === 2 ? rng.int(1, 7) : rng.int(1, 3)
    const s = build(rng.int(1, 30), 6, (x, i) => x + d0 * r ** i)
    const d = tail(s) - prev(s)
    return seriesItem(rng, s, `相鄰兩項之差依次為 ${showDiffs(s.slice(0, 5))}，每次變為前一個差的 ${r} 倍。下一個差是 ${d}，所以 ${prev(s)} + ${d} = ${tail(s)}。`,
      [prev(s) + d / r + (d / r - d / r / r), prev(s) + d / r, prev(s) * 2, prev(s) + d + d / r])
  }
  if (kind === 'third') {
    const t = rng.int(1, 3)
    const e0 = rng.int(1, 4)
    const d0 = rng.int(1, 6)
    const ds = build(d0, 6, (x, i) => x + e0 + t * i)
    const s = build(rng.int(1, 20), 7, (x, i) => x + ds[i])
    const es = diffs(ds)
    return seriesItem(rng, s, `相鄰兩項之差為 ${list(ds.slice(0, 5))}，這些差之間的差為 ${list(es.slice(0, 4))}，每次增加 ${t}。因此下一個二階差是 ${es[4]}，下一個差是 ${ds[5]}，答案為 ${prev(s)} + ${ds[5]} = ${tail(s)}。`,
      [tail(s) - t, tail(s) + t, prev(s) + ds[4], prev(s) + ds[4] + es[2]])
  }
  if (kind === 'shrink') {
    const d0 = rng.pick([32, 48, 64, 80, 96, 112, 128])
    const down = rng.next() < 0.5
    const a = down ? d0 * 2 + rng.int(5, 40) : rng.int(3, 40)
    const s = build(a, 6, (x, i) => x + (down ? -1 : 1) * (d0 / 2 ** i))
    const d = tail(s) - prev(s)
    return seriesItem(rng, s, `相鄰兩項之差依次為 ${showDiffs(s.slice(0, 5))}，差的大小每次減半。下一個差是 ${num(d)}，所以 ${prev(s)} ${signed(d)} = ${tail(s)}。`,
      [prev(s) + 2 * d, prev(s) + 3 * d, prev(s) + d / 2, prev(s) - d])
  }
  const n0 = rng.int(1, 4)
  const s = build(rng.int(2, 30), 6, (x, i) => x + (n0 + i) ** 2)
  const m = n0 + 4
  return seriesItem(rng, s, `相鄰兩項之差依次為 ${showDiffs(s.slice(0, 5))}，即 ${n0} 至 ${m - 1} 的平方。下一個差是 ${m}² = ${m * m}，所以 ${prev(s)} + ${m * m} = ${tail(s)}。`,
    [tail(s) - 2, tail(s) + 2, prev(s) + (m - 1) ** 2, prev(s) + (m + 1) ** 2])
}

function interleaved(rng, hard, v) {
  const n = hard ? rng.pick([7, 8]) : 7
  const kind = hard ? ['geom', 'quad', 'geom'][v % 3] : 'arith'
  const a0 = rng.int(2, 20)
  const da = rng.int(2, 9)
  const b0 = rng.int(40, 90)
  const db = -rng.int(2, 8)
  let A = { f: (i) => a0 + da * i, t: `每次${stepText(da)}` }
  let B = { f: (i) => b0 + db * i, t: `每次${stepText(db)}` }
  if (kind === 'geom') {
    const r = rng.pick([2, 3])
    const g = rng.int(2, r === 2 ? 9 : 5)
    A = { f: (i) => g * r ** i, t: `每次乘 ${r}` }
  }
  if (kind === 'quad') {
    const k = rng.int(1, 3)
    A = { f: (i) => a0 + da * i + (k * i * (i - 1)) / 2, t: `相鄰差由 ${da} 起每次增加 ${k}` }
  }
  if (rng.next() < 0.5 && !(kind === 'quad')) [A, B] = [B, A]
  const len = kind === 'quad' ? 9 : n
  const s = range(len, (i) => (i % 2 ? B : A).f(i >> 1))
  const odd = s.filter((_, i) => i % 2 === 0)
  const even = s.filter((_, i) => i % 2 === 1)
  const inOdd = (len - 1) % 2 === 0
  const own = inOdd ? odd : even
  const other = inOdd ? even : odd
  const shownOdd = inOdd ? odd.slice(0, -1) : odd
  const shownEven = inOdd ? even : even.slice(0, -1)
  const last = prev(own)
  const lastD = last - prev(own, 2)
  const otherD = tail(other) - prev(other)
  return seriesItem(rng, s,
    `這是兩組交錯的數列：第 1、3、5…項為 ${list(shownOdd)}，${A.t}；第 2、4、6…項為 ${list(shownEven)}，${B.t}。「？」是第 ${len} 項，屬於${inOdd ? '前' : '後'}一組，接在 ${last} 之後，應為 ${tail(s)}。`,
    [tail(other) + otherD, last + lastD, tail(other) + lastD, prev(s) + lastD, last - lastD])
}

function alternating(rng, hard, v) {
  const add = (d) => ({ f: (x) => x + d, t: stepText(d), o: signed(d) })
  const mul = (m) => ({ f: (x) => x * m, t: `乘 ${m}`, o: `× ${m}` })
  const half = { f: (x) => x / 2, t: '除以 2', o: '÷ 2' }
  const kind = hard ? ['muladd', 'cycle', 'half', 'mulsub'][v % 4] : ['addsub', 'mulsub', 'addsub', 'muladd'][v % 4]
  let ops
  let a
  if (kind === 'addsub') {
    const up = rng.int(5, 15)
    const dn = rng.int(2, up - 2)
    ops = rng.next() < 0.6 ? [add(up), add(-dn)] : [add(-up), add(dn)]
    a = ops[0].f(0) > 0 ? rng.int(3, 40) : rng.int(70, 120)
  } else if (kind === 'mulsub') {
    const m = hard && kind === 'aff' ? rng.pick([2, 3]) : 2
    const c = rng.int(1, 7)
    a = rng.int(Math.ceil(c / (m - 1)) + 1, Math.ceil(c / (m - 1)) + 6)
    ops = [mul(m), add(-c)]
  } else if (kind === 'muladd') {
    ops = [add(rng.int(1, 9)), mul(2)]
    a = rng.int(1, 12)
  } else if (kind === 'cycle') {
    ops = rng.shuffle([add(rng.int(2, 8)), mul(2), add(-rng.int(1, 6))])
    a = rng.int(6, 15)
  } else {
    const c = rng.pick([4, 6, 8, 10, 12, 16, 20])
    a = rng.pick([128, 160, 192, 224, 256, 288, 320]) + c * 2
    ops = [half, add(c)]
  }
  const k = ops.length
  const n = k === 3 ? 9 : rng.pick(hard ? [7, 8] : [6, 7])
  const s = build(a, n, (x, i) => ops[i % k].f(x))
  if (s.some((x) => x <= 0) || uniq(s).length < s.length - 1) return null
  const op = ops[(n - 2) % k]
  const others = ops.filter((o) => o !== op)
  const last = prev(s)
  const text = k === 3 ? `按「${ops.map((o) => o.t).join('、')}」的次序循環運算` : `交替進行「${ops[0].t}」和「${ops[1].t}」`
  return seriesItem(rng, s, `數列${text}。已給出的最後一步是${ops[(n - 3) % k].t}，所以下一步輪到${op.t}：${last} ${op.o} = ${tail(s)}。`,
    [...others.map((o) => o.f(last)), last + (last - prev(s)), last + (last - prev(s, 2)), op.f(prev(s, 2))])
}

const SUP = { 2: '²', 3: '³' }
const off = (c) => (c === 0 ? '' : ` ${signed(c)}`)

function powers(rng, hard, v) {
  const kinds = hard ? ['alt', 'pairsum', 'cubeminus', 'skip', 'altcube'] : ['sq', 'cube', 'sqdown', 'sq']
  const kind = kinds[v % kinds.length]
  const c = rng.pick(hard ? [-3, -2, -1, 1, 2, 3] : [-3, -2, -1, 1, 2, 3, 4, 5])
  if (kind === 'sq' || kind === 'cube' || kind === 'sqdown') {
    const p = kind === 'cube' ? 3 : 2
    const dir = kind === 'sqdown' ? -1 : 1
    const n0 = p === 3 ? rng.int(1, 4) : dir === 1 ? rng.int(2, 8) : rng.int(8, 13)
    const ns = range(5, (i) => n0 + dir * i)
    const s = ns.map((n) => n ** p + c)
    const m = ns[4]
    const d = prev(s) - prev(s, 2)
    return seriesItem(rng, s, `各項都接近${p === 2 ? '平方' : '立方'}數：${ns.slice(0, 4).map((n) => `${n}${SUP[p]}${off(c)}`).join('、')}。下一項為 ${m}${SUP[p]}${off(c)} = ${m ** p}${off(c)} = ${tail(s)}。`,
      [m ** p, m ** p - c, prev(s) + d, (m + dir) ** p + c])
  }
  if (kind === 'alt') {
    const k = rng.int(1, 4)
    const sg = rng.pick([1, -1])
    const n0 = rng.int(2, 8)
    const o = (i) => (i % 2 ? -sg : sg) * k
    const s = range(6, (i) => (n0 + i) ** 2 + o(i))
    const m = n0 + 5
    return seriesItem(rng, s, `各項依次為 ${range(5, (i) => `${n0 + i}²${off(o(i))}`).join('、')}，即連續整數的平方交替${o(0) > 0 ? '加' : '減'} ${k} 和${o(0) > 0 ? '減' : '加'} ${k}。下一項為 ${m}²${off(o(5))} = ${tail(s)}。`,
      [m * m - o(5), m * m, prev(s) + (prev(s) - prev(s, 2))])
  }
  if (kind === 'pairsum') {
    const n0 = rng.int(1, 6)
    const s = range(6, (i) => (n0 + i) ** 2 + (n0 + i + 1) ** 2)
    const m = n0 + 5
    return seriesItem(rng, s, `每項是兩個連續整數的平方和：${range(4, (i) => `${n0 + i}² + ${n0 + i + 1}²`).join('、')}……（相鄰差每次增加 4）。下一項為 ${m}² + ${m + 1}² = ${m * m} + ${(m + 1) ** 2} = ${tail(s)}。`,
      [prev(s) + (prev(s) - prev(s, 2)), 2 * m * m, 2 * (m + 1) ** 2, tail(s) + 4])
  }
  if (kind === 'altcube') {
    const k = rng.int(1, 2)
    const sg = rng.pick([1, -1])
    const n0 = rng.int(2, 3)
    const o = (i) => (i % 2 ? -sg : sg) * k
    const s = range(6, (i) => (n0 + i) ** 3 + o(i))
    const m = n0 + 5
    return seriesItem(rng, s, `各項依次為 ${range(5, (i) => `${n0 + i}³${off(o(i))}`).join('、')}，即連續整數的立方交替${stepText(o(0))} 和${stepText(o(1))}。下一項為 ${m}³${off(o(5))} = ${m ** 3}${off(o(5))} = ${tail(s)}。`,
      [m ** 3 - o(5), m ** 3, prev(s) + (prev(s) - prev(s, 2))])
  }
  if (kind === 'cubeminus') {
    const sg = rng.pick([1, -1])
    const n0 = rng.int(1, 3)
    const s = range(6, (i) => (n0 + i) ** 3 + sg * (n0 + i))
    const m = n0 + 5
    const f = (n) => `${n}³ ${sg > 0 ? '+' : '−'} ${n}`
    return seriesItem(rng, s, `各項依次為 ${range(5, (i) => f(n0 + i)).join('、')}，即 n³ ${sg > 0 ? '+' : '−'} n。下一項為 ${f(m)} = ${m ** 3} ${signed(sg * m)} = ${tail(s)}。`,
      [m ** 3, m ** 3 - sg * m, m ** 3 + sg * (m - 1)])
  }
  const n0 = rng.int(1, 4)
  const s = range(6, (i) => (n0 + 2 * i) ** 2 + c)
  const m = n0 + 10
  return seriesItem(rng, s, `各項依次為 ${range(5, (i) => `${n0 + 2 * i}²${off(c)}`).join('、')}，底數每次增加 2。下一項為 ${m}²${off(c)} = ${tail(s)}。`,
    [m * m, (m - 1) ** 2 + c, prev(s) + (prev(s) - prev(s, 2)), tail(s) - 8])
}

function fibonacci(rng, hard, v) {
  const kind = hard ? ['plus', 'trib', 'prod', 'weighted', 'minus'][v % 5] : ['sum', 'diff', 'sum'][v % 3]
  if (kind === 'sum' || kind === 'plus' || kind === 'minus') {
    const c = kind === 'sum' ? 0 : kind === 'plus' ? rng.int(1, 6) : -rng.int(1, 5)
    const s = [rng.int(kind === 'minus' ? 5 : 1, 12), rng.int(kind === 'minus' ? 6 : 2, 15)]
    while (s.length < 7) s.push(tail(s) + prev(s) + c)
    if (s[0] === s[1] || isQuad(s) || isArith(s)) return null
    const x = prev(s, 2)
    const y = prev(s)
    return seriesItem(rng, s, `由第三項起，每項等於前兩項之和${c ? `再${stepText(c)}` : ''}，例如 ${s[0]} + ${s[1]}${off(c)} = ${s[2]}，${s[1]} + ${s[2]}${off(c)} = ${s[3]}。所以下一項為 ${x} + ${y}${off(c)} = ${tail(s)}。`,
      [x + y, y + (y - x), 2 * y, x + y - c, y + 2 * (y - x)])
  }
  if (kind === 'diff') {
    const f = [rng.int(1, 6), rng.int(2, 9)]
    while (f.length < 7) f.push(tail(f) + prev(f))
    const s = f.reverse()
    if (s[5] >= s[4] || s[6] >= s[5]) return null
    return seriesItem(rng, s, `由第三項起，每項等於前兩項之差（較前一項減較後一項），例如 ${s[0]} − ${s[1]} = ${s[2]}，${s[1]} − ${s[2]} = ${s[3]}。所以下一項為 ${prev(s, 2)} − ${prev(s)} = ${tail(s)}。`,
      [prev(s) - (prev(s, 2) - prev(s)), Math.floor(prev(s) / 2), tail(s) + 2, tail(s) - 1])
  }
  if (kind === 'trib') {
    const s = [rng.int(1, 5), rng.int(1, 6), rng.int(2, 8)]
    while (s.length < 8) s.push(sum(s.slice(-3)))
    const t = s.slice(-4, -1)
    return seriesItem(rng, s, `由第四項起，每項等於前三項之和，例如 ${s.slice(0, 3).join(' + ')} = ${s[3]}，${s.slice(1, 4).join(' + ')} = ${s[4]}。所以下一項為 ${t.join(' + ')} = ${tail(s)}。`,
      [t[1] + t[2], t[2] + (t[2] - t[1]), tail(s) + s[3], 2 * t[2]])
  }
  if (kind === 'prod') {
    const s = [...rng.pick([[1, 2], [1, 3], [1, 4], [2, 2]])]
    while (s.length < 6) s.push(tail(s) * prev(s))
    return seriesItem(rng, s, `由第三項起，每項等於前兩項之積，例如 ${s[1]} × ${s[2]} = ${s[3]}，${s[2]} × ${s[3]} = ${s[4]}。所以下一項為 ${prev(s, 2)} × ${prev(s)} = ${tail(s)}。`,
      [prev(s) * prev(s, 3), prev(s) * 2, tail(s) + prev(s), prev(s) + prev(s, 2), prev(s) * prev(s)])
  }
  const s = [rng.int(1, 5), rng.int(1, 5)]
  while (s.length < 6) s.push(2 * tail(s) + prev(s))
  const x = prev(s, 2)
  const y = prev(s)
  return seriesItem(rng, s, `由第三項起，每項等於前一項的 2 倍再加更前一項，例如 2 × ${s[1]} + ${s[0]} = ${s[2]}，2 × ${s[2]} + ${s[1]} = ${s[3]}。所以下一項為 2 × ${y} + ${x} = ${tail(s)}。`,
    [2 * x + y, x + y, 2 * y, 2 * (x + y)])
}

function missing(rng, hard, v) {
  const kind = hard ? ['aff', 'fib', 'inter', 'quad', 'alt'][v % 5] : ['arith', 'geom', 'quad', 'alt'][v % 4]
  const gap = rng.int(2, 3)
  let s
  let why
  if (kind === 'arith') {
    const d = rng.pick([-1, 1]) * rng.int(6, 17)
    const a = d > 0 ? rng.int(11, 60) : rng.int(100, 180)
    s = range(6, (i) => a + d * i)
    why = `這是等差數列，每項比前一項${d > 0 ? '多' : '少'} ${Math.abs(d)}；${s[gap - 1]} 與 ${s[gap + 1]} 相隔兩步，共相差 ${2 * Math.abs(d)}。所以「？」= ${s[gap - 1]} ${signed(d)} = ${s[gap]}。`
  } else if (kind === 'geom') {
    const r = rng.pick([2, 3])
    const a = rng.int(2, r === 2 ? 15 : 6)
    s = range(6, (i) => a * r ** i)
    const down = rng.next() < 0.4
    if (down) s.reverse()
    why = `這是等比數列，每項${down ? `等於前一項除以 ${r}` : `是前一項的 ${r} 倍`}。所以「？」= ${s[gap - 1]} ${down ? '÷' : '×'} ${r} = ${s[gap]}，而 ${s[gap]} ${down ? '÷' : '×'} ${r} = ${s[gap + 1]} 亦吻合。`
  } else if (kind === 'quad') {
    const k = rng.int(1, hard ? 6 : 4)
    const d0 = rng.int(2, 9)
    s = build(rng.int(2, 30), 7, (x, i) => x + d0 + k * i)
    const ds = diffs(s)
    why = `由已知部分可見相鄰差每次增加 ${k}，完整的差依次為 ${list(ds)}。所以「？」= ${s[gap - 1]} + ${ds[gap - 1]} = ${s[gap]}，再加 ${ds[gap]} 正好得 ${s[gap + 1]}。`
  } else if (kind === 'alt') {
    const up = rng.int(6, 16)
    const dn = rng.int(2, up - 2)
    const m = hard ? 2 : 0
    const a = hard ? rng.int(dn + 2, dn + 8) : rng.int(5, 40)
    s = build(a, 7, (x, i) => (i % 2 ? x - dn : m ? x * m : x + up))
    const first = m ? '乘 2' : `加 ${up}`
    why = `數列交替進行「${first}」和「減 ${dn}」。所以「？」= ${s[gap - 1]} ${(gap - 1) % 2 ? `− ${dn}` : m ? '× 2' : `+ ${up}`} = ${s[gap]}，再運算一步正好得 ${s[gap + 1]}。`
  } else if (kind === 'aff') {
    const c = rng.pick([-3, -2, -1, 1, 2, 3, 5])
    s = build(rng.int(Math.max(1, 2 - c), 9), 7, (x) => 2 * x + c)
    why = `每項等於前一項乘 2 再${stepText(c)}，例如 ${s[0]} × 2${off(c)} = ${s[1]}。所以「？」= ${s[gap - 1]} × 2${off(c)} = ${s[gap]}，而 ${s[gap]} × 2${off(c)} = ${s[gap + 1]} 亦吻合。`
  } else if (kind === 'fib') {
    s = [rng.int(2, 12), rng.int(3, 15)]
    while (s.length < 7) s.push(tail(s) + prev(s))
    why = `由第三項起，每項等於前兩項之和。所以「？」= ${s[gap - 2]} + ${s[gap - 1]} = ${s[gap]}，而 ${s[gap - 1]} + ${s[gap]} = ${s[gap + 1]} 亦吻合。`
  } else {
    const a = rng.int(3, 20)
    const da = rng.int(3, 9)
    const b = rng.int(50, 90)
    const db = rng.int(3, 8)
    s = range(8, (i) => (i % 2 ? b - db * (i >> 1) : a + da * (i >> 1)))
    const g = rng.int(2, 5)
    const own = s.filter((_, i) => i % 2 === g % 2)
    return seriesItem(rng, s, `這是兩組交錯的數列：第 1、3、5、7 項每次加 ${da}，第 2、4、6、8 項每次減 ${db}。「？」是第 ${g + 1} 項，所在一組完整為 ${list(own)}，故應填 ${s[g]}。`,
      [Math.round((s[g - 1] + s[g + 1]) / 2), s[g] + (g % 2 ? -db : da), s[g] - (g % 2 ? -db : da)], g)
  }
  const mid = (s[gap - 1] + s[gap + 1]) / 2
  const d0 = s[1] - s[0]
  return seriesItem(rng, s, why, [Math.round(mid), Math.floor(mid), s[gap - 1] + d0, s[gap] + 2, s[gap] - 2], gap)
}

function twostep(rng, hard, v) {
  const kind = hard ? ['aff', 'grow', 'ahead', 'pairsum', 'div'][v % 5] : ['aff', 'aff', 'ahead'][v % 3]
  if (kind === 'aff' || kind === 'ahead' || kind === 'pairsum') {
    const m = hard && kind === 'aff' ? rng.pick([2, 3]) : 2
    const c = rng.pick(hard ? [-7, -6, -5, -4, 5, 6, 7, 8, 9] : [-3, -2, -1, 1, 2, 3, 4])
    const a = rng.int(Math.max(1, Math.ceil((1 - c) / (m - 1)) + 1), Math.max(1, 1 - c) + 8)
    const f = (x) => m * x + c
    const s = build(a, hard && kind === 'aff' ? 5 : 6, f)
    const rule = `每項等於前一項乘 ${m} 再${stepText(c)}，例如 ${s[0]} × ${m}${off(c)} = ${s[1]}，${s[1]} × ${m}${off(c)} = ${s[2]}。`
    if (kind === 'aff') {
      const y = prev(s)
      return seriesItem(rng, s, `${rule}所以下一項為 ${y} × ${m}${off(c)} = ${tail(s)}。`,
        [m * y, m * y - c, m * (y + c), y + (y - prev(s, 2))])
    }
    const shown = s.slice(0, 5)
    const one = f(tail(shown))
    const two = f(one)
    if (two > (kind === 'pairsum' ? 600 : 1200) || ambiguous([...shown, one], shown.length, []) || !freshSeries(shown.slice(0, 4).join())) return null
    if (kind === 'pairsum') {
      return {
        question: `下列數列按固定規律排列：\n${shown.join('，')}，……\n緊接其後的兩項之和是多少？`,
        answer: one + two,
        wrong: numWrong(rng, one + two, [two, one + m * one, 3 * one, one + f(one) + c * m, tail(shown) + one], { min: 0, spread: 4 }),
        explanation: `${rule}其後兩項為 ${tail(shown)} × ${m}${off(c)} = ${one} 和 ${one} × ${m}${off(c)} = ${two}，兩項之和為 ${one + two}。`,
      }
    }
    return {
      question: `下列數列按固定規律排列：\n${shown.join('，')}，……\n該數列的第 ${shown.length + 2} 項是多少？`,
      answer: two,
      wrong: numWrong(rng, two, [one, m * one, f(m * tail(shown)), m * m * tail(shown) + c, two - c * m], { min: 0, spread: 4 }),
      explanation: `${rule}第 ${shown.length + 1} 項為 ${tail(shown)} × ${m}${off(c)} = ${one}，第 ${shown.length + 2} 項為 ${one} × ${m}${off(c)} = ${two}。`,
    }
  }
  if (kind === 'grow') {
    const c = rng.int(1, 6)
    const s = build(rng.int(1, 9), 7, (x, i) => 2 * x + c + i)
    const y = prev(s)
    return seriesItem(rng, s, `每一步先乘 2，再加上一個逐次增加 1 的數：${s[0]} × 2 + ${c} = ${s[1]}，${s[1]} × 2 + ${c + 1} = ${s[2]}，${s[2]} × 2 + ${c + 2} = ${s[3]}，如此類推。所以下一項為 ${y} × 2 + ${c + 5} = ${tail(s)}。`,
      [tail(s) - 1, 2 * y, tail(s) + 1, 2 * y + c])
  }
  // x -> x / 2 + c keeps (x - 2c) halving at every step.
  const c = rng.int(2, 12)
  const u = rng.int(1, 5) * 2
  const s = range(6, (i) => 2 * c + u * 2 ** (5 - i))
  const y = prev(s)
  return seriesItem(rng, s, `每項等於前一項除以 2 再加 ${c}，例如 ${s[0]} ÷ 2 + ${c} = ${s[1]}，${s[1]} ÷ 2 + ${c} = ${s[2]}（相鄰差每次減半）。所以下一項為 ${y} ÷ 2 + ${c} = ${tail(s)}。`,
    [y / 2, y - (prev(s, 2) - y), y / 2 - c, tail(s) + c])
}

// ---------------------------------------------------------------- letters

const L = (i) => String.fromCharCode(65 + i)
const SHIFT = '順移指朝 Z 方向，逆移指朝 A 方向'
const inAlpha = (xs) => xs.every((i) => i >= 0 && i < 26)

function letters(rng, hard, v) {
  const kind = hard ? ['pair', 'pairgrow', 'inter', 'grow', 'triple'][v % 5] : ['step', 'grow', 'alt', 'pair'][v % 4]
  const move = (d) => (d > 0 ? `順移 ${d} 位` : `逆移 ${-d} 位`)
  const head = '按英文字母表的順序（A 至 Z），下列字母排列中「？」處應填甚麼？'
  const single = (s, why, pref) => {
    if (!inAlpha(s)) return null
    const ans = tail(s)
    if (ans < 4) return null
    const wrong = numWrong(rng, ans, pref.filter((x) => x < 26), { min: 4, avoid: [prev(s)] }).filter((x) => x < 26)
    if (wrong.length < 3) return null
    return { question: `${head}\n${s.slice(0, -1).map(L).join('，')}，？`, answer: L(ans), wrong: wrong.map(L), explanation: why }
  }
  if (kind === 'step') {
    const d = rng.pick([3, 4, 5, -3, -4, -5])
    const a = d > 0 ? rng.int(0, 25 - 5 * d) : rng.int(4 - 5 * d, 25)
    const s = range(6, (i) => a + d * i)
    return single(s, `按字母表，每個字母都比前一個${move(d)}（${SHIFT}），所以 ${L(prev(s))} ${move(d)}是 ${L(tail(s))}。`, [tail(s) + 1, tail(s) - 1, tail(s) + d])
  }
  if (kind === 'grow') {
    const d0 = rng.int(1, 3)
    const k = hard ? rng.pick([1, 2]) : 1
    const dir = hard && rng.next() < 0.5 ? -1 : 1
    const n = k === 2 ? 5 : 6
    const total = sum(range(n - 1, (i) => d0 + k * i))
    if (total > 21) return null
    const a = dir > 0 ? rng.int(0, 25 - total) : rng.int(4 + total, 25)
    const s = build(a, n, (x, i) => x + dir * (d0 + k * i))
    const ds = diffs(s).map(Math.abs)
    return single(s, `相鄰字母依次${dir > 0 ? '順移' : '逆移'} ${list(ds.slice(0, -1))} 位（${SHIFT}），步距每次增加 ${k}。下一步移 ${tail(ds)} 位，由 ${L(prev(s))} 得 ${L(tail(s))}。`,
      [tail(s) - dir * k, tail(s) + dir * k, tail(s) + dir, tail(s) - dir])
  }
  if (kind === 'alt') {
    const up = rng.int(3, 6)
    const dn = rng.int(1, up - 1)
    const n = rng.pick([6, 7])
    const s = build(rng.int(0, 8), n, (x, i) => x + (i % 2 ? -dn : up))
    const d = tail(s) - prev(s)
    return single(s, `字母交替「順移 ${up} 位」和「逆移 ${dn} 位」（${SHIFT}）。下一步由 ${L(prev(s))} ${move(d)}，得 ${L(tail(s))}。`,
      [prev(s) + (d > 0 ? -dn : up), tail(s) + 1, tail(s) - 1, prev(s, 2) + d])
  }
  if (kind === 'inter') {
    const d1 = rng.int(2, 4)
    const d2 = -rng.int(1, 3)
    const a = rng.int(0, 8)
    const b = rng.int(18, 25)
    const n = rng.pick([7, 8])
    const s = range(n, (i) => (i % 2 ? b + d2 * (i >> 1) : a + d1 * (i >> 1)))
    const o = s.filter((_, i) => i % 2 === 0)
    const e = s.filter((_, i) => i % 2 === 1)
    const odd = n % 2 === 1
    if (uniq(s).length < n) return null
    return single(s, `這是兩組交錯的字母（${SHIFT}）：第 1、3、5…個為 ${list((odd ? o.slice(0, -1) : o).map(L))}，每次${move(d1)}；第 2、4、6…個為 ${list((odd ? e : e.slice(0, -1)).map(L))}，每次${move(d2)}。「？」是第 ${n} 個，由 ${L(prev(s, 2))} ${move(odd ? d1 : d2)}得 ${L(tail(s))}。`,
      [prev(s) + (odd ? d2 : d1), prev(s) + (odd ? d1 : d2), tail(s) + 1, tail(s) - 1])
  }
  const width = kind === 'triple' ? 3 : 2
  const rules = range(width, (j) => {
    const dir = j === 1 ? -1 : 1
    const d0 = rng.int(1, 4)
    const k = kind === 'pairgrow' && j === 0 ? 1 : 0
    const steps = range(4, (i) => (k ? Math.min(d0, 2) : d0) + k * i)
    const total = sum(steps)
    const a = dir > 0 ? rng.int(0, 25 - total) : rng.int(total, 25)
    return { dir, k, steps, s: build(a, 5, (x, i) => x + dir * steps[i]) }
  })
  if (rules[0].steps[0] === rules[1].steps[0] && !hard) return null
  const word = (i) => rules.map((r) => L(r.s[i])).join('')
  const ans = rules.map((r) => r.s[4])
  if (range(5).some((i) => uniq(rules.map((r) => r.s[i])).length < width)) return null
  const variants = []
  rules.forEach((r, j) => {
    const d = r.dir * r.steps[3]
    for (const delta of [1, -1, -d, d, -2 * d, r.k ? -r.dir : 2]) variants.push(ans.map((x, i) => (i === j ? x + delta : x)))
  })
  variants.push(ans.map((x, j) => x + rules[j].dir))
  const wrong = rng.shuffle(uniq(variants.filter((w) => inAlpha(w) && uniq(w).length === width).map((w) => w.map(L).join('')))).filter((w) => w !== word(4)).slice(0, 3)
  const desc = rules.map((r, j) => `第${ORD[j + 1]}個字母（${r.s.slice(0, 4).map(L).join('、')}）${r.k ? `依次順移 ${list(r.steps.slice(0, 3))} 位，下一步移 ${r.steps[3]} 位` : `每次${move(r.dir * r.steps[0])}`}`)
  return {
    question: `${head}\n${range(4, word).join('，')}，？`,
    answer: word(4),
    wrong,
    explanation: `把每組中同一位置的字母分開看（${SHIFT}）：${desc.join('；')}。所以答案是 ${word(4)}。`,
  }
}

// ---------------------------------------------------------------- operators

const SYMS = ['◇', '△', '☆', '◎', '※']
const coef = (k, x) => (k === 1 ? x : `${k}${x}`)
const times = (k, x) => (k === 1 ? `${x}` : `${k} × ${x}`)

function makeOp(rng, hard) {
  const p = rng.int(2, 5)
  const q = rng.int(1, 4)
  const c = rng.int(1, 9)
  const kinds = [
    { def: `${coef(p, 'a')} + ${coef(q, 'b')} − ${c}`, f: (a, b) => p * a + q * b - c, w: (a, b) => `${times(p, a)} + ${times(q, b)} − ${c}` },
    { def: `${coef(p, 'a')} − ${coef(q, 'b')} + ${c}`, f: (a, b) => p * a - q * b + c, w: (a, b) => `${times(p, a)} − ${times(q, b)} + ${c}` },
    { def: `a × b − ${coef(q, 'a')} + ${c}`, f: (a, b) => a * b - q * a + c, w: (a, b) => `${a} × ${b} − ${times(q, a)} + ${c}` },
    { def: `(a + ${c}) × b − a`, f: (a, b) => (a + c) * b - a, w: (a, b) => `(${a} + ${c}) × ${b} − ${a}` },
    { def: `${coef(p, 'a')} + b²`, f: (a, b) => p * a + b * b, w: (a, b) => `${times(p, a)} + ${b}²` },
  ]
  if (hard) {
    kinds.push(
      { def: `a² − ${coef(q + 1, 'b')} + ${c}`, f: (a, b) => a * a - (q + 1) * b + c, w: (a, b) => `${a}² − ${times(q + 1, b)} + ${c}` },
      { def: `(a − b)² + ${coef(q, 'b')}`, f: (a, b) => (a - b) ** 2 + q * b, w: (a, b) => `(${a} − ${b})² + ${times(q, b)}` },
    )
  }
  return rng.pick(kinds)
}

function operator(rng, hard, v) {
  const [s1, s2] = rng.sample(SYMS, 2)
  const op = makeOp(rng, hard)
  const [x, y, z] = rng.sample([2, 3, 4, 5, 6, 7, 8, 9], 3)
  const def = `定義運算 a ${s1} b = ${op.def}。`
  const calc = (o, s, a, b) => `${a} ${s} ${b} = ${o.w(a, b)} = ${num(o.f(a, b))}`
  const done = (question, answer, pref, explanation) => {
    if (!Number.isInteger(answer) || answer < 1 || answer > 400) return null
    const near = pref.filter((x) => Math.abs(x - answer) <= Math.max(20, answer))
    return { question, answer, wrong: numWrong(rng, answer, near, { min: 0, spread: answer > 50 ? 3 : 1 }), explanation }
  }
  const kind = hard ? ['nest2', 'two', 'inverse', 'cond', 'sumk'][v % 5] : ['plain', 'nest', 'nest', 'inverse'][v % 4]
  const r = op.f(x, y)
  if (kind === 'plain') {
    return done(`${def}求 ${x} ${s1} ${y} 的值。`, r, [op.f(y, x), r + x, r - y, r + 10],
      `把 a = ${x}、b = ${y} 代入定義：${calc(op, s1, x, y)}。`)
  }
  if (kind === 'nest' || kind === 'nest2') {
    if (r < 1 || r > 40) return null
    if (kind === 'nest') {
      const ans = op.f(r, z)
      return done(`${def}求 (${x} ${s1} ${y}) ${s1} ${z} 的值。`, ans, [op.f(x, op.f(y, z)), op.f(z, r), r + z, op.f(op.f(y, x), z)],
        `先算括號內：${calc(op, s1, x, y)}。再算 ${calc(op, s1, r, z)}。`)
    }
    const r2 = op.f(y, z)
    if (r2 < 1 || r2 > 40) return null
    const ans = op.f(r, r2)
    return done(`${def}求 (${x} ${s1} ${y}) ${s1} (${y} ${s1} ${z}) 的值。`, ans, [op.f(r2, r), r + r2, op.f(r, z), op.f(op.f(y, x), op.f(z, y))],
      `先分別計算兩個括號：${calc(op, s1, x, y)}；${calc(op, s1, y, z)}。再算 ${calc(op, s1, r, r2)}。`)
  }
  if (kind === 'two') {
    const op2 = makeOp(rng, false)
    if (op2.def === op.def || r < 1 || r > 40) return null
    const ans = op2.f(z, r)
    return done(`定義運算 a ${s1} b = ${op.def}，a ${s2} b = ${op2.def}。求 ${z} ${s2} (${x} ${s1} ${y}) 的值。`, ans,
      [op2.f(r, z), op.f(op2.f(z, x), y), op.f(z, r), op2.f(z, op.f(y, x))],
      `先算括號內：${calc(op, s1, x, y)}。再以 a = ${z}、b = ${r} 代入第二個定義：${calc(op2, s2, z, r)}。`)
  }
  if (kind === 'inverse') {
    const p = rng.int(2, 6)
    const q = rng.int(2, 5)
    const c = rng.int(1, 9)
    const k = rng.int(3, 12)
    const val = p * k + q * y - c
    const d = `定義運算 a ${s1} b = ${p}a + ${q}b − ${c}。`
    if (!hard) {
      return done(`${d}若 x ${s1} ${y} = ${val}，求 x 的值。`, k, [k + 1, k - 1, Math.round((val - q * y - c) / p), Math.round((val - c) / p)],
        `代入得 ${p}x + ${q * y} − ${c} = ${val}，即 ${p}x = ${p * k}，所以 x = ${k}。`)
    }
    const inner = rng.int(2, 5)
    const t = p * inner + q * 2 - c
    if (t < 1) return null
    const total = p * t + q * k - c
    return done(`${d}若 (${inner} ${s1} 2) ${s1} x = ${total}，求 x 的值。`, k, [k + 2, k - 2, Math.round((total - p * t - c) / q), Math.round((total - p * inner + c) / q)],
      `先算括號：${inner} ${s1} 2 = ${p} × ${inner} + ${q} × 2 − ${c} = ${t}。於是 ${p} × ${t} + ${q}x − ${c} = ${total}，得 ${q}x = ${q * k}，x = ${k}。`)
  }
  if (kind === 'cond') {
    const p = rng.int(2, 4)
    const c = rng.int(1, 6)
    const f = (a, b) => (a > b ? p * a - b : a + b + c)
    const w = (a, b) => (a > b ? `${a} > ${b}，故 ${a} ${s1} ${b} = ${p} × ${a} − ${b} = ${f(a, b)}` : `${a} ≤ ${b}，故 ${a} ${s1} ${b} = ${a} + ${b} + ${c} = ${f(a, b)}`)
    const [lo, hi] = [Math.min(x, y), Math.max(x, y)]
    const m = f(lo, hi)
    const ans = f(m, z)
    const wrongBranch = m > z ? m + z + c : p * m - z
    return done(`定義運算 a ${s1} b：若 a > b，則 a ${s1} b = ${p}a − b；否則 a ${s1} b = a + b + ${c}。求 (${lo} ${s1} ${hi}) ${s1} ${z} 的值。`, ans,
      [wrongBranch, f(f(hi, lo), z), f(lo, f(hi, z)), f(z, m)],
      `先算括號內：${w(lo, hi)}。再算外層：${w(m, z)}。`)
  }
  const p = rng.int(2, 4)
  const c = rng.int(1, 8)
  const n = rng.int(4, 6)
  const f = (a, b) => p * a + b - c
  const vals = range(n, (i) => f(i + 1, z))
  const ans = sum(vals)
  if (vals[0] < 1) return null
  return done(`定義運算 a ${s1} b = ${p}a + b − ${c}。求 (1 ${s1} ${z}) + (2 ${s1} ${z}) + …… + (${n} ${s1} ${z}) 的值。`, ans,
    [ans - vals[n - 1], ans + f(n + 1, z), p * sum(range(n, (i) => i + 1)) + z - c, ans + n * c],
    `共有 ${n} 項，每項比前一項多 ${p}，例如 1 ${s1} ${z} = ${p} × 1 + ${z} − ${c} = ${vals[0]}。總和 = ${vals.join(' + ')} = ${ans}。`)
}

// Candidate rules for operators given only by examples.
const HIDDEN = (() => {
  const out = []
  const add = (def, f) => out.push({ def, f, work: (a, b) => def.replace(/(\d)([ab])/g, '$1 × $2').replace(/a/g, a).replace(/b/g, b) })
  for (let c = -9; c <= 9; c++) {
    const o = off(c)
    add(`a × b${o}`, (a, b) => a * b + c)
    add(`a + b${o}`, (a, b) => a + b + c)
    add(`a − b${o}`, (a, b) => a - b + c)
    add(`b − a${o}`, (a, b) => b - a + c)
    for (const k of [2, 3, 4, 5]) {
      add(`${k} × (a + b)${o}`, (a, b) => k * (a + b) + c)
      add(`${k} × (a − b)${o}`, (a, b) => k * (a - b) + c)
      add(`${k} × a × b${o}`, (a, b) => k * a * b + c)
      add(`${k}a + b${o}`, (a, b) => k * a + b + c)
      add(`a + ${k}b${o}`, (a, b) => a + k * b + c)
      add(`${k}a − b${o}`, (a, b) => k * a - b + c)
    }
    add(`(a × b) ÷ 2${o}`, (a, b) => (a * b) / 2 + c)
    add(`(a + b) ÷ 2${o}`, (a, b) => (a + b) / 2 + c)
    add(`a² + b${o}`, (a, b) => a * a + b + c)
    add(`a + b²${o}`, (a, b) => a + b * b + c)
    add(`a² − b${o}`, (a, b) => a * a - b + c)
    add(`b² − a${o}`, (a, b) => b * b - a + c)
    add(`a² + b²${o}`, (a, b) => a * a + b * b + c)
    add(`a² − b²${o}`, (a, b) => a * a - b * b + c)
    add(`(a + b)²${o}`, (a, b) => (a + b) ** 2 + c)
    add(`(a − b)²${o}`, (a, b) => (a - b) ** 2 + c)
    add(`a × b + a${o}`, (a, b) => a * b + a + c)
    add(`a × b + b${o}`, (a, b) => a * b + b + c)
    add(`a × b − a${o}`, (a, b) => a * b - a + c)
    add(`a × b − b${o}`, (a, b) => a * b - b + c)
    add(`a × b + a + b${o}`, (a, b) => a * b + a + b + c)
    add(`a × b − a − b${o}`, (a, b) => a * b - a - b + c)
  }
  return out
})()

// Rules simple enough to be discovered from a few examples.
const FINDABLE = {
  easy: ['a × b', 'a × b + 1', 'a × b + 2', 'a × b − 1', 'a × b − 2', 'a × b − 3', 'a × b + 3', '2 × (a + b)', '3 × (a + b)', '(a × b) ÷ 2', '2a + b', 'a + 2b', '3a + b', 'a + 3b', '2 × a × b', 'a² + b', 'a + b²'],
  hard: ['a² + b²', 'a² − b²', '(a + b)²', '(a − b)²', 'a × b + a + b', 'a × b − a − b', 'a × b + a', 'a × b + b', 'a × b − a', 'a × b − b', 'a² − b', 'b² − a', 'a² + b + 1', 'a + b² − 1', '3 × a × b', 'a² + b² + 1', '2 × (a − b)'],
}

const usedRules = new Set()

function hiddenop(rng, hard) {
  const s = rng.pick(SYMS)
  const names = FINDABLE[hard ? 'hard' : 'easy']
  const def = rng.pick(names.filter((d) => !usedRules.has(d)))
  const rule = HIDDEN.find((h) => h.def === def)
  const pairs = []
  while (pairs.length < 5) {
    const a = rng.int(2, 9)
    const b = rng.int(2, 9)
    if (a === b || pairs.some(([x, y]) => x === a || (y === b && pairs.length > 1))) continue
    pairs.push([a, b])
  }
  const vals = pairs.map(([a, b]) => rule.f(a, b))
  if (vals.some((x) => !Number.isInteger(x) || x <= 0 || x > 300) || uniq(vals).length < 5) return null
  const shown = hard ? 4 : 3
  const [qa, qb] = pairs[4]
  const ans = vals[4]
  const fits = HIDDEN.filter((h) => range(shown).every((i) => h.f(...pairs[i]) === vals[i]))
  if (fits.some((h) => h.f(qa, qb) !== ans)) return null
  // Any simple linear rule p·a + q·b + c that fits must agree too.
  const [[a1, b1], [a2, b2], [a3, b3]] = pairs
  const det = (a2 - a1) * (b3 - b1) - (a3 - a1) * (b2 - b1)
  if (det === 0) return null
  const p = ((vals[1] - vals[0]) * (b3 - b1) - (vals[2] - vals[0]) * (b2 - b1)) / det
  const q = ((a2 - a1) * (vals[2] - vals[0]) - (a3 - a1) * (vals[1] - vals[0])) / det
  const lin = (a, b) => vals[0] + p * (a - a1) + q * (b - b1)
  const c0 = lin(0, 0)
  const simpleLin = [p, q, c0].every((x) => Math.abs(x - Math.round(x)) < 1e-9) && Math.abs(p) <= 5 && Math.abs(q) <= 5 && Math.abs(c0) <= 9
  if (simpleLin && range(shown).every((i) => Math.abs(lin(...pairs[i]) - vals[i]) < 1e-9) && Math.abs(lin(qa, qb) - ans) > 1e-9) return null
  usedRules.add(def)
  const ex = range(shown, (i) => `${s}(${pairs[i][0]}, ${pairs[i][1]}) = ${vals[i]}`).join('，')
  const close = (x) => Math.abs(x - ans) <= Math.max(10, ans / 2)
  const near = HIDDEN.filter((h) => h !== rule && h.f(a1, b1) === vals[0]).map((h) => h.f(qa, qb)).filter(close)
  return {
    question: `已知 ${ex}。按同一規律，${s}(${qa}, ${qb}) = ？`,
    answer: ans,
    wrong: numWrong(rng, ans, [rule.f(qb, qa), ...rng.sample(near, 2), qa * qb, ans + qa, ans - qb].filter(close), { min: 1, spread: ans > 60 ? 3 : 1 }),
    explanation: `觀察各組例子可知 ${s}(a, b) = ${def}，例如 ${rule.work(a1, b1)} = ${vals[0]}，${rule.work(a2, b2)} = ${vals[1]}。所以 ${s}(${qa}, ${qb}) = ${rule.work(qa, qb)} = ${ans}。`,
  }
}

// ---------------------------------------------------------------- enumeration helpers

const PERMS = {}
function perms(n) {
  if (PERMS[n]) return PERMS[n]
  const out = []
  const rec = (cur, used) => {
    if (cur.length === n) return out.push(cur)
    for (let i = 0; i < n; i++) if (!(used & (1 << i))) rec([...cur, i], used | (1 << i))
  }
  rec([], 0)
  return (PERMS[n] = out)
}

/** Greedily pick clues until one solution remains, then drop redundant ones. */
function uniqueClues(rng, space, pool, sol, { max = 6, min = 3, first = null } = {}) {
  let chosen = first ? [first] : []
  let left = first ? space.filter(first.test) : space
  for (const c of rng.shuffle(pool)) {
    if (left.length === 1) break
    if (chosen.some((o) => o.key && o.key === c.key)) continue
    const next = left.filter(c.test)
    if (next.length === left.length) continue
    chosen.push(c)
    left = next
  }
  if (left.length !== 1) return null
  if (left[0] !== sol) throw new Error('puzzle solution drifted from the intended one')
  for (const c of rng.shuffle(chosen)) {
    if (c.fixed) continue
    const rest = chosen.filter((o) => o !== c)
    if (space.filter((s) => rest.every((o) => o.test(s))).length === 1) chosen = rest
  }
  if (chosen.length > max || chosen.length < min) return null
  return chosen
}

const refs = (ids) => [...ids].sort((x, y) => x - y).map((i) => `（${i + 1}）`).join('')

/**
 * Narrate a solving path. Clues are applied one at a time, preferring those
 * that pin something down; `hint` describes a partial result otherwise.
 */
function solveTrace(space, chosen, facts, hint = () => '') {
  let left = space
  const remaining = chosen.map((c, i) => ({ c, i }))
  const known = new Set(chosen.map((c) => c.text))
  const parts = []
  let pending = []
  let deduced = 0
  const take = (r) => {
    remaining.splice(remaining.indexOf(r), 1)
    left = left.filter(r.c.test)
    pending.push(r.i)
  }
  const anchor = remaining.find((r) => r.c.fixed)
  if (anchor) {
    take(anchor)
    facts(left).forEach((x) => known.add(x))
  }
  while (remaining.length && left.length > 1) {
    const scored = remaining.map((r) => {
      const next = left.filter(r.c.test)
      return { r, next, fresh: facts(next).filter((x) => !known.has(x)) }
    }).sort((x, y) => y.fresh.length - x.fresh.length || x.next.length - y.next.length)
    const { r, fresh } = scored[0]
    take(r)
    if (left.length === 1) break
    if (fresh.length) {
      deduced += fresh.length
      fresh.forEach((x) => known.add(x))
      if (parts.length < 2) {
        parts.push(`${parts.length ? '再' : '先'}由條件${refs(pending)}推知${fresh.slice(0, 2).join('、')}`)
        pending = []
      }
    } else if (!parts.length && pending.length >= 2) {
      const h = hint(left)
      if (h) {
        parts.push(`先結合條件${refs(pending)}，${h}`)
        pending = []
      }
    }
  }
  pending.push(...remaining.map((r) => r.i))
  parts.push(parts.length ? `最後按條件${refs(pending)}排除其餘可能` : `綜合條件${refs(pending)}逐一排除`)
  return { text: parts.join('；'), deduced, told: parts.length > 1 }
}

const fixedFacts = (left, n, say) =>
  range(n).filter((i) => left.every((s) => s[i] === left[0][i])).map((i) => say(i, left[0][i]))

const either = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join('、')}或${xs[xs.length - 1]}`)

/** "X can only be in ... " for the most constrained entity. */
const narrowHint = (n, say) => (left) => {
  let best = null
  for (let i = 0; i < n; i++) {
    const vals = uniq(left.map((s) => s[i])).sort((x, y) => x - y)
    if (vals.length > 1 && vals.length <= 3 && (!best || vals.length < best.vals.length)) best = { i, vals }
  }
  return best ? say(best.i, best.vals) : ''
}

// ---------------------------------------------------------------- ordering

const ORDER_CTX = [
  {
    intro: (ns, n) => `${ns}${CN[n]}人參加同一項比賽，名次各不相同。`,
    before: (a, b) => `${a}的名次比${b}高`,
    next: (a, b) => `${a}的名次恰好比${b}高一名`,
    at: (a, i) => `${a}得第${ORD[i + 1]}名`,
    notAt: (a, i) => `${a}不是第${ORD[i + 1]}名`,
    gap: (a, b, g) => `${a}與${b}之間恰好相隔${CN[g]}個名次`,
    adj: (a, b) => `${a}與${b}的名次相鄰`,
    notAdj: (a, b) => `${a}與${b}的名次不相鄰`,
    ask: (i) => `第${ORD[i + 1]}名是誰？`,
    askPos: (a) => `${a}得第幾名？`,
    pos: (i) => `第${ORD[i + 1]}名`,
    order: '名次由高至低',
  },
  {
    intro: (ns, n) => `${ns}${CN[n]}人在同一天依次上台匯報，每人匯報一次。`,
    before: (a, b) => `${a}比${b}早上台`,
    next: (a, b) => `${a}匯報完畢後，緊接着由${b}上台`,
    at: (a, i) => `${a}第${ORD[i + 1]}個上台`,
    notAt: (a, i) => `${a}不是第${ORD[i + 1]}個上台`,
    gap: (a, b, g) => `${a}與${b}之間恰好有${CN[g]}人上台`,
    adj: (a, b) => `${a}與${b}一先一後緊接着上台`,
    notAdj: (a, b) => `${a}與${b}不是緊接着上台`,
    ask: (i) => `第${ORD[i + 1]}個上台的是誰？`,
    askPos: (a) => `${a}第幾個上台？`,
    pos: (i) => `第${ORD[i + 1]}個`,
    order: '上台次序',
  },
  {
    intro: (ns, n) => `${ns}${CN[n]}人分別住在同一幢大廈的第 1 至第 ${n} 層，每層只住一人。`,
    before: (a, b) => `${a}住的樓層比${b}低`,
    next: (a, b) => `${a}住在${b}的正下一層`,
    at: (a, i) => `${a}住在第 ${i + 1} 層`,
    notAt: (a, i) => `${a}不住在第 ${i + 1} 層`,
    gap: (a, b, g) => `${a}與${b}所住樓層之間恰好隔着 ${g} 層`,
    adj: (a, b) => `${a}與${b}住在相鄰的樓層`,
    notAdj: (a, b) => `${a}與${b}所住樓層不相鄰`,
    ask: (i) => `誰住在第 ${i + 1} 層？`,
    askPos: (a) => `${a}住在第幾層？`,
    pos: (i) => `第 ${i + 1} 層`,
    order: '由低層至高層',
  },
  {
    intro: (ns, n) => `${ns}${CN[n]}人排成一列縱隊，隊頭為第一位。`,
    before: (a, b) => `${a}排在${b}前面某處`,
    next: (a, b) => `${a}緊接在${b}的前面`,
    at: (a, i) => `${a}排在第${ORD[i + 1]}位`,
    notAt: (a, i) => `${a}不在第${ORD[i + 1]}位`,
    gap: (a, b, g) => `${a}與${b}之間恰好隔着${CN[g]}人`,
    adj: (a, b) => `${a}與${b}前後相鄰`,
    notAdj: (a, b) => `${a}與${b}不相鄰`,
    ask: (i) => `由隊頭數起，第${ORD[i + 1]}位是誰？`,
    askPos: (a) => `由隊頭數起，${a}排在第幾位？`,
    pos: (i) => `第${ORD[i + 1]}位`,
    order: '由隊頭至隊尾',
  },
]

function ordering(rng, hard, v) {
  const n = hard ? 6 : 5
  const ctx = ORDER_CTX[v % ORDER_CTX.length]
  const N = NAMES.slice(0, n)
  const space = perms(n)
  const sol = rng.pick(space) // sol[person] = position
  const pool = []
  const key = (a, b) => `${Math.min(a, b)}-${Math.max(a, b)}`
  for (let a = 0; a < n; a++) {
    for (let b = 0; b < n; b++) {
      if (a === b) continue
      const d = sol[b] - sol[a]
      if (d > 0) pool.push({ key: key(a, b), text: ctx.before(N[a], N[b]), test: (s) => s[a] < s[b] })
      if (d === 1) pool.push({ key: key(a, b), text: ctx.next(N[a], N[b]), test: (s) => s[b] === s[a] + 1 })
      if (a < b) {
        const g = Math.abs(d)
        if (g === 1) pool.push({ key: key(a, b), text: ctx.adj(N[a], N[b]), test: (s) => Math.abs(s[a] - s[b]) === 1 })
        else {
          pool.push({ key: key(a, b), text: ctx.notAdj(N[a], N[b]), test: (s) => Math.abs(s[a] - s[b]) > 1 })
          if (g <= 4) pool.push({ key: key(a, b), text: ctx.gap(N[a], N[b], g - 1), test: (s) => Math.abs(s[a] - s[b]) === g })
        }
      }
    }
    const wrongPos = rng.pick(range(n).filter((i) => i !== sol[a]))
    pool.push({ key: `p${a}`, text: ctx.notAt(N[a], wrongPos), test: (s) => s[a] !== wrongPos })
  }
  const anchor = rng.int(0, n - 1)
  const at = sol[anchor]
  const fixed = { key: `p${anchor}`, fixed: true, text: ctx.at(N[anchor], at), test: (s) => s[anchor] === at }
  const chosen = uniqueClues(rng, space, pool, sol, { max: hard ? 6 : 5, min: hard ? 4 : 3, first: hard && v % 3 === 0 ? null : fixed })
  if (!chosen) return null
  const order = rng.shuffle(chosen)
  const byPos = range(n, (i) => sol.indexOf(i))
  const { text: path, deduced, told } = solveTrace(space, order, (left) => fixedFacts(left, n, (i, p) => ctx.at(N[i], p)),
    narrowHint(n, (i, vals) => `${N[i]}的位置只可能是${either(vals.map(ctx.pos))}`))
  if (!told || (!hard && deduced < 1)) return null
  const head = `${ctx.intro(list(N), n)}已知：\n${clues(order)}\n\n`
  const full = `${path}，得出唯一符合全部條件的次序（${ctx.order}）：${list(byPos.map((i) => N[i]))}。`
  const targets = range(n).filter((i) => !(order.includes(fixed) && i === anchor))
  const t = rng.pick(targets)
  if (v % 3 === 2) {
    const wrong = range(n).filter((p) => p !== sol[t] && targets.includes(byPos[p])).sort((p, q) => Math.abs(p - sol[t]) - Math.abs(q - sol[t])).slice(0, 3)
    return { question: head + ctx.askPos(N[t]), answer: ctx.pos(sol[t]), wrong: wrong.map(ctx.pos), explanation: `${full}所以答案是${ctx.pos(sol[t])}。` }
  }
  const wrong = targets.filter((i) => i !== t).sort((i, j) => Math.abs(sol[i] - sol[t]) - Math.abs(sol[j] - sol[t])).slice(0, 3)
  return { question: head + ctx.ask(sol[t]), answer: N[t], wrong: wrong.map((i) => N[i]), explanation: `${full}所以答案是${N[t]}。` }
}

// ---------------------------------------------------------------- seating

function seating(rng, hard, v) {
  if (v % 2 === 1) return rowSeating(rng, hard)
  const n = 6
  const N = NAMES.slice(0, n)
  // Fix 甲 at seat 0 to remove rotations; seats increase clockwise.
  const space = perms(5).map((p) => [0, ...p.map((x) => x + 1)])
  const sol = rng.pick(space)
  const cw = (s, a, b) => (s[b] - s[a] + n) % n
  const dist = (s, a, b) => Math.min(cw(s, a, b), cw(s, b, a))
  const pool = []
  for (let a = 0; a < n; a++) {
    for (let b = 0; b < n; b++) {
      if (a === b) continue
      const key = `${Math.min(a, b)}-${Math.max(a, b)}`
      const d = cw(sol, a, b)
      if (d === 1) pool.push({ key, text: `由${N[a]}起按順時針方向，下一個座位是${N[b]}`, test: (s) => cw(s, a, b) === 1 })
      if (hard && d === 2) pool.push({ key, text: `${N[b]}坐在${N[a]}順時針方向的第二個座位`, test: (s) => cw(s, a, b) === 2 })
      if (a < b) {
        const g = dist(sol, a, b)
        if (g === 3) pool.push({ key, text: `${N[a]}與${N[b]}正好相對而坐`, test: (s) => dist(s, a, b) === 3 })
        if (g === 1) pool.push({ key, text: `${N[a]}與${N[b]}相鄰而坐`, test: (s) => dist(s, a, b) === 1 })
        if (g !== 1) pool.push({ key, text: `${N[a]}與${N[b]}不相鄰`, test: (s) => dist(s, a, b) !== 1 })
        if (g !== 3) pool.push({ key, text: `${N[a]}與${N[b]}不是相對而坐`, test: (s) => dist(s, a, b) !== 3 })
      }
    }
  }
  const chosen = uniqueClues(rng, space, pool, sol, { max: hard ? 6 : 5, min: hard ? 4 : 3 })
  if (!chosen) return null
  const order = rng.shuffle(chosen)
  const bySeat = range(n, (i) => sol.indexOf(i))
  const opp = (s, a) => s.indexOf((s[a] + 3) % n)
  const facts = (left) => range(n).filter((a) => left.every((s) => opp(s, a) === opp(left[0], a)) && a < opp(left[0], a)).map((a) => `${N[a]}與${N[opp(left[0], a)]}正好相對而坐`)
  const { text: path, told } = solveTrace(space, order, facts, (left) => {
    for (const a of range(n)) {
      const opts = uniq(left.map((s) => opp(s, a)))
      if (opts.length === 2) return `${N[a]}的對面只可能是${N[opts[0]]}或${N[opts[1]]}`
    }
    return ''
  })
  if (!told) return null
  const head = `${list(N)}六人圍着一張圓桌而坐，六個座位間距相等，每人都面向圓桌中心。已知（方向均以俯視圖為準）：\n${clues(order)}\n\n`
  const full = `${path}，得出唯一符合全部條件的座位（由甲起按順時針方向）：${list(bySeat.map((i) => N[i]))}。`
  const mentioned = (a, b) => order.some((c) => c.text.includes(N[a]) && c.text.includes(N[b]))
  const askOpp = v % 4 === 0
  const cands = range(n).map((a) => [a, askOpp ? opp(sol, a) : sol.indexOf((sol[a] + 1) % n)]).filter(([a, b]) => !mentioned(a, b))
  if (!cands.length) return null
  const [a, b] = rng.pick(cands)
  const wrong = rng.sample(range(n).filter((i) => i !== a && i !== b), 3).map((i) => N[i])
  return {
    question: head + (askOpp ? `坐在${N[a]}正對面的是誰？` : `由${N[a]}起按順時針方向，下一個座位坐的是誰？`),
    answer: N[b],
    wrong,
    explanation: `${full}所以答案是${N[b]}。`,
  }
}

function rowSeating(rng, hard) {
  const n = hard ? 6 : 5
  const N = NAMES.slice(0, n)
  const space = perms(n)
  const sol = rng.pick(space)
  const pool = []
  for (let a = 0; a < n; a++) {
    for (let b = 0; b < n; b++) {
      if (a === b) continue
      const key = `${Math.min(a, b)}-${Math.max(a, b)}`
      const d = sol[b] - sol[a]
      if (d === 1) pool.push({ key, text: `${N[b]}緊坐在${N[a]}的右邊`, test: (s) => s[b] === s[a] + 1 })
      if (d > 0) pool.push({ key, text: `${N[a]}坐在${N[b]}左邊某處`, test: (s) => s[a] < s[b] })
      if (a < b) {
        const g = Math.abs(d)
        if (g === 1) pool.push({ key, text: `${N[a]}與${N[b]}相鄰而坐`, test: (s) => Math.abs(s[a] - s[b]) === 1 })
        if (g > 1) pool.push({ key, text: `${N[a]}與${N[b]}不相鄰`, test: (s) => Math.abs(s[a] - s[b]) > 1 })
        if (g >= 2 && g <= 4) pool.push({ key, text: `${N[a]}與${N[b]}之間恰好隔着${CN[g - 1]}個座位`, test: (s) => Math.abs(s[a] - s[b]) === g })
      }
    }
    const end = sol[a] === 0 || sol[a] === n - 1
    pool.push(end
      ? { key: `p${a}`, text: `${N[a]}坐在這一排的其中一端`, test: (s) => s[a] === 0 || s[a] === n - 1 }
      : { key: `p${a}`, text: `${N[a]}不坐在任何一端`, test: (s) => s[a] !== 0 && s[a] !== n - 1 })
    if (n === 5 && sol[a] === 2) pool.push({ key: `p${a}`, fixed: true, text: `${N[a]}坐在正中間`, test: (s) => s[a] === 2 })
  }
  const chosen = uniqueClues(rng, space, pool, sol, { max: hard ? 6 : 5, min: hard ? 4 : 3 })
  if (!chosen) return null
  const order = rng.shuffle(chosen)
  const bySeat = range(n, (i) => sol.indexOf(i))
  const { text: path, deduced, told } = solveTrace(space, order, (left) => fixedFacts(left, n, (i, p) => `${N[i]}坐 ${p + 1} 號位`),
    narrowHint(n, (i, vals) => `${N[i]}只可能坐 ${either(vals.map((p) => `${p + 1}`)).replace('或', ' 或 ')} 號位`))
  if (!told || (!hard && deduced < 1)) return null
  const seat = rng.int(0, n - 1)
  if (order.some((c) => c.text === `${N[bySeat[seat]]}坐在正中間`)) return null
  const wrong = range(n).filter((p) => p !== seat && !order.some((c) => c.text === `${N[bySeat[p]]}坐在正中間`)).sort((p, q) => Math.abs(p - seat) - Math.abs(q - seat)).slice(0, 3).map((p) => N[bySeat[p]])
  return {
    question: `${list(N)}${CN[n]}人並排坐在同一排的 ${n} 個座位上，面向同一方向。座位由左至右編為 1 至 ${n} 號（左右均以就座者面向的方向為準）。已知：\n${clues(order)}\n\n坐在 ${seat + 1} 號位的是誰？`,
    answer: N[bySeat[seat]],
    wrong,
    explanation: `${path}，得出唯一符合全部條件的座位（1 至 ${n} 號）：${list(bySeat.map((i) => N[i]))}。所以答案是${N[bySeat[seat]]}。`,
  }
}

// ---------------------------------------------------------------- truth tellers

const TRUTH_CTX = [
  { what: '打破了會議室的花瓶', did: '打破花瓶的', act: '打破花瓶' },
  { what: '取走了檔案室的鑰匙', did: '取走鑰匙的', act: '取走鑰匙' },
  { what: '獲得了本月的服務之星獎', did: '獲獎的', act: '獲獎' },
  { what: '誤刪了共用資料夾內的檔案', did: '誤刪檔案的', act: '誤刪檔案' },
  { what: '抽中了抽獎活動的頭獎', did: '抽中頭獎的', act: '抽中頭獎' },
]

function truth(rng, hard, v) {
  return v % 2 === 0 ? culprit(rng, hard) : knights(rng, hard)
}

function culprit(rng, hard) {
  const n = hard ? 5 : 4
  const N = NAMES.slice(0, n)
  const ctx = rng.pick(TRUTH_CTX)
  const k = rng.pick(hard ? [1, 2, n - 1, n - 2] : [1, 1, n - 1])
  const world = range(n)
  const stmt = (sp) => {
    const others = world.filter((i) => i !== sp)
    const o = rng.pick(others)
    const kind = hard ? rng.int(0, 4) : rng.pick([0, 0, 1, 2])
    if (kind === 0) return { text: `${ctx.did}是${N[o]}。`, test: (w) => w === o }
    if (kind === 1) return { text: `${ctx.did}不是我。`, test: (w) => w !== sp }
    if (kind === 2) return { text: `${ctx.did}不是${N[o]}。`, test: (w) => w !== o }
    if (kind === 3) {
      const [p, q] = rng.sample(others, 2).sort()
      return { text: `${ctx.did}是${N[p]}或${N[q]}。`, test: (w) => w === p || w === q }
    }
    const [p, q] = rng.sample(others, 2).sort()
    return { text: `${N[p]}和${N[q]}都沒有${ctx.act}。`, test: (w) => w !== p && w !== q }
  }
  const st = world.map(stmt)
  if (uniq(st.map((s) => world.map(s.test).join())).length < n) return null
  const count = (w) => st.filter((s) => s.test(w)).length
  const sols = world.filter((w) => count(w) === k)
  if (sols.length !== 1) return null
  const w = sols[0]
  const rule = k === 1 ? '只有一人說真話' : k === n - 1 ? '只有一人說假話' : `恰好有${CN[k]}人說真話`
  const tellers = world.filter((i) => st[i].test(w)).map((i) => N[i])
  const liars = world.filter((i) => !st[i].test(w)).map((i) => N[i])
  // Look for a contradictory pair to teach the standard method.
  let hint = ''
  for (const i of world) for (const j of world) {
    if (i < j && !hint && world.every((x) => st[i].test(x) !== st[j].test(x))) hint = `${N[i]}和${N[j]}的話互相矛盾，必有一真一假。`
  }
  const tally = world.map((x) => `${N[x]}—${count(x)} 句`).join('，')
  return {
    question: `${list(N)}${CN[n]}人中恰好有一人${ctx.what}。各人的說法如下：\n${st.map((s, i) => `${N[i]}：「${s.text}」`).join('\n')}\n已知${CN[n]}人中${rule}。\n\n${ctx.did}是誰？`,
    answer: N[w],
    wrong: rng.sample(world.filter((i) => i !== w), 3).map((i) => N[i]),
    explanation: `${hint}逐一假設${ctx.did}人，並數出真話的句數（${tally}）。只有假設是${N[w]}時才符合「${rule}」，此時${list(tellers)}說真話，${list(liars)}說假話。`,
  }
}

function knights(rng, hard) {
  const n = hard ? 4 : 3
  const N = NAMES.slice(0, n)
  const idx = range(n)
  const worlds = range(2 ** n, (m) => idx.map((i) => Boolean(m & (1 << i))))
  const T = (w) => w.filter(Boolean).length
  const stmt = (sp) => {
    const others = idx.filter((i) => i !== sp)
    const [o, p] = rng.sample(others, 2)
    const [x, y] = [o, p].sort()
    const kinds = [
      () => ({ text: `${N[o]}是說謊者。`, test: (w) => !w[o] }),
      () => ({ text: `${N[o]}是誠實者。`, test: (w) => w[o] }),
      () => ({ text: `我和${N[o]}屬於同一類。`, test: (w) => w[sp] === w[o] }),
      () => ({ text: `我和${N[o]}屬於不同類。`, test: (w) => w[sp] !== w[o] }),
      () => ({ text: `${N[x]}和${N[y]}都是說謊者。`, test: (w) => !w[x] && !w[y] }),
      () => ({ text: `${N[x]}和${N[y]}之中至少有一人是誠實者。`, test: (w) => w[x] || w[y] }),
      () => ({ text: `我們${CN[n]}人之中恰好有一人是誠實者。`, test: (w) => T(w) === 1 }),
      () => ({ text: `我們${CN[n]}人之中恰好有兩人是誠實者。`, test: (w) => T(w) === 2 }),
      () => ({ text: `我們${CN[n]}人都是說謊者。`, test: (w) => T(w) === 0 }),
      () => ({ text: `${N[x]}和${N[y]}屬於同一類。`, test: (w) => w[x] === w[y] }),
    ]
    return rng.pick(hard ? kinds : kinds.slice(0, 9))()
  }
  const st = idx.map(stmt)
  if (uniq(st.map((s) => s.text)).length < n) return null
  const sols = worlds.filter((w) => idx.every((i) => w[i] === st[i].test(w)))
  if (sols.length !== 1) return null
  const w = sols[0]
  const desc = (m) => {
    const t = idx.filter((i) => m[i]).map((i) => N[i])
    if (t.length === 0) return `${CN[n]}人都是說謊者`
    if (t.length === n) return `${CN[n]}人都是誠實者`
    return `只有${list(t)}是誠實者`
  }
  const near = rng.shuffle(worlds.filter((m) => m !== w)).sort((a, b) => idx.filter((i) => a[i] !== w[i]).length - idx.filter((i) => b[i] !== w[i]).length)
  const role = (b) => (b ? '誠實者' : '說謊者')
  const clash = (m) => idx.filter((i) => m[i] !== st[i].test(m))
  // Prefer a speaker whose own words already rule out one identity.
  const selfFixed = idx.find((i) => worlds.filter((m) => m[i] !== w[i]).every((m) => st[i].test(m) !== m[i]))
  let lead
  if (selfFixed !== undefined) {
    lead = `${N[selfFixed]}不可能是${role(!w[selfFixed])}，否則其話便與身份矛盾，所以${N[selfFixed]}是${role(w[selfFixed])}。`
  } else {
    const rejected = worlds.filter((m) => m[0] !== w[0]).sort((x, y) => clash(x).length - clash(y).length)[0]
    lead = `先假設甲是${role(!w[0])}：無論其餘各人身份如何都會出現矛盾（例如「${desc(rejected)}」時，${N[clash(rejected)[0]]}的話與身份不符），所以甲是${role(w[0])}。`
  }
  const check = idx.map((i) => `${N[i]}的話為${st[i].test(w) ? '真' : '假'}`).join('、')
  return {
    question: `某島上的居民只有兩類：誠實者永遠說真話，說謊者永遠說假話。島上居民${list(N)}各說了一句話：\n${st.map((s, i) => `${N[i]}：「${s.text}」`).join('\n')}\n\n下列哪一項正確？`,
    answer: desc(w),
    wrong: near.slice(0, 3).map(desc),
    explanation: `${lead}再逐一檢驗其餘組合，唯一沒有矛盾的情況是「${desc(w)}」，此時${check}，均與各人身份相符。`,
  }
}

// ---------------------------------------------------------------- syllogisms

const GROUPS = [
  ['某機構的員工', ['義工', '泳隊成員', '棋會會員', '合唱團成員', '兼職導師', '急救員', '評審員', '夜班員工', '項目主任', '工會會員']],
  ['某社團的會員', ['書法家', '攝影師', '長跑愛好者', '理事', '捐血者', '導賞員', '調解員', '專欄作家', '業餘畫家', '司儀']],
  ['某研討會的參加者', ['研究員', '講者', '留學生', '校友', '撰稿人', '主持人', '贊助人', '顧問', '籌委', '得獎者']],
  ['某培訓課程的學員', ['組長', '助教', '兼讀生', '獎學金得主', '宿舍住客', '球隊隊員', '辯論隊成員', '學生代表', '交換生', '兼職導師']],
]

const PROP = {
  all: { say: (x, y) => `所有${x}都是${y}`, test: (m, x, y) => (m & x & ~y) === 0 },
  no: { say: (x, y) => `沒有${x}是${y}`, test: (m, x, y) => (m & x & y) === 0 },
  some: { say: (x, y) => `有些${x}是${y}`, test: (m, x, y) => (m & x & y) !== 0 },
  somenot: { say: (x, y) => `有些${x}不是${y}`, test: (m, x, y) => (m & x & ~y) !== 0 },
}

// Bit r of a model says whether Venn region r is inhabited.
const MASKS = {}
function masks(k) {
  if (!MASKS[k]) MASKS[k] = range(k, (t) => range(2 ** k).reduce((acc, r) => (r & (1 << t) ? acc | (1 << r) : acc), 0))
  return MASKS[k]
}
const holds = (m, [f, x, y], M) => PROP[f].test(m, M[x], M[y])

const SYLLOGISMS = {
  easy: [
    { p: [['all', 0, 1], ['all', 1, 2]], c: ['all', 0, 2], why: (t) => `${t[0]}全部包含在${t[1]}之內，${t[1]}又全部包含在${t[2]}之內，所以所有${t[0]}都是${t[2]}。反過來則不成立：${t[2]}之中可以有不屬於${t[0]}的人。` },
    { p: [['all', 0, 1], ['no', 1, 2]], c: ['no', 0, 2], why: (t) => `${t[0]}全部是${t[1]}，而${t[1]}與${t[2]}沒有交集，所以${t[0]}與${t[2]}也沒有交集。` },
    { p: [['no', 1, 2], ['all', 0, 2]], c: ['no', 0, 1], why: (t) => `${t[0]}全部是${t[2]}，而${t[1]}與${t[2]}沒有交集，所以沒有${t[0]}是${t[1]}。` },
    { p: [['some', 0, 1], ['all', 1, 2]], c: ['some', 0, 2], why: (t) => `那些同時是${t[1]}的${t[0]}，必然也是${t[2]}，所以有些${t[0]}是${t[2]}。其餘${t[0]}是否也是${t[2]}，則無從得知。` },
    { p: [['some', 0, 1], ['no', 1, 2]], c: ['somenot', 0, 2], why: (t) => `那些同時是${t[1]}的${t[0]}一定不是${t[2]}，所以有些${t[0]}不是${t[2]}。至於其他${t[0]}是否也是${t[2]}，前提沒有交代。` },
    { p: [['all', 1, 0], ['some', 1, 2]], c: ['some', 0, 2], why: (t) => `那些同時是${t[2]}的${t[1]}也是${t[0]}，所以有些${t[0]}是${t[2]}。但不能推廣到所有${t[0]}。` },
    { p: [['all', 1, 0], ['somenot', 1, 2]], c: ['somenot', 0, 2], why: (t) => `那些不是${t[2]}的${t[1]}同時是${t[0]}，所以有些${t[0]}不是${t[2]}。` },
    { p: [['all', 0, 1], ['somenot', 2, 1]], c: ['somenot', 2, 0], why: (t) => `所有${t[0]}都是${t[1]}，因此不是${t[1]}的人一定不是${t[0]}。既然有些${t[2]}不是${t[1]}，這些${t[2]}就不是${t[0]}。` },
  ],
  hard: [
    { p: [['all', 0, 1], ['all', 1, 2], ['no', 2, 3]], c: ['no', 3, 0], why: (t) => `${t[0]}包含於${t[1]}，${t[1]}包含於${t[2]}，而${t[2]}與${t[3]}沒有交集，所以${t[3]}與${t[0]}也沒有交集。` },
    { p: [['some', 0, 1], ['all', 1, 2], ['all', 2, 3]], c: ['some', 3, 0], why: (t) => `同時是${t[1]}的那些${t[0]}，都是${t[2]}，因而也是${t[3]}，所以有些${t[3]}是${t[0]}。` },
    { p: [['some', 0, 1], ['all', 1, 2], ['no', 2, 3]], c: ['somenot', 0, 3], why: (t) => `同時是${t[1]}的那些${t[0]}都是${t[2]}，而${t[2]}都不是${t[3]}，所以有些${t[0]}不是${t[3]}。` },
    { p: [['all', 1, 0], ['some', 1, 2], ['all', 2, 3]], c: ['some', 0, 3], why: (t) => `同時是${t[2]}的那些${t[1]}既是${t[0]}，也是${t[3]}，所以有些${t[0]}是${t[3]}。` },
    { p: [['all', 0, 1], ['all', 1, 2], ['somenot', 3, 2]], c: ['somenot', 3, 0], why: (t) => `${t[0]}都是${t[1]}，${t[1]}都是${t[2]}，即${t[0]}都是${t[2]}，所以不是${t[2]}的那些${t[3]}一定不是${t[0]}。` },
    { p: [['all', 1, 0], ['somenot', 1, 2], ['all', 3, 2]], c: ['somenot', 0, 3], why: (t) => `所有${t[3]}都是${t[2]}，所以不是${t[2]}的那些${t[1]}也不是${t[3]}；而這些${t[1]}都是${t[0]}，因此有些${t[0]}不是${t[3]}。` },
    { p: [['no', 0, 1], ['all', 2, 1], ['some', 3, 2]], c: ['somenot', 3, 0], why: (t) => `同時是${t[2]}的那些${t[3]}都是${t[1]}，而${t[1]}與${t[0]}沒有交集，所以有些${t[3]}不是${t[0]}。` },
    { p: [['all', 0, 1], ['no', 2, 1], ['all', 3, 2]], c: ['no', 0, 3], why: (t) => `${t[0]}都是${t[1]}，${t[3]}都是${t[2]}，而${t[2]}與${t[1]}沒有交集，所以沒有${t[0]}是${t[3]}。` },
    { p: [['all', 1, 0], ['some', 1, 2], ['no', 2, 3]], c: ['somenot', 0, 3], why: (t) => `同時是${t[2]}的那些${t[1]}都是${t[0]}，而${t[2]}都不是${t[3]}，所以有些${t[0]}不是${t[3]}。` },
    { p: [['all', 0, 1], ['all', 2, 3], ['no', 1, 3]], c: ['no', 2, 0], why: (t) => `${t[0]}都是${t[1]}，${t[2]}都是${t[3]}，而${t[1]}與${t[3]}沒有交集，所以沒有${t[2]}是${t[0]}。` },
  ],
}

/** Work out, once per template, which conclusions are entailed. */
function analyse(tpl) {
  if (tpl.done) return tpl
  const k = Math.max(...tpl.p.flatMap(([, x, y]) => [x, y])) + 1
  const M = masks(k)
  const models = []
  for (let m = 0; m < 2 ** (2 ** k); m++) if (M.every((x) => m & x) && tpl.p.every((p) => holds(m, p, M))) models.push(m)
  if (!models.length || !models.every((m) => holds(m, tpl.c, M))) throw new Error('invalid syllogism template')
  const cands = []
  for (const f of Object.keys(PROP)) for (let x = 0; x < k; x++) for (let y = 0; y < k; y++) {
    if (x === y) continue
    const c = [f, x, y]
    if (tpl.p.some(([, a, b]) => (a === x && b === y) || (a === y && b === x))) continue
    if (!models.every((m) => holds(m, c, M))) cands.push({ c, possible: models.some((m) => holds(m, c, M)) })
  }
  tpl.done = { k, cands }
  return tpl
}

function syllogism(rng, hard, v) {
  const bank = hard ? SYLLOGISMS.hard : SYLLOGISMS.easy
  const tpl = analyse(bank[v % bank.length])
  const { k, cands } = tpl.done
  const [where, nouns] = rng.pick(GROUPS)
  const t = rng.sample(nouns, k)
  const say = ([f, x, y]) => PROP[f].say(t[x], t[y])
  const [, cx, cy] = tpl.c
  const samePair = (c) => (c[1] === cx && c[2] === cy) || (c[1] === cy && c[2] === cx)
  const norm = ([f, x, y]) => (f === 'no' || f === 'some' ? `${f}${Math.min(x, y)}${Math.max(x, y)}` : `${f}${x}${y}`)
  const ranked = [
    ...rng.shuffle(cands.filter((d) => samePair(d.c) && d.possible)),
    ...rng.shuffle(cands.filter((d) => !samePair(d.c) && d.possible)),
    ...rng.shuffle(cands.filter((d) => !d.possible)),
  ]
  const picked = []
  const seen = new Set()
  const limitSame = hard ? 2 : 3
  for (const d of ranked) {
    if (picked.length === 3) break
    if (seen.has(norm(d.c))) continue
    if (samePair(d.c) && picked.filter((p) => samePair(p.c)).length >= limitSame) continue
    seen.add(norm(d.c))
    picked.push(d)
  }
  const maybe = picked.find((d) => d.possible)
  const never = picked.find((d) => !d.possible)
  const note = [maybe && `「${say(maybe.c)}」只是有可能成立，並非必然`, never && `「${say(never.c)}」與前提矛盾`].filter(Boolean).join('；')
  return {
    question: `關於${where}，已知：\n${rng.shuffle(tpl.p).map((p) => `${say(p)}。`).join('\n')}\n（題中提及的每類人都至少有一人；「有些」指「至少有一個」。）\n\n根據上述資料，下列哪一項必然正確？`,
    answer: say(tpl.c),
    wrong: picked.map((d) => say(d.c)),
    explanation: `${tpl.why(t)}${note}。`,
  }
}

// ---------------------------------------------------------------- conditionals

const COND_CTX = [
  { intro: '某部門安排下週的會議，須遵守以下規定：', subj: ['陳主任', '李主任', '黃主任', '梁主任', '何主任'], yes: '出席', no: '不出席' },
  { intro: '某機構挑選外訪代表，須遵守以下規定：', subj: ['甲', '乙', '丙', '丁', '戊'], yes: '入選', no: '不入選' },
  { intro: '某委員會審議多項撥款計劃，結果須符合以下規定：', subj: ['甲計劃', '乙計劃', '丙計劃', '丁計劃', '戊計劃'], yes: '獲通過', no: '不獲通過' },
  { intro: '某活動中心本週六的場地安排須符合以下規定：', subj: ['禮堂', '球場', '泳池', '展覽室', '演講廳'], yes: '開放', no: '不開放' },
  { intro: '某部門本季的工程安排須符合以下規定：', subj: ['道路工程', '橋樑工程', '渠務工程', '照明工程', '綠化工程'], yes: '動工', no: '不動工' },
  { intro: '某培訓中心下月的開班安排須符合以下規定：', subj: ['葡語班', '英語班', '電腦班', '急救班', '寫作班'], yes: '開辦', no: '不開辦' },
]

// A literal is [variable, truth value].
const lit = (w, [i, b]) => w[i] === b
const neg = ([i, b]) => [i, !b]
const WORLDS = range(32, (m) => range(5, (i) => Boolean(m & (1 << i))))

function condLang(ctx, subj) {
  const verb = ([, b]) => (b ? ctx.yes : ctx.no)
  const s = (l) => `${subj[l[0]]}${verb(l)}`
  const imp = (A, B) => (w) => !lit(w, A) || lit(w, B)
  const or = (A, B) => (w) => lit(w, A) || lit(w, B)
  const and = (A, B) => (w) => lit(w, A) && lit(w, B)
  return {
    s,
    if: (A, B) => ({ kind: 'imp', text: `如果${s(A)}，那麼${s(B)}`, test: imp(A, B) }),
    when: (A, B) => ({ kind: 'imp', text: `只要${s(A)}，${subj[B[0]]}就${verb(B)}`, test: imp(A, B) }),
    // 只有 B，A 才…  means A -> B
    nec: (A, B) => ({ kind: 'nec', text: `只有${s(B)}，${subj[A[0]]}才${verb(A)}`, test: imp(A, B) }),
    or: (A, B) => ({ kind: 'or', text: `「${s(A)}」和「${s(B)}」至少有一項成立`, test: or(A, B) }),
    nand: (A, B) => ({ kind: 'nand', text: `「${s(A)}」和「${s(B)}」至少有一項不成立`, test: (w) => !and(A, B)(w) }),
    never: (A, B) => ({ text: `「${s(A)}」和「${s(B)}」不會同時成立`, test: (w) => !and(A, B)(w) }),
  }
}

const T = (i) => [i, true]
const F = (i) => [i, false]

function condEquiv(rng, hard, v, G) {
  const { s } = G
  const forms = hard ? ['nec', 'or', 'if'] : ['if', 'nec', 'when']
  const form = forms[v % forms.length]
  const A = hard && form === 'if' ? F(0) : T(0)
  const B = T(1)
  const rule = G[form](A, B)
  const eq = (r) => WORLDS.every((w) => r.test(w) === rule.test(w))
  let good
  let bad
  let why
  if (form === 'or') {
    good = G.if(F(0), B)
    bad = [G.if(A, F(1)), G.if(A, B), G.if(F(0), F(1)), G.if(B, F(0))]
    why = `原句只要求至少一項成立，兩項可以同時成立。所以若${s(F(0))}，則必定${s(B)}；但由其中一項成立，不能推出另一項不成立。`
  } else if (form === 'nec') {
    good = hard ? rng.pick([G.never(A, F(1)), G.if(A, B)]) : G.if(F(1), F(0))
    bad = [G.if(B, A), G.if(F(0), F(1)), G.nec(B, A), G.never(B, F(0))]
    why = `「只有……才……」引出的是必要條件：${s(B)}是${s(A)}的必要條件。所以若${s(A)}，則${s(B)}；若${s(F(1))}，則${s(F(0))}。但${s(B)}並不保證${s(A)}。`
  } else {
    good = hard ? rng.pick([G.never(A, F(1)), G.or(neg(A), B)]) : G.if(F(1), F(0))
    bad = hard ? [G.if(B, A), G.if(neg(A), F(1)), G.never(B, neg(A)), G.or(A, F(1)), G.never(neg(A), F(1))] : [G.if(B, A), G.if(neg(A), F(1)), G.nec(B, T(0)), G.never(B, neg(A))]
    why = `「${s(A)}」是「${s(B)}」的充分條件，原句只排除「${s(A)}而${s(F(1))}」這一種情況。因此否定後件可否定前件（逆否推理），但肯定後件或否定前件都不能得出確定結論。`
  }
  if (!eq(good)) throw new Error('bad equivalence')
  return {
    question: `已知：${rule.text}。\n\n下列哪一項與上述語句的邏輯含義相同？`,
    answer: good.text,
    wrong: rng.sample(bad.filter((r) => !eq(r)), 3).map((r) => r.text),
    explanation: why,
  }
}

/** One inference step from literal `from` to a literal on variable j. */
function condStep(rng, G, from, j, types) {
  const type = rng.pick(types)
  let to = [j, rng.next() < 0.5]
  if (type === 'nec') {
    to = [j, from[1]]
    return from[1] ? { rule: G.nec(from, to), from, to, fwd: true } : { rule: G.nec(T(j), T(from[0])), from, to, fwd: false }
  }
  if (type === 'nand') {
    if (!from[1]) return null
    return { rule: G.nand(from, T(j)), from, to: F(j), fwd: true }
  }
  if (type === 'or') {
    if (from[1]) to = T(j)
    const [a, b] = rng.shuffle([neg(from), to])
    return { rule: G.or(a, b), from, to, fwd: true }
  }
  const fwd = rng.next() < 0.5
  return { rule: fwd ? G[type](from, to) : G[type](neg(to), neg(from)), from, to, fwd }
}

function stepWhy({ rule, from, to, fwd }, s) {
  if (rule.kind === 'or') return `既然${s(from)}，「至少一項成立」的規定要求${s(to)}`
  if (rule.kind === 'nand') return `既然${s(from)}，與之不能並存的另一項便不成立，故${s(to)}`
  if (rule.kind === 'nec') return fwd ? `${s(to)}是${s(from)}的必要條件，故${s(to)}` : `既然${s(from)}，必要條件不具備，故${s(to)}`
  return fwd ? `由${s(from)}直接推出${s(to)}` : `由${s(from)}按逆否推理得出${s(to)}`
}

function conditional(rng, hard, v) {
  const ctx = rng.pick(COND_CTX)
  const G = condLang(ctx, rng.shuffle(ctx.subj))
  const { s } = G
  const mode = hard ? ['chain', 'equiv', 'impossible', 'chain'][v % 4] : ['chain', 'equiv', 'chain'][v % 3]
  if (mode === 'equiv') return condEquiv(rng, hard, Math.floor(v / (hard ? 4 : 3)), G)

  const len = hard ? 3 : 2
  const types = hard ? ['if', 'nec', 'or', 'nand', 'when'] : ['if', 'nec', 'when']
  const start = [0, rng.next() < 0.5]
  const steps = []
  let cur = start
  for (let i = 0; i < len; i++) {
    const st = condStep(rng, G, cur, i + 1, types)
    if (!st) return null
    steps.push(st)
    cur = st.to
  }
  if (hard && uniq(steps.map((st) => st.rule.kind)).length < 2) return null
  const rules = steps.map((st) => st.rule)
  const explain = steps.map((st) => stepWhy(st, s)).join('；')

  if (mode === 'impossible') {
    const models = WORLDS.filter((w) => rules.every((r) => r.test(w)))
    const ok = (set) => models.some((w) => set.every((l) => lit(w, l)))
    const bad = [start, neg(cur)]
    if (ok(bad)) throw new Error('chain broken')
    const opts = []
    for (let i = 0; i <= len; i++) for (let j = i + 2; j <= len; j++) for (const a of [true, false]) for (const b of [true, false]) {
      if (ok([[i, a], [j, b]])) opts.push([[i, a], [j, b]])
    }
    const say = (set) => `${s(set[0])}，而${s(set[1])}`
    return {
      question: `${ctx.intro}\n${clues(rng.shuffle(rules))}\n\n下列哪一種情況不可能出現？`,
      answer: say(bad),
      wrong: rng.sample(opts, 3).map(say),
      explanation: `假設${s(start)}：${explain}。因此「${say(bad)}」不可能出現；其餘三種情況都可找到符合全部規定的安排。`,
    }
  }

  // Side rules on further variables whose values stay undetermined.
  const sides = range(4 - len, (k) => {
    const j = len + 1 + k
    const mid = steps[rng.int(0, len - 2)].to
    return { j, rule: rng.next() < 0.5 ? G.if(T(j), mid) : G.if(neg(mid), F(j)) }
  })
  const all = [...rules, ...sides.map((x) => x.rule)]
  const models = WORLDS.filter((w) => all.every((r) => r.test(w)) && lit(w, start))
  const must = (l) => models.every((w) => lit(w, l))
  if (!must(cur)) throw new Error('chain broken')
  const wrong = [...sides.map((x) => [x.j, rng.next() < 0.5]), ...steps.slice(0, -1).map((st) => neg(st.to))]
  if (wrong.some(must)) throw new Error('distractor follows')
  const open = sides.map((x) => `「${x.rule.text}」`).join('和')
  return {
    question: `${ctx.intro}\n${clues(rng.shuffle(all))}\n又已知：${s(start)}。\n\n根據上述資料，下列哪一項必然正確？`,
    answer: s(cur),
    wrong: wrong.map(s),
    explanation: `從「${s(start)}」出發：${explain}。至於${open}，已知的情況只是肯定了後件或否定了前件，推不出確定結論。`,
  }
}

// ---------------------------------------------------------------- kinship

const MALE = ['志明', '家豪', '偉文', '俊傑', '國強', '子軒', '建華', '永康', '浩然', '振宇']
const FEMALE = ['美玲', '嘉欣', '淑芬', '詠詩', '慧敏', '雅婷', '佩珊', '凱琳', '婉儀', '曉彤']

function family() {
  const P = {}
  const add = (id, sex, parents = []) => (P[id] = { id, sex, parents, spouse: null, age: 0 })
  const wed = (a, b) => { P[a].spouse = b; P[b].spouse = a }
  return { P, add, wed }
}

const isSib = (P, a, b) => a !== b && P[a].parents.length > 0 && P[a].parents.join() === P[b].parents.join()

/** What is `a` to `b`? Returns a canonical term or null. */
function relation(P, a, b) {
  const A = P[a]
  const m = A.sex === 'm'
  const g = (x, y) => (m ? x : y)
  if (A.spouse === b) return g('丈夫', '妻子')
  if (P[b].parents.includes(a)) return g('父親', '母親')
  if (A.parents.includes(b)) return g('兒子', '女兒')
  if (isSib(P, a, b)) return A.age > P[b].age ? g('哥哥', '姐姐') : g('弟弟', '妹妹')
  for (const p of P[b].parents) {
    const pat = P[p].sex === 'm'
    if (P[p].parents.includes(a)) return pat ? g('祖父', '祖母') : g('外祖父', '外祖母')
    if (isSib(P, a, p)) return pat ? g(A.age > P[p].age ? '伯父' : '叔父', '姑母') : g('舅父', '姨母')
    if (A.spouse && isSib(P, A.spouse, p)) return pat ? g('姑丈', P[A.spouse].age > P[p].age ? '伯母' : '嬸母') : g('姨丈', '舅母')
    for (const q of A.parents) if (isSib(P, p, q)) return (pat && P[q].sex === 'm' ? '堂' : '表') + (A.age > P[b].age ? g('哥', '姐') : g('弟', '妹'))
  }
  for (const q of A.parents) {
    if (isSib(P, q, b)) return P[q].sex === 'm' ? g('姪兒', '姪女') : g('外甥', '外甥女')
  }
  return null
}

const KIN_POOL = {
  2: { m: ['祖父', '外祖父'], f: ['祖母', '外祖母'] },
  1: { m: ['父親', '伯父', '叔父', '舅父', '姑丈', '姨丈'], f: ['母親', '姑母', '姨母', '伯母', '嬸母', '舅母'] },
  0: { m: ['哥哥', '弟弟', '堂哥', '堂弟', '表哥', '表弟'], f: ['姐姐', '妹妹', '堂姐', '堂妹', '表姐', '表妹'] },
  '-1': { m: ['兒子', '姪兒', '外甥'], f: ['女兒', '姪女', '外甥女'] },
}
const genOf = (term, sex) => Number(Object.keys(KIN_POOL).find((g) => KIN_POOL[g][sex].includes(term)))

function kinWrong(rng, term, sex) {
  const g = genOf(term, sex)
  const swap = term[0] === '堂' ? `表${term[1]}` : term[0] === '表' ? `堂${term[1]}` : null
  const same = rng.shuffle(KIN_POOL[g][sex].filter((x) => x !== term))
  const other = rng.shuffle(Object.keys(KIN_POOL).filter((k) => Number(k) !== g).flatMap((k) => KIN_POOL[k][sex]))
  return uniq([...(swap ? [swap] : []), ...same.slice(0, 2), ...other]).slice(0, 3)
}

/** A statement linking two directly related people, in either direction. */
function kinFact(rng, P, name, a, b) {
  if (rng.next() < 0.5) [a, b] = [b, a]
  const r = relation(P, a, b)
  return `${name[a]}是${name[b]}的${r}`
}

const usedKin = new Set()

function kinship(rng, hard, v) {
  if (v % 2 === 1) return kinRiddle(rng, hard, v)
  const { P, add, wed } = family()
  const sex = () => rng.pick(['m', 'f'])
  const opp = (x) => (x === 'm' ? 'f' : 'm')
  add('gf', 'm'); add('gm', 'f'); wed('gf', 'gm')
  const s1 = sex()
  const s2 = sex()
  add('c1', s1, ['gf', 'gm']); add('c2', s2, ['gf', 'gm'])
  P.c1.age = rng.pick([1, 2]); P.c2.age = 3 - P.c1.age
  add('w1', opp(s1)); wed('c1', 'w1')
  add('w2', opp(s2)); wed('c2', 'w2')
  const par = (c, w) => (P[c].sex === 'm' ? [c, w] : [w, c])
  add('g1', sex(), par('c1', 'w1')); add('g2', sex(), par('c2', 'w2'))
  add('g3', sex(), par('c1', 'w1'))
  ;[P.g1.age, P.g2.age, P.g3.age] = rng.shuffle([1, 2, 3])
  const gp = rng.pick(['gf', 'gm'])

  // Each chain lists people linked by parent, sibling or spouse facts.
  const easy = [['g1', 'c1', 'c2'], ['g1', 'c1', gp], ['g3', 'c1', 'c2'], ['c2', 'c1', 'g1'], ['g2', 'c2', 'c1']]
  const tough = [['g1', 'c1', 'c2', 'g2'], ['g3', 'g1', 'c1', 'c2'], ['g1', 'c1', 'c2', 'w2'], ['g2', 'w2', 'c2', gp], ['c2', gp, 'c1', 'g1']]
  const bank = hard ? tough : easy
  const chain = bank[(v / 2) % bank.length]
  const ends = rng.shuffle([[chain[0], chain[chain.length - 1]], [chain[chain.length - 1], chain[0]]])
  const usable = ends.find(([x, y]) => !Number.isNaN(genOf(relation(P, x, y), P[x].sex)))
  if (!usable) return null
  const [a, b] = usable
  const term = relation(P, a, b)
  if (usedKin.has(`${hard}${term}`)) return null
  usedKin.add(`${hard}${term}`)
  const males = rng.shuffle(MALE)
  const females = rng.shuffle(FEMALE)
  const name = {}
  for (const id of Object.keys(P)) name[id] = P[id].sex === 'm' ? males.pop() : females.pop()
  const facts = chain.slice(1).map((id, i) => kinFact(rng, P, name, chain[i], id))
  const [elder, younger] = P[a].age > P[b].age ? [a, b] : [b, a]
  const ageNote = /^[堂表]/.test(term) ? `；${name[elder]}比${name[younger]}年長` : ''
  const path = chain[0] === b ? chain : [...chain].reverse()
  const walk = path.slice(1).map((id, i) => `${name[id]}是${name[path[i]]}的${relation(P, id, path[i])}`)
  return {
    question: `已知：${rng.shuffle(facts).join('；')}${ageNote}。（題中親屬關係均指血親及其配偶，兄弟姊妹均同父同母。）\n\n${name[a]}是${name[b]}的甚麼人？`,
    answer: term,
    wrong: kinWrong(rng, term, P[a].sex),
    explanation: `從${name[b]}出發逐層推算：${walk.join('，')}。所以${name[a]}是${name[b]}的${term}。`,
  }
}

// Riddles of the form "X is my mother's only daughter's son".
const RIDDLES = [
  { sp: 'm', say: '他是我父親的獨生子的兒子', term: '兒子', why: '說話者是男性，「我父親的獨生子」就是他自己，所以那人是他的兒子。', wrong: ['姪兒', '外甥', '弟弟'] },
  { sp: 'm', say: '他是我母親的父親的兒子', term: '舅父', why: '「我母親的父親」是外祖父，外祖父的兒子即母親的兄弟，是舅父。', wrong: ['伯父', '父親', '表哥'] },
  { sp: 'f', say: '他比我年長，他的父親是我父親的親弟弟', term: '堂哥', why: '父親兄弟的兒子是堂兄弟，比自己年長便是堂哥。', wrong: ['表哥', '哥哥', '堂弟'] },
  { sp: 'm', say: '她比我年輕，她的母親是我母親的親姐姐', term: '表妹', why: '母親姐妹（姨母）的女兒是表姐妹，比自己年輕便是表妹。', wrong: ['堂妹', '妹妹', '表姐'] },
  { sp: 'm', say: '她是我親姐姐的女兒', term: '外甥女', why: '姐妹的女兒稱為外甥女；兄弟的女兒才稱姪女。', wrong: ['姪女', '女兒', '表姐'] },
  { sp: 'm', say: '他的父親是我岳父唯一的女婿', term: '兒子', why: '說話者本人就是岳父的女婿，「我岳父唯一的女婿」即他自己，所以那人是他的兒子。', wrong: ['外甥', '姪兒', '女婿'], hard: true },
  { sp: 'm', say: '他的妻子是我祖父的女兒', term: '姑丈', why: '祖父的女兒是父親的姐妹，即姑母；姑母的丈夫是姑丈。', wrong: ['姨丈', '舅父', '伯父'], hard: true },
  { sp: 'f', say: '他的妻子是我外祖父的女兒，但不是我的母親', term: '姨丈', why: '外祖父的女兒之中除母親外就是姨母，姨母的丈夫是姨丈。', wrong: ['姑丈', '舅父', '叔父'], hard: true },
  { sp: 'm', say: '他的祖母是我母親，而他的父親不是我', term: '姪兒', why: '那人的祖母是說話者的母親，即那人的父親是說話者的兄弟；兄弟的兒子是姪兒。', wrong: ['外甥', '兒子', '堂弟'], hard: true },
  { sp: 'm', say: '他比我年長，他的外祖父正是我的祖父', term: '表哥', why: '那人的外祖父是說話者的祖父，即那人的母親是說話者父親的姐妹（姑母）。姑母的兒子且比自己年長，是表哥。', wrong: ['堂哥', '表弟', '外甥'], hard: true },
]

function kinRiddle(rng, hard, v) {
  const bank = RIDDLES.filter((r) => Boolean(r.hard) === hard)
  const r = bank[Math.floor(v / 2) % bank.length]
  const who = rng.pick(r.sp === 'm' ? MALE : FEMALE)
  const target = Number.isNaN(genOf(r.term, 'm')) ? '女子' : '男子'
  return {
    question: `${who}（${r.sp === 'm' ? '男' : '女'}）指着照片中的一名${target}說：「${r.say}。」（題中親屬關係均指血親及其配偶，不涉及收養或再婚。）\n\n照片中的人是${who}的甚麼人？`,
    answer: r.term,
    wrong: r.wrong,
    explanation: r.why,
  }
}

// ---------------------------------------------------------------- direction

const DIRS = ['北', '東北', '東', '東南', '南', '西南', '西', '西北']
const VEC = { 0: [0, 1], 2: [1, 0], 4: [0, -1], 6: [-1, 0] }
const turn = (d, k) => (((d + k) % 8) + 8) % 8
const dirOf = (x, y) => {
  if (x === 0) return y > 0 ? '北' : '南'
  if (y === 0) return x > 0 ? '東' : '西'
  return (x > 0 ? '東' : '西') + (y > 0 ? '北' : '南')
}
const dirWrong = (rng, ans) => {
  const i = DIRS.indexOf(ans)
  if (i % 2) return [2, -2, 4].map((k) => DIRS[turn(i, k)])
  return [4, ...rng.sample([2, -2, 1, -1], 2)].map((k) => DIRS[turn(i, k)])
}

function direction(rng, hard, v) {
  const who = rng.pick(PEOPLE)
  const kind = hard ? ['walk', 'walkdir', 'turn', 'shadow', 'rel'][v % 5] : ['walk', 'turn', 'walkdir', 'rel', 'shadow'][v % 5]
  if (kind === 'walk' || kind === 'walkdir') {
    const [p, q, r] = rng.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 6, 10], [12, 5, 13], [4, 3, 5]])
    const unit = rng.pick([10, 20, 50, 100])
    const legs = hard ? 4 : 3
    let d = rng.pick([0, 2, 4, 6])
    const d0 = d
    // Choose leg lengths, then adjust the last leg on each axis to hit (p, q).
    const moves = []
    for (let i = 0; i < legs; i++) {
      const t = i === 0 ? 0 : rng.pick([2, -2])
      d = turn(d, t)
      moves.push({ t, d, len: rng.int(2, 12) })
    }
    const axis = (m) => (VEC[m.d][0] ? 0 : 1)
    const net = [0, 0]
    for (const m of moves) { net[0] += VEC[m.d][0] * m.len; net[1] += VEC[m.d][1] * m.len }
    for (const [ax, target] of [[0, p], [1, q]]) {
      const last = [...moves].reverse().find((m) => axis(m) === ax)
      const sg = VEC[last.d][ax]
      const want = (net[ax] >= 0 ? 1 : -1) * target
      last.len += (want - net[ax]) * sg
      net[ax] = want
    }
    if (moves.some((m) => m.len < 1 || m.len > 20)) return null
    const text = moves.map((m, i) => (i === 0 ? `先向${DIRS[m.d]}走 ${m.len * unit} 米` : `再向${m.t > 0 ? '右' : '左'}轉 90° 走 ${m.len * unit} 米`)).join('，')
    const route = moves.map((m) => `向${DIRS[m.d]} ${m.len * unit} 米`).join('、')
    const [x, y] = net.map((n) => n * unit)
    const netText = `淨位移為向${x > 0 ? '東' : '西'} ${Math.abs(x)} 米、向${y > 0 ? '北' : '南'} ${Math.abs(y)} 米`
    const intro = `${who}從辦事處出發，${text}，到達郵局。`
    if (kind === 'walk') {
      const ans = r * unit
      if (moves.some((m) => m.len === r)) return null
      const total = sum(moves.map((m) => m.len)) * unit
      return {
        question: `${intro}郵局與辦事處的直線距離是多少？`,
        answer: `${ans} 米`,
        wrong: numWrong(rng, ans, [(p + q) * unit, (r + 2) * unit, (r - 1) * unit, total, Math.max(p, q) * unit], { min: unit, spread: unit }).map((n) => `${n} 米`),
        explanation: `各段路線依次為${route}。${netText}，按勾股定理，直線距離 = √(${Math.abs(x)}² + ${Math.abs(y)}²) = ${ans} 米。`,
      }
    }
    const back = hard
    const ans = back ? dirOf(-x, -y) : dirOf(x, y)
    return {
      question: `${intro}${back ? '辦事處' : '郵局'}位於${back ? '郵局' : '辦事處'}的哪一個方向？`,
      answer: `${ans}方`,
      wrong: dirWrong(rng, ans).map((n) => `${n}方`),
      explanation: `各段路線依次為${route}。${netText}，所以郵局在辦事處的${dirOf(x, y)}方${back ? `；反過來看，辦事處在郵局的${ans}方` : ''}。`,
    }
  }
  if (kind === 'turn') {
    const d0 = rng.int(0, 7)
    const opts = hard ? [[1, '順時針轉 45°'], [-1, '逆時針轉 45°'], [3, '順時針轉 135°'], [-3, '逆時針轉 135°'], [2, '向右轉 90°'], [-2, '向左轉 90°'], [4, '向後轉（轉 180°）'], [5, '順時針轉 225°'], [-6, '逆時針轉 270°']]
      : [[2, '向右轉 90°'], [-2, '向左轉 90°'], [4, '向後轉（轉 180°）'], [1, '順時針轉 45°'], [-1, '逆時針轉 45°']]
    const seq = rng.sample(opts, hard ? 4 : 3)
    let d = d0
    const trace = seq.map(([k]) => DIRS[(d = turn(d, k))])
    const ans = DIRS[d]
    const wrongK = DIRS[turn(d0, -sum(seq.map(([k]) => k)))]
    const wrong = uniq([wrongK, ...dirWrong(rng, ans), DIRS[turn(d, 1)], DIRS[turn(d, -1)]]).filter((x) => x !== ans).slice(0, 3)
    return {
      question: `${who}原本面向${DIRS[d0]}方站立，然後在原地依次${seq.map(([, t]) => t).join('、')}（順、逆時針均以俯視圖為準）。${who}現在面向哪一方？`,
      answer: `${ans}方`,
      wrong: wrong.map((n) => `${n}方`),
      explanation: `向右轉即順時針轉，向左轉即逆時針轉。由面向${DIRS[d0]}方開始，每次轉動後依次面向${trace.map((t) => `${t}方`).join('、')}。`,
    }
  }
  if (kind === 'shadow') {
    const morning = (v < 5) !== hard
    const sun = morning ? 2 : 6
    const shade = turn(sun, 4)
    const rel = [[0, '正前方'], [2, '正右方'], [4, '正後方'], [6, '正左方']]
    const [k, relName] = rng.pick(rel)
    const face = turn(shade, -k)
    const time = morning ? '清晨日出後不久' : '傍晚日落前不久'
    const base = `${morning ? '清晨太陽在東方' : '傍晚太陽在西方'}，影子落在${DIRS[shade]}方。${who}的${relName}是${DIRS[shade]}方，所以${who}面向${DIRS[face]}方`
    if (!hard) {
      return {
        question: `${time}，${who}在空地上站立，發現影子落在自己的${relName}。${who}面向哪一方？`,
        answer: `${DIRS[face]}方`,
        wrong: [2, 4, 6].map((j) => `${DIRS[turn(face, j)]}方`),
        explanation: `${base}。`,
      }
    }
    const [k2, t2] = rng.pick([[2, '向右轉 90°'], [-2, '向左轉 90°'], [3, '順時針轉 135°'], [-3, '逆時針轉 135°'], [1, '順時針轉 45°'], [-1, '逆時針轉 45°']])
    const ans = DIRS[turn(face, k2)]
    const wrong = uniq([DIRS[turn(face, -k2)], DIRS[turn(face + 4, k2)], ...dirWrong(rng, ans)]).filter((x) => x !== ans).slice(0, 3)
    return {
      question: `${time}，${who}在空地上站立，發現影子落在自己的${relName}。隨後${who}在原地${t2}${t2.includes('時針') ? '（以俯視圖為準）' : ''}。${who}現在面向哪一方？`,
      answer: `${ans}方`,
      wrong: wrong.map((n) => `${n}方`),
      explanation: `${base}。再${t2}，便面向${ans}方。`,
    }
  }
  // Relative positions of buildings.
  const places = rng.sample(['圖書館', '郵局', '診所', '銀行', '學校', '街市', '警署'], 4)
  const count = hard ? 4 : 3
  const pts = [[0, 0]]
  const legs = []
  for (let i = 1; i < count; i++) {
    const d = rng.pick([0, 2, 4, 6])
    const len = rng.int(1, 6) * 100
    const from = hard && i === 3 ? rng.int(0, 2) : i - 1
    const pt = [pts[from][0] + VEC[d][0] * len, pts[from][1] + VEC[d][1] * len]
    if (pts.some((o) => o[0] === pt[0] && o[1] === pt[1])) return null
    pts.push(pt)
    legs.push(rng.next() < 0.5 ? `${places[i]}在${places[from]}的正${DIRS[d]}方 ${len} 米處` : `${places[from]}在${places[i]}的正${DIRS[turn(d, 4)]}方 ${len} 米處`)
  }
  const [a, b] = rng.shuffle([0, count - 1])
  const dx = pts[a][0] - pts[b][0]
  const dy = pts[a][1] - pts[b][1]
  if (dx === 0 || dy === 0) return null
  const ans = dirOf(dx, dy)
  return {
    question: `${legs.join('；')}。\n\n${places[a]}位於${places[b]}的哪一個方向？`,
    answer: `${ans}方`,
    wrong: dirWrong(rng, ans).map((n) => `${n}方`),
    explanation: `畫出位置圖，以${places[b]}為基準，${places[a]}在其偏${dx > 0 ? '東' : '西'} ${Math.abs(dx)} 米、偏${dy > 0 ? '北' : '南'} ${Math.abs(dy)} 米處，即${ans}方。`,
  }
}

// ---------------------------------------------------------------- matching

const MATCH_CTX = [
  { items: ['財務處', '人事處', '總務處', '公關處'], intro: '分別在財務處、人事處、總務處和公關處工作，每人部門不同', is: (a, x) => `${a}在${x}工作`, not: (a, x) => `${a}不在${x}工作`, the: (x) => `在${x}工作的人`, ask: (a) => `${a}在哪個部門工作？`, askWho: (x) => `誰在${x}工作？` },
  { items: ['葡語', '英語', '法語', '日語'], intro: '各自主修葡語、英語、法語和日語其中一種語言，每人不同', is: (a, x) => `${a}主修${x}`, not: (a, x) => `${a}不主修${x}`, the: (x) => `主修${x}的人`, ask: (a) => `${a}主修哪種語言？`, askWho: (x) => `誰主修${x}？` },
  { items: ['醫生', '律師', '教師', '工程師'], intro: '的職業分別是醫生、律師、教師和工程師，每人職業不同', is: (a, x) => `${a}是${x}`, not: (a, x) => `${a}不是${x}`, the: (x) => x, ask: (a) => `${a}的職業是甚麼？`, askWho: (x) => `誰是${x}？` },
  { items: ['游泳', '跑步', '網球', '遠足'], intro: '最喜愛的運動分別是游泳、跑步、網球和遠足，每人不同', is: (a, x) => `${a}最喜愛${x}`, not: (a, x) => `${a}最喜愛的不是${x}`, the: (x) => `最喜愛${x}的人`, ask: (a) => `${a}最喜愛哪項運動？`, askWho: (x) => `誰最喜愛${x}？` },
]

function matching(rng, hard, v) {
  const ctx = MATCH_CTX[v % MATCH_CTX.length]
  const n = 4
  const N = NAMES.slice(0, n)
  const X = ctx.items
  const space = perms(n)
  const sol = rng.pick(space)
  // age[i]: larger is older
  const age = [...rng.pick(space)]
  const holder = (s, x) => s.indexOf(x)
  const pool = []
  for (let a = 0; a < n; a++) {
    for (let x = 0; x < n; x++) {
      if (sol[a] === x) continue
      pool.push({ key: `${a}:${x}`, cells: [`${a}:${x}`], single: true, text: ctx.not(N[a], X[x]), test: (s) => s[a] !== x })
      for (let b = 0; hard && b < n; b++) {
        if (b === a || sol[b] === x) continue
        const older = age[holder(sol, x)] > age[b]
        const test = (s) => (older ? age[holder(s, x)] > age[b] : age[holder(s, x)] < age[b])
        // Keep comparisons that leave exactly two candidates.
        if (range(n).filter((i) => (older ? age[i] > age[b] : age[i] < age[b])).length !== 2) continue
        pool.push({ key: `${b}:${x}`, cells: [`${b}:${x}`], aged: true, text: `${ctx.the(X[x])}比${N[b]}${older ? '年長' : '年輕'}`, test })
      }
    }
    const b = (a + rng.int(1, 3)) % n
    const x = rng.pick(range(n).filter((i) => i !== sol[a] && i !== sol[b]))
    const [p, q] = [a, b].sort()
    pool.push({ key: `${p}:${x}`, cells: [`${p}:${x}`, `${q}:${x}`], text: `${ctx.not(N[p], X[x])}，${ctx.not(N[q], X[x])}`, test: (s) => s[p] !== x && s[q] !== x })
    const [h1, h2] = [a, b].sort()
    const held = sol[a]
    pool.push({ key: `h${a}`, cells: [], text: `${ctx.the(X[held])}是${N[h1]}和${N[h2]}其中一人`, test: (s) => s[h1] === held || s[h2] === held })
    const other = rng.pick(range(n).filter((i) => i !== held))
    const [i1, i2] = rng.shuffle([held, other])
    pool.push({ key: `e${a}`, cells: [`${a}:${other}`], text: `${ctx.is(N[a], X[i1])}，或者${ctx.is(N[a], X[i2]).slice(1)}`, test: (s) => s[a] === i1 || s[a] === i2 })
  }
  const chosen = uniqueClues(rng, space, pool, sol, { max: 5, min: hard ? 4 : 3 })
  if (!chosen) return null
  const cells = chosen.flatMap((c) => c.cells)
  if (uniq(cells).length < cells.length) return null
  const singles = chosen.filter((c) => c.single).map((c) => c.key)
  if ([0, 2].some((k) => range(n).some((i) => singles.filter((c) => c[k] === String(i)).length > 2))) return null
  if (hard && chosen.filter((c) => c.aged).length < 2) return null
  const order = rng.shuffle(chosen)
  const byAge = range(n).sort((i, j) => age[j] - age[i]).map((i) => N[i])
  const { text: path } = solveTrace(space, order, (left) => fixedFacts(left, n, (i, x) => ctx.is(N[i], X[x])),
    narrowHint(n, (i, vals) => `${N[i]}只餘下${either(vals.map((x) => X[x]))}這${CN[vals.length]}個可能`))
  const head = `${list(N)}四人${ctx.intro}。${hard ? `四人的年齡由大至小依次為${list(byAge)}。` : ''}已知：\n${clues(order)}\n\n`
  const full = `${path}，唯一符合全部條件的配對是：${range(n, (i) => `${N[i]}—${X[sol[i]]}`).join('，')}。`
  const t = rng.int(0, n - 1)
  if (v % 2) {
    return { question: head + ctx.askWho(X[sol[t]]), answer: N[t], wrong: N.filter((_, i) => i !== t), explanation: full }
  }
  return { question: head + ctx.ask(N[t]), answer: X[sol[t]], wrong: X.filter((_, i) => i !== sol[t]), explanation: full }
}

// ---------------------------------------------------------------- selection

function selection(rng, hard, v) {
  const n = hard ? 7 : 6
  const k = hard ? 4 : 3
  const N = ['甲', '乙', '丙', '丁', '戊', '己', '庚'].slice(0, n)
  const space = range(2 ** n).filter((m) => range(n).filter((i) => m & (1 << i)).length === k)
  const has = (m, i) => Boolean(m & (1 << i))
  const sol = rng.pick(space)
  const pool = []
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
    if (a === b) continue
    const key = `${Math.min(a, b)}-${Math.max(a, b)}`
    const add = (text, test) => { if (test(sol)) pool.push({ key, text, test }) }
    if (has(sol, a) || rng.next() < 0.3) add(`如果選${N[a]}，就必須選${N[b]}`, (m) => !has(m, a) || has(m, b))
    if (hard) add(`只有選${N[b]}，才能選${N[a]}`, (m) => !has(m, a) || has(m, b))
    if (a < b) {
      add(`${N[a]}和${N[b]}不能同時入選`, (m) => !(has(m, a) && has(m, b)))
      add(`${N[a]}和${N[b]}至少有一人入選`, (m) => has(m, a) || has(m, b))
      add(`${N[a]}和${N[b]}恰好有一人入選`, (m) => has(m, a) !== has(m, b))
      if (hard) add(`${N[a]}和${N[b]}要麼都入選，要麼都不入選`, (m) => has(m, a) === has(m, b))
    }
  }
  if (hard) {
    for (let r = 0; r < 6; r++) {
      const [a, b, c] = rng.sample(range(n), 3)
      const test = (m) => !has(m, a) || !(has(m, b) && has(m, c))
      if (has(sol, a) && test(sol)) pool.push({ key: `t${r}`, text: `如果選${N[a]}，那麼${N[b]}和${N[c]}不能同時入選`, test })
    }
  }
  const chosen = uniqueClues(rng, space, pool, sol, { max: hard ? 5 : 4, min: 3 })
  if (!chosen) return null
  const kinds = chosen.map((c) => c.text.replace(/[甲乙丙丁戊己庚]/g, ''))
  if (kinds.some((t) => kinds.filter((u) => u === t).length > 2)) return null
  const order = rng.shuffle(chosen)
  const members = (m) => range(n).filter((i) => has(m, i))
  const show = (m) => list(members(m).map((i) => N[i]))
  const head = `某部門要從${list(N)}${CN[n]}名職員中選出恰好${CN[k]}人組成工作小組，須遵守以下規定：\n${clues(order)}\n\n`
  if (v % 2 === 0) {
    // Distractors each break exactly one rule.
    const breaks = (m) => order.map((c, i) => (c.test(m) ? -1 : i)).filter((i) => i >= 0)
    const near = rng.shuffle(space.filter((m) => breaks(m).length === 1))
    const picked = []
    for (const m of near) if (picked.length < 3 && !picked.some((o) => breaks(o)[0] === breaks(m)[0])) picked.push(m)
    for (const m of near) if (picked.length < 3 && !picked.includes(m)) picked.push(m)
    if (picked.length < 3) return null
    return {
      question: `${head}下列哪一個組合符合全部規定？`,
      answer: show(sol),
      wrong: picked.map(show),
      explanation: `用排除法逐一檢查：「${show(picked[0])}」違反條件（${breaks(picked[0])[0] + 1}），「${show(picked[1])}」違反條件（${breaks(picked[1])[0] + 1}），「${show(picked[2])}」違反條件（${breaks(picked[2])[0] + 1}）。只有「${show(sol)}」符合全部規定。`,
    }
  }
  const out = range(n).filter((i) => !has(sol, i))
  // Case analysis on the person whose wrong branch is refuted by the fewest rules.
  let best = null
  for (const i of range(n)) {
    let left = space.filter((m) => has(m, i) !== has(sol, i))
    const used = []
    while (left.length) {
      const pick = order.map((c, j) => ({ j, next: left.filter(c.test) })).sort((x, y) => x.next.length - y.next.length)[0]
      used.push(pick.j)
      left = pick.next
    }
    if (!best || used.length < best.used.length) best = { i, used }
  }
  const { i, used } = best
  const t = rng.pick(members(sol).filter((j) => j !== i))
  return {
    question: `${head}下列哪一人必定入選？`,
    answer: N[t],
    wrong: out.slice(0, 3).map((j) => N[j]),
    explanation: `用假設法：若${N[i]}${has(sol, i) ? '不入選' : '入選'}，按條件${refs(used)}便湊不出恰好${CN[k]}人的組合，所以${N[i]}必定${has(sol, i) ? '入選' : '不入選'}。在此基礎上，唯一符合全部規定的組合是${show(sol)}，因此${N[t]}必定入選。`,
  }
}

// ---------------------------------------------------------------- hand-written items

const ROMAN = ['I', 'II', 'III', 'IV', 'V']
const ASK = {
  strengthen: '下列哪一項如果為真，最能支持上述論證？',
  weaken: '下列哪一項如果為真，最能削弱上述論證？',
  assumption: '上述論證須以下列哪一項為前提？',
  conclusion: '根據上文，下列哪一項推論最為合理？',
  fallacy: '上述推理最主要的問題是甚麼？',
}

/** Sentences are authored in their correct order; `why` cites them as {1}, {2}… */
function sequenceBank(seed, items) {
  const rng = createRng(seed)
  return items.map(([sentences, why]) => {
    const n = sentences.length
    let label
    do label = rng.shuffle(range(n))
    while (label[0] === 0 || label.filter((l, i) => i > 0 && l === label[i - 1] + 1).length > 1)
    const show = (order) => order.map((i) => ROMAN[label[i]]).join('，')
    const base = range(n)
    const swap = (i, j) => base.map((x) => (x === i ? j : x === j ? i : x))
    const variants = n === 4
      ? [swap(0, 1), swap(1, 2), swap(2, 3), [0, 2, 3, 1], [1, 2, 0, 3], [2, 0, 1, 3]]
      : [swap(1, 2), swap(2, 3), swap(0, 1), swap(3, 4), [0, 2, 3, 1, 4], [1, 0, 3, 2, 4], [0, 3, 1, 2, 4]]
    const lines = range(n, (l) => `${ROMAN[l]}. ${sentences[label.indexOf(l)]}`)
    return [
      `${lines.join('\n')}\n\n以下哪一項把上列句子組合成語意最連貫的段落？`,
      show(base),
      rng.sample(variants, 3).map(show),
      why.replace(/\{(\d)\}/g, (_, d) => `句 ${ROMAN[label[d - 1]]} `).replace(/ (?=[，。、；：）」→])/g, '').replace(/（句 /g, '（'),
    ]
  })
}

const argBank = (kind, items) => items.map(([text, answer, wrong, why, ask]) => [`${text}\n\n${ask || ASK[kind]}`, answer, wrong, why])
const analogyBank = (items) => items.map(([pair, answer, wrong, why]) => [`「${pair}」\n\n下列哪一組詞語之間的關係，與上述一組最為相似？`, answer, wrong, why])

const FIXED_430 = {
  sequence: sequenceBank('430-seq', [
    [['某市公共圖書館近年發現，紙本書的借閱量持續下跌。', '館方起初以為市民不再閱讀，於是委託大學進行調查。', '調查結果卻顯示，市民每天的閱讀時間不減反增，只是大多轉到電子屏幕上。', '根據這項發現，館方大幅擴充電子書館藏，並推出手機借閱服務。', '服務推出一年後，該館的總借閱量升至歷來最高水平。'],
      '先交代借閱量下跌（{1}），再寫館方委託調查（{2}）；{3}以「調查結果卻顯示」承接，{4}的「這項發現」指回調查結果，最後{5}交代服務推出後的成效。'],
    [['暴雨期間，沿河城市的低窪地區往往嚴重水浸。', '為解決這個問題，過去主要依靠不斷加高堤壩。', '然而，堤壩愈建愈高，一旦潰決，造成的損失也愈大。', '有見及此，不少城市改用疏導的辦法，例如興建地下蓄洪池和可暫時淹沒的河畔公園。', '這種與水共存的思路，正逐漸取代單純築牆擋水的傳統做法。'],
      '{1}提出水浸問題，{2}以「為解決這個問題」引出舊做法，{3}用「然而」指出其風險，{4}以「有見及此」帶出新辦法，{5}的「這種與水共存的思路」總結全文。'],
    [['許多人以為，只要把決策交給電腦演算法，就能排除人為偏見。', '事實上，演算法是從過往的數據中學習規律的。', '如果這些數據本身帶有偏見，演算法便會把偏見一併學去。', '更麻煩的是，被學去的偏見披上了客觀的外衣，比人為偏見更難察覺。', '所以，引入演算法之後，仍須定期審查其結果是否公平。'],
      '{1}提出常見看法，{2}以「事實上」轉折，{3}的「這些數據」承接上句，{4}以「更麻煩的是」遞進，{5}用「所以」作結。'],
    [['十九世紀中葉，倫敦爆發霍亂，當時普遍認為疾病由污濁的空氣傳播。', '醫生斯諾對此存疑，便把患者的住處逐一標在地圖上。', '他從地圖上發現，病例大多集中在某一口公共水井周圍。', '於是他說服當局拆除那口水井的水泵手柄，疫情隨之緩和。', '這次調查後來被視為流行病學的經典範例。'],
      '{1}交代背景，{2}的「對此存疑」指當時的看法，{3}承接「地圖」，{4}寫據此採取的行動，{5}以「這次調查後來……」作結。'],
    [['一份好的建議書，開首就應清楚說明要解決的問題。', '問題界定清楚後，接着要列出幾個可行的方案。', '對於每個方案，都應分析其成本、效益和風險。', '在比較各方案的利弊之後，作者才提出自己的建議。', '最後，還要交代落實該建議的時間表和負責單位。'],
      '按撰寫建議書的步驟排列：界定問題（{1}）→列出方案（{2}）→分析每個方案（{3}）→比較後提出建議（{4}）→交代落實安排（{5}）。'],
    [['城市的氣溫通常比周邊郊區高，這種現象稱為「熱島效應」。', '造成這種效應的主因之一，是混凝土和瀝青在日間吸收大量熱能。', '這些熱能在入夜後慢慢釋放，令市區難以降溫。', '為紓緩問題，有城市在天台種植植物，並改用淺色的反光建材。', '研究顯示，採取這些措施的街區，夏季夜間氣溫明顯較低。'],
      '{1}先定義熱島效應，{2}解釋成因，{3}的「這些熱能」緊接上句，{4}提出措施，{5}的「這些措施」指回{4}。'],
    [['檔案室搬遷前，工作人員先為全部文件編製清單。', '清單完成後，他們按保存期限把文件分為永久保存和定期銷毀兩類。', '須永久保存的文件隨即被逐頁掃描，轉成電子檔。', '掃描完成的原件則裝入防潮箱，運往新址。', '整個搬遷歷時三個月，期間沒有遺失任何一份文件。'],
      '按工序先後排列：編製清單（{1}）→分類（{2}）→掃描（{3}）→裝箱運送（{4}），最後以{5}總結整個搬遷。'],
    [['經濟學上有所謂「沉沒成本」，指已經付出而無法收回的支出。', '理性的決策本應只考慮未來的成本和收益，不理會這類支出。', '可是在現實中，人們常常因為不甘心先前的投入白費而繼續追加資源。', '例如，某工程明明已證實效益遠低於預期，負責人仍以「已花了這麼多錢」為由堅持完工。', '要避免這種錯誤，就應定期假設項目從零開始，重新評估是否值得做下去。'],
      '{1}定義概念，{2}講理性上應有的做法，{3}以「可是」轉入現實，{4}舉例說明，{5}提出避免「這種錯誤」的方法。'],
    [['珊瑚礁雖然只佔海床很小的面積，卻養育了約四分之一的海洋物種。', '這片豐饒的生態，全賴珊瑚與其體內共生藻類的合作。', '藻類透過光合作用製造養分供給珊瑚，珊瑚則為藻類提供棲身之所。', '一旦海水溫度過高，這種合作關係便會破裂，珊瑚會把藻類排出體外而變白。', '白化若持續太久，珊瑚就會因缺乏養分而死亡。'],
      '{1}引出珊瑚礁，{2}以「這片豐饒的生態」承接並提出共生，{3}具體說明合作方式，{4}講合作破裂導致白化，{5}講白化的後果。'],
  ]),

  strengthen: argBank('strengthen', [
    ['某區在主要路口加裝衝紅燈攝影機後一年，區內交通意外宗數下降了兩成。當局認為，攝影機有效減少了交通意外。',
      '同期未裝攝影機而交通狀況相若的鄰區，意外宗數沒有變化',
      ['部分駕駛者認為攝影機拍下的照片有時不夠清晰，難以辨認車牌', '安裝和保養衝紅燈攝影機的費用由交通部門的年度預算支付', '該區大部分受訪居民都贊成在更多主要路口加裝衝紅燈攝影機'],
      '條件相若但沒有安裝攝影機的地區意外宗數不變，構成對照組，有助排除天氣、法規等其他共同因素的影響，支持意外減少是攝影機所致。'],
    ['研究發現，每天步行上班的員工，請病假的日數比乘車上班的員工少。研究人員據此認為，步行上班能改善健康。',
      '一批員工由乘車改為步行上班一年後，病假明顯減少',
      ['步行上班的員工普遍住得較接近公司，通勤路程較短', '乘車上班的員工之中，也有不少人習慣在週末做運動', '該研究訪問的員工來自金融、教育和零售等多個行業'],
      '同一批人改變通勤方式後病假減少，可削弱「本來較健康的人才選擇步行」這一替代解釋，從而支持因果結論。'],
    ['某部門把櫃枱服務延長至晚上八時，半年來晚間時段的使用人次偏低。有意見認為，原因是大部分市民根本不知道有這項服務。',
      '調查指八成受訪市民以為該部門櫃枱六時便關閉',
      ['晚間時段當值的職員需要領取額外津貼，增加了部門開支', '延長服務後，日間時段的平均輪候時間沒有明顯縮短', '其他部門過去也曾試行延長服務時間，其後陸續取消'],
      '大多數市民誤以為櫃枱六時關閉，直接證明市民不知道有晚間服務，支持了這個解釋。'],
    ['考古學家在一個內陸遺址發現大量海貝殼，推斷當地古代居民曾與沿海部族進行貿易。',
      '同一時期的沿海遺址出土了只產於該內陸地區的石器',
      ['該內陸遺址的海貝殼有不少已經破碎，難以辨認品種', '現代沿海居民仍保留以貝殼製作飾物的傳統', '該內陸遺址距離今天的海岸線超過三百公里'],
      '沿海遺址出現內陸特產，說明兩地之間有雙向的物品流動，支持存在貿易往來的推斷。'],
    ['某公司推行每週四天工作制後，員工的人均產出不跌反升。管理層認為，較長的休息令員工工作時更專注。',
      '推行新制度後，員工上班時處理私事的時間大減',
      ['推行新制度的消息公布後，應徵該公司職位的人數倍增', '同業中有公司擔心四天工作制會影響客戶服務', '該公司大部分員工從事以個人獨立作業為主的設計工作'],
      '工作時間內處理私事減少，是專注度提高的具體表現，支持「更專注」這個機制。其餘各項都與員工是否更專注無關。'],
    ['有學者指出，城市樹木減少是近年夏季市區用電量上升的重要原因，因為缺少樹蔭令建築物更依賴空調。',
      '同期樹木未減少的街區，夏季用電升幅遠低於樹木減少的街區',
      ['夏季是全年用電量最高的季節，空調佔了其中很大的比重', '種植和護理路旁樹木需要長期開支，並非所有街區都能負擔得起', '部分商戶認為路旁樹木過於茂密，會遮擋商店的招牌和櫥窗'],
      '比較樹木增減不同的街區，顯示樹木減少與用電升幅相關，直接支持論點。「空調佔夏季用電很大比重」沒有涉及樹木。'],
    ['某博物館把門票由收費改為免費，入場人次隨即大增。館長認為，新增的參觀者主要是過去因票價卻步的低收入家庭。',
      '免費入場後，來自低收入家庭的參觀者所佔比例顯著上升',
      ['免費入場實施後，博物館紀念品店的營業額也隨之有所增加', '該博物館過去收取的票價與區內其他博物館大致相若', '該博物館同期更新了入口大堂的指示牌和休息座椅'],
      '低收入家庭參觀者的比例上升，表示新增人次較多來自這個群體，直接支持館長的判斷。'],
    ['研究人員發現，飼養在嘈雜環境中的鳥，鳴聲比安靜環境中的同類高亢。他們推測，雀鳥會主動提高音調，以免鳴聲被低頻噪音掩蓋。',
      '同一批鳥被移到播放低頻噪音的環境後，鳴聲隨即變得高亢',
      ['研究人員在記錄鳥鳴時使用了靈敏度很高的錄音器材', '不同品種的雀鳥，鳴聲的音調、長短和節奏都各有差異', '長期暴露於交通噪音環境中的雀鳥，繁殖成功率往往比較低'],
      '對同一批鳥施加低頻噪音後鳴聲即時變高，證明是個體主動調整，而非兩個種群原有的差異。'],
    ['某部門引入電子審批系統後，申請的平均處理時間由十天縮短至六天。部門主管認為這是系統帶來的成效。',
      '系統啟用前後，申請數量、人手編制和審批標準都沒有改變',
      ['大部分職員表示電子審批系統的介面清晰，操作簡單易用', '申請人現在可以隨時在網上查閱自己所提交個案的最新處理進度', '開發這套電子審批系統的實際費用比原來的預算還要低'],
      '排除了申請量、人手和標準等其他可能縮短處理時間的因素，令「成效來自系統」的結論更可信。'],
  ]),

  weaken: argBank('weaken', [
    ['過去五年，某市錄得的入屋盜竊案減少了一半。警方據此宣布，該市的入屋盜竊情況已大為改善。',
      '五年前起多類入屋盜竊被改列入其他統計類別',
      ['該市同期的商業罪案和網上騙案數目有所上升', '不少區內居民表示仍然習慣在晚上鎖好門窗才睡覺', '鄰近城市過去五年的入屋盜竊案數目大致持平'],
      '統計口徑改變，錄得數字下降便不代表實際案件減少，直接動搖論據。其他罪案上升與入屋盜竊是否改善無關。'],
    ['調查顯示，經常吃早餐的學生平均成績較好。因此有人主張，只要讓學生養成吃早餐的習慣，成績就會提高。',
      '常吃早餐的學生多來自作息規律、重視教育的家庭',
      ['早餐的營養有助學生在上午的課堂上保持專注', '不少學校近年都在小賣部增設了熱早餐供應', '部分成績優異的受訪學生表示自己每天都會吃早餐'],
      '家庭環境可能同時導致吃早餐和好成績，兩者的相關未必是因果關係，因此單靠改變早餐習慣未必有效。'],
    ['某藥廠聲稱其新藥療效顯著：在試用新藥的一百名感冒患者中，九成人在一星期內康復。',
      '感冒患者即使不服藥，九成也會在一星期內自行康復',
      ['參加試用的一百名患者包括不同年齡和性別的成年人', '這種新藥的售價比市面上同類感冒藥高出約三成', '少數試用者服藥後出現輕微口乾，停藥後便消失'],
      '若不服藥也有同樣的康復比例，九成康復率就不能證明藥效。輕微副作用和售價都不涉及療效。'],
    ['某報章在其網站進行民意調查，八成回應者反對削減長者車資優惠。該報因此斷定全城大多數市民都反對這項建議。',
      '參與該網站調查的人大多是正在享用優惠的長者',
      ['這次網上調查在短短三日內收到超過一萬份回應', '政府提出削減車資優惠是為了減輕公共財政負擔', '有議員公開表示支持保留現行的長者車資優惠'],
      '樣本偏向受惠群體，不能代表全城市民；即使回應數目很多，也無法彌補抽樣偏差。'],
    ['為減少交通擠塞，某市計劃擴闊一條主要幹道。規劃部門相信，行車線增加後，該幹道的車速將會提高。',
      '道路擴闊會吸引更多人開車，新增車流很快便會填滿路面',
      ['擴闊工程需時約兩年，施工期間該幹道須分階段封閉部分行車線', '該幹道目前在繁忙時間的平均車速比十年前下降了四分之一', '擴闊幹道的工程費用將由政府的基礎建設專項撥款支付'],
      '誘發的新增車流會抵銷擴闊帶來的容量，直接質疑通車後車速能否提高。施工期間的擠塞只是暫時現象。'],
    ['某連鎖書店發現，週末營業額佔全週的六成，於是決定平日縮短營業時間，認為這樣對總營業額影響不大。',
      '許多顧客平日先到店內選書，留待週末才回來付款購買',
      ['週末到書店的顧客平均逗留時間比平日的顧客長', '縮短平日營業時間可節省電費和兼職員工的薪酬', '該書店平日早上的顧客以區內退休人士和自由工作者為主'],
      '若週末的銷售依賴平日的瀏覽，縮短平日營業時間也會拖累週末營業額，削弱「影響不大」的結論。'],
    ['統計顯示，消防車出動數目愈多的火災，造成的損失愈大。有評論員據此認為，出動太多消防車反而令損失增加。',
      '火勢愈大，出動的消防車愈多，造成的損失也愈大',
      ['消防車的購置和維修費用近年持續上升，加重財政壓力', '部分火災發生在舊城區，狹窄的街道令消防車難以進入', '消防部門每年都會定期舉行大型演習，提升滅火效率'],
      '火勢大小是共同原因，同時決定消防車數目和損失程度。評論員把相關誤當成因果。'],
    ['某工廠把生產線自動化後，前線工人數目減少三成。有分析指，自動化將令該區整體就業人數下降。',
      '該廠增產後帶動區內配套行業，新增職位多於被裁職位',
      ['被裁減的前線工人當中，有些人已在該廠工作超過十年', '自動化設備需要由外地的供應商負責安裝和初期調試', '該廠管理層表示，自動化令產品的次品率明顯下降'],
      '其他行業新增的職位可能抵銷甚至超過工廠減少的職位，削弱整體就業下降的推斷。'],
    ['一項追蹤研究發現，六十歲以上仍在工作的人，認知能力平均比已退休的同齡人好。研究者認為，延遲退休有助保持認知能力。',
      '認知能力開始衰退的長者，往往會因此提早退休',
      ['部分長者退休後積極參與義工服務和進修課程', '不同國家和地區對法定退休年齡的規定各有不同', '繼續工作的長者當中，從事文職和體力勞動的都有'],
      '這指出因果可能倒置：是認知能力較好的人才能繼續工作，而非工作保持了認知能力。'],
  ]),

  assumption: argBank('assumption', [
    ['某部門計劃把所有申請表格改為只接受網上遞交，並預期此舉可縮短市民輪候審批的時間。',
      '處理網上申請比處理紙本申請需時更短',
      ['每一位市民都擁有電腦並且懂得上網', '紙本表格的印刷成本近年不斷上升', '其他部門暫時未有取消紙本申請的計劃'],
      '若網上申請的處理時間不比紙本短，就無法預期輪候時間縮短。「每一位市民都懂上網」過於絕對，並非必要前提。'],
    ['由於今年報考人數比去年增加兩成，考試中心決定增聘監考員。',
      '現有監考員不足以應付增加後的考生人數',
      ['明年的報考人數將會按同樣幅度繼續上升', '新聘請的監考員全部具備多年監考經驗', '報考人數增加主要是因為考試費用下調'],
      '只有在現有人手不足的前提下，考生增加才構成增聘監考員的理由。'],
    ['甲公司上季的客戶投訴數目是乙公司的兩倍，所以甲公司的服務質素比乙公司差。',
      '兩家公司的客戶數目和業務性質大致相若',
      ['甲公司上季錄得的盈利明顯比乙公司低', '所有不滿的客戶都一定會提出投訴', '乙公司處理每宗客戶投訴的速度比甲公司快'],
      '以投訴總數比較服務質素，必須假設兩家公司的規模和業務可比，否則投訴多可能只因客戶多。'],
    ['為鼓勵市民使用公共單車，市政府決定首半小時免費。官員預期市中心的私家車流量會因此下降。',
      '至少部分私家車使用者會改用公共單車代步',
      ['公共單車最終將完全取代市中心的巴士服務', '免費半小時過後的收費仍然比乘的士便宜', '市中心現時的單車徑網絡已經十分完善'],
      '私家車流量要下降，必須有駕駛私家車的人轉用單車；若使用者全是原本步行或乘巴士的人，預期便落空。'],
    ['這種清潔劑在實驗室測試中能去除九成九的油污，因此在一般家居廚房使用也能同樣有效地去除油污。',
      '家居廚房的條件不會明顯削弱其去污效果',
      ['這種清潔劑是市面上同類產品中最有效的', '家居廚房的油污比實驗室所用的更容易去除', '大部分家庭每天都會使用這種清潔劑'],
      '由實驗室結果推論到家居效果，必須假設兩者的條件和效果相近。'],
    ['陳經理說：「我們的問卷回收率只有一成，所以應該向填妥問卷的人贈送禮品，以提高回收率。」',
      '贈送禮品能增加受訪者填妥問卷的意欲',
      ['回收率達到五成的調查結果才算可靠', '購買禮品是提高問卷回收率的唯一方法', '以往沒有回應的人全都是因為工作太忙'],
      '建議要成立，前提是禮品確實能提高填答意欲。但不必假設這是唯一的方法。'],
    ['水塘目前的存水量只夠全市使用四十天，而未來一個月預料無雨，所以當局認為必須立即在全市實施限水。',
      '該市短期內沒有其他充足水源可補足供應',
      ['限水措施難免會對市內飲食業造成影響', '過去二十年間該市從未試過連續一個月無雨', '市內大部分居民都會支持實施限水措施'],
      '若有其他充足水源，即使無雨也不必立即限水，所以這是結論成立的必要前提。'],
    ['出版社把小說改編成有聲書出售。編輯相信，這能吸引一批原本不會接觸這部小說的新讀者。',
      '有些不讀紙本小說的人願意收聽有聲書',
      ['製作有聲書的成本可以在一年之內收回', '大部分紙本書讀者也會再買有聲書版本', '負責朗讀的人必須是知名的配音員'],
      '要吸引「新」讀者，前提是存在不看紙本書卻願意聽有聲書的人。原有讀者再購買並不構成新讀者。'],
    ['環保團體建議向膠袋徵費，理由是去年鄰市實施同類收費後，膠袋用量減少了四成。',
      '本市的相關情況與鄰市相近，做法可以借鏡',
      ['即棄膠袋是本市固體廢物的最主要來源', '鄰市把所收的膠袋費用全部用於環保工作', '實施徵費後本市的膠袋用量必定減少超過四成'],
      '借用鄰市經驗推論本市成效，須假設兩地的相關條件相似；但不需要假設減幅一定更大。'],
  ]),

  conclusion: argBank('conclusion', [
    ['某機構去年男性員工的平均薪酬高於女性。但按職級逐一比較，每個職級內男女的平均薪酬都相同，而高級職位中男性所佔比例明顯較高。',
      '整體差距與男女在各職級的分佈不同有關',
      ['該機構在同一職級內給予男性較高的薪酬', '該機構女性員工的總人數少於男性員工', '該機構晉升時偏重年資而不考慮工作表現'],
      '同一職級內薪酬相同，而男性較多集中在高級職位，可見整體差距來自職級分佈。文中沒有提及員工人數和晉升準則。'],
    ['研究人員把二百名失眠患者隨機分成兩組，一組服用某種補充劑，另一組服用外觀相同的安慰劑。四星期後，兩組表示睡眠有改善的比例都約為四成。',
      '研究結果未顯示該補充劑的效果勝過安慰劑',
      ['該補充劑對任何失眠患者都絕對不會產生作用', '服用安慰劑的一組患者其實並沒有真正失眠', '只要延長服用時間，該補充劑的效果便會顯現'],
      '兩組改善比例相同，只能說研究沒有顯示補充劑優於安慰劑；斷言「絕對無效」或「延長便見效」都超出研究結果。'],
    ['某市今年的巴士總載客量比去年上升百分之五，同期巴士路線的總行車里數上升了百分之十。',
      '今年平均每公里行車里數的載客量低於去年',
      ['今年每條巴士路線的載客量都比去年上升', '今年巴士公司的經營利潤比去年有所下降', '新增的行車里數主要集中在非繁忙時段'],
      '載客量升幅小於行車里數升幅，所以每公里載客量下降。總量上升不代表每條路線都上升，文中也沒有利潤和時段的資料。'],
    ['在一項實驗中，獲告知「這種酒很昂貴」的參加者，對酒的評分高於獲告知「這種酒很便宜」的參加者，儘管兩組喝的是同一瓶酒。',
      '獲告知的價格會影響參加者的評分',
      ['市面上價錢愈貴的酒實際品質愈好', '所有參加者都缺乏分辨酒質好壞的專業能力', '只憑價格來評酒的人日後都不會再買酒'],
      '兩組唯一的差別是獲告知的價格，可見價格訊息影響評分。其餘選項都作了過度推論。'],
    ['某國的人均壽命在過去三十年間由七十歲升至七十八歲。同一時期，該國每千人擁有的病床數目持續下降。',
      '病床數目的密度下降期間，人均壽命仍可上升',
      ['削減醫院病床是人均壽命得以延長的主要原因', '該國醫療服務的質素在三十年間不斷下降', '若再增加病床，該國人均壽命將會隨之下降'],
      '文中只顯示兩個趨勢同時出現，不能推出因果關係，也不能據此判斷醫療質素。'],
    ['甲、乙兩所學校今年的會考合格率都是八成。甲校考生有五百人，乙校考生只有五十人；去年甲校合格率為七成半，乙校為九成。',
      '今年甲校的合格人數多於乙校考生總數',
      ['甲校今年的教學質素明顯比去年有所進步', '乙校明年的合格率將會回升至九成左右', '今年甲校最優秀考生的成績高於乙校考生'],
      '甲校合格人數為 500 × 80% = 400，遠多於乙校全部 50 名考生。合格率變化不一定源於教學質素，也無法預測明年。'],
    ['科學家觀察到，某種候鳥每年春天抵達繁殖地的日期，在過去四十年間平均提早了十天；同期當地春季平均氣溫上升了攝氏一點五度。',
      '這種候鳥提早抵達與春季升溫同期出現',
      ['氣溫每上升一度，所有候鳥都會提早約七天抵達', '氣溫上升是令這種候鳥提早抵達的唯一原因', '四十年後這種候鳥將不再需要在冬天遷徙'],
      '資料只容許作出兩者同期出現的描述。推算固定比例、斷定唯一原因和預測未來都缺乏根據。'],
    ['某部門規定，申請資助者須提交過去三年的財務報表。新成立不足三年的機構因此無法提出申請，儘管資助計劃的宗旨是扶助初創企業。',
      '這項申請要求與資助計劃的宗旨存在矛盾',
      ['該部門有意藉此規定把資助留給大型企業', '成立超過三年的機構都必定能獲得資助', '取消財務報表要求後初創企業便會大增'],
      '扶助初創的計劃卻把新成立機構排除在外，可見要求與宗旨不一致。文中沒有說明部門的動機，符合申請資格也不等於獲批。'],
    ['一項涵蓋多個屋苑的調查發現，住戶參與回收的比例與管理處發出的宣傳單張數目沒有明顯關係；但凡是在每層樓都設置回收箱的屋苑，參與比例都較高。',
      '設施便利程度與住戶參與回收可能有關',
      ['任何形式的環保宣傳對住戶的回收行為都毫無作用', '只要設置回收箱，所有住戶都會參與廢物回收', '沒有在每層設置回收箱的屋苑都不重視環境保護'],
      '每層設回收箱的屋苑參與比例較高，可合理推斷設施便利程度與參與回收可能有關。其餘選項把有限的觀察誇大為絕對結論。'],
  ]),

  fallacy: argBank('fallacy', [
    ['「李議員建議增加公共醫療撥款。不過，他年輕時曾經考試作弊，所以他的建議不值一顧。」',
      '以攻擊提出者的人格來否定其主張',
      ['把先後發生的兩件事當成因果關係', '只挑選對自己有利的數據支持結論', '把對方的主張歪曲誇大後再加反駁'],
      '這是人身攻擊：李議員過往的操守與增加醫療撥款的建議本身是否合理無關。'],
    ['「要麼全面禁止私家車進入市中心，要麼任由交通繼續癱瘓下去。我們不能任由交通癱瘓，所以必須全面禁止私家車。」',
      '把多種可能的做法簡化成只有兩個選擇',
      ['用結論本身作為證明結論成立的理由', '借用權威人士的名氣代替實質的論據', '從個別的事例草率地推論到所有的情況'],
      '這是假兩難：改善公交、限制泊車、收取擠塞費等都是可能的做法，論者卻假裝只有兩個選項。'],
    ['甲：「我認為應該適度規管網上平台收集個人資料。」乙：「甲想全面封殺互聯網，令社會倒退回沒有網絡的年代，這是荒謬的。」',
      '歪曲對方的原意，再攻擊歪曲後的版本',
      ['以眾人的看法作為判斷是非對錯的標準', '在論證過程中悄悄改變關鍵詞語的含義', '因為找不到反證，便認定主張必然成立'],
      '這是稻草人謬誤：甲只主張適度規管資料收集，乙卻把它說成全面封殺互聯網來反駁。', '乙的回應最主要的問題是甚麼？'],
    ['「自從新任館長上任後，博物館的參觀人數就逐月上升，可見他的管理才能出眾。」',
      '僅憑事情先後發生便斷定存在因果關係',
      ['以訴諸聽眾的憐憫或恐懼來爭取支持', '把整體具有的特性套用到每個部分上', '用尚未證實的假設兜圈子證明同一個結論'],
      '上任在前、人數上升在後，不等於前者導致後者，可能另有原因，例如同期舉辦了大型展覽。這是以先後定因果。'],
    ['「這本書的內容絕對可信，因為作者從不說假話；而我知道作者從不說假話，正是因為這本書裏是這樣寫的。」',
      '論據的可信性反過來依賴結論本身',
      ['以個別人士的經歷否定普遍的統計', '把相關關係誤認為直接的因果關係', '利用對方處境值得同情來迴避問題'],
      '這是循環論證：用作者誠實證明書可信，又用書的內容證明作者誠實，實際上沒有提供獨立證據。'],
    ['「至今沒有人能證明這座古廟沒有鬧鬼，所以古廟鬧鬼是真的。」',
      '把缺乏反面證據當作主張成立的證據',
      ['把兩個表面相似的事物作不當的類比', '以傳統由來已久證明某種做法正確', '預設一連串必然發生的災難性後果'],
      '這是訴諸無知：無法證明某事為假，並不能證明它為真，舉證責任在提出主張的一方。'],
    ['「如果今天容許員工每週在家工作一天，明天他們就會要求兩天、三天，最後再沒有人回辦公室，整個部門必定倒閉。」',
      '在缺乏理據下假定一連串後果必然接連發生',
      ['把只適用於整體的描述直接套用於個別成員', '以提出主張者的身份地位取代實質論證', '在同一論證中賦予同一個詞語兩種意思'],
      '這是滑坡謬誤：論者斷言一小步必會引向極端結局，卻沒有證明每個環節都會發生。'],
    ['「這支球隊的每名球員都是頂級好手，所以這支球隊必定是頂級強隊。」',
      '把各個部分的特質直接推及由它們組成的整體',
      ['把整體才具有的特質直接套用在每個成員身上', '只根據少數成功的例子就作出普遍性的結論', '以大多數人都認同為理由來證成某個主張'],
      '這是合成謬誤：球隊的表現還取決於合作和戰術，個別球員出色不保證整體出色。方向相反的是分割謬誤。'],
    ['「自然界中強者生存、弱者淘汰是自然規律，所以社會削減對弱勢社群的援助也是合理的。」',
      '由事物「實際如此」直接推出「應該如此」',
      ['以尚未發生的事情去解釋已經發生的事情', '把統計上的平均數誤當成每個個體的數值', '先承認對方的論點，其後又作出相反的陳述'],
      '這是由實然推出應然：某現象在自然界存在，本身不足以證明人類社會應該照此行事，當中欠缺價值判斷的前提。'],
  ]),

  analogy: analogyBank([
    ['校樣：校對', '帳目：審計', ['合約：律師', '預算：赤字', '檔案：櫃子'],
      '校樣是校對工作所檢查的對象，帳目是審計工作所檢查的對象，兩者都是「對象與針對它的核查工作」。'],
    ['症狀：疾病', '腳印：行蹤', ['藥物：藥房', '醫生：病人', '鞋子：皮革'],
      '症狀是推知疾病的外在跡象，腳印是推知行蹤的外在痕跡，兩者都是「跡象與其所揭示之事」。'],
    ['堤壩：防洪', '疫苗：防疫', ['河流：橋樑', '醫生：醫院', '洪水：災民'],
      '堤壩的功能是防洪，疫苗的功能是防疫，都是「設施或物品與其防護用途」。'],
    ['節約：浪費', '謙遜：傲慢', ['勤奮：努力', '勇敢：無畏', '誠實：信用'],
      '節約與浪費是反義詞，謙遜與傲慢也是反義詞；其餘各組意思相近或相關。'],
    ['量度：比較：取捨', '診斷：處方：治療', ['閱讀：書本：知識', '教師：學生：課室', '鋼琴：樂譜：音符'],
      '三個詞都是依次進行的步驟：先量度、再比較、後取捨；先診斷、再處方、後治療。'],
    ['亡羊補牢：補救', '未雨綢繆：預防', ['守株待兔：勤奮', '胸有成竹：慌張', '一曝十寒：恆心'],
      '後一詞概括成語的核心含義：亡羊補牢指事後補救，未雨綢繆指事先預防。其餘各組所配的詞與成語含義相反。'],
    ['超速：罰款', '違約：賠償', ['合約：條款', '律師：委託', '交通：擠塞'],
      '超速招致罰款，違約招致賠償，都是「違規行為與須承擔的後果」。'],
    ['章節：全書', '車卡：列車', ['司機：巴士', '封面：封底', '車輪：輪胎'],
      '章節是組成全書的其中一個單元，車卡是組成列車的其中一個單元，屬部分與整體的關係。'],
    ['翻譯：語言隔閡', '貸款：資金短缺', ['儲蓄：銀行利息', '演講：台下聽眾', '考試：合格成績'],
      '翻譯用來解決語言隔閡，貸款用來解決資金短缺，都是「手段與所要解決的困難」。'],
  ]),
}

const FIXED_260 = {
  sequence: sequenceBank('260-seq', [
    [['陳小姐早上回到辦公室，發現電腦無法啟動。', '她立即致電技術支援部求助。', '技術員接到求助後，不到十分鐘便到場檢查。', '經檢查，原來只是電源插頭鬆脫了。'],
      '事情依時序發展：發現故障（{1}）→致電求助（{2}）→技術員接報到場（{3}）→查明原因（{4}）。'],
    [['申請人須先在網上填妥報名表。', '表格送出後，系統會以電郵發出確認編號。', '申請人憑該編號登入系統，選擇面試時段。', '選定時段後，便不能再自行更改。'],
      '按程序先後：填表（{1}）→獲發確認編號（{2}）→憑編號選時段（{3}）→選定後不得更改（{4}）。'],
    [['昨晚氣象部門發出暴雨警告。', '受暴雨影響，今天多條巴士路線需要改道。', '不少乘客未有留意改道消息，仍在原有車站等候。', '結果，這些乘客上班都遲到了。'],
      '{1}交代警告，{2}講暴雨導致改道，{3}講乘客不知改道，{4}以「結果」交代後果。'],
    [['很多人有在睡前看手機的習慣。', '然而，屏幕發出的光線會抑制令人產生睡意的激素。', '睡意減少，入睡所需的時間自然延長。', '因此，醫生建議睡前一小時停止使用手機。'],
      '{1}提出現象，{2}以「然而」指出害處，{3}承接「睡意」講後果，{4}以「因此」提出建議。'],
    [['本部門將於下月搬遷至新辦公大樓。', '搬遷期間，所有櫃枱服務暫停三天。', '在這三天內，市民可改用網上系統遞交申請。', '不便上網的市民，則可在服務恢復後親臨新址辦理。'],
      '{1}宣佈搬遷，{2}說明暫停服務，{3}的「這三天」承接上句，{4}以「則」補充另一類市民的安排。'],
    [['從前，這條村子的居民要走兩小時山路才能到達市集。', '後來政府撥款修建了一條貫通全村的道路。', '道路通車後，往返市集只需二十分鐘車程。', '村民於是把握時機，把自家種的蔬果運到市集出售。'],
      '以「從前」「後來」「通車後」「於是」標示先後：{1}→{2}→{3}→{4}。'],
    [['會議記錄應在會後盡快整理。', '這是因為時間隔得愈久，與會者對討論內容的記憶就愈模糊。', '記憶一旦模糊，記錄中的錯漏便難以更正。', '帶有錯漏的記錄若被存檔，日後更可能引起爭拗。'],
      '{1}提出主張，{2}以「這是因為」解釋理由，{3}承接「模糊」，{4}再承接「錯漏」推進一層。'],
    [['熱浪來襲時，人體主要靠排汗散熱。', '大量排汗會令身體失去水分和鹽分。', '這些流失若得不到及時補充，人便容易中暑。', '所以在酷熱天氣下工作，應適時喝水並到陰涼處休息。'],
      '由排汗（{1}）到流失水分（{2}），{3}的「這些流失」承接上句，{4}以「所以」提出預防方法。'],
    [['小林第一天上班，心裏十分緊張。', '幸好上司主動帶他認識各部門的同事。', '同事們都很熱心，午膳時還邀他一起吃飯。', '一天下來，他原本的緊張已一掃而空。'],
      '{1}寫緊張，{2}以「幸好」轉折並引出同事，{3}寫同事的友善，{4}寫緊張消除，首尾呼應。'],
  ]),

  strengthen: argBank('strengthen', [
    ['自從街市增設無障礙通道後，使用輪椅的顧客明顯增加。管理員認為是通道帶來了這些顧客。',
      '輪椅使用者多表示以前因入口梯級而卻步',
      ['興建這條無障礙通道共用了約三個月時間', '街市內大部分攤檔在清晨六時便開始營業', '管理員計劃明年為街市更換新的照明系統'],
      '輪椅使用者親述以往受梯級阻礙，說明通道正好消除了障礙，支持管理員的看法。'],
    ['王先生認為，樓下食肆的油煙是他家中出現異味的原因。',
      '食肆休息的日子，王先生家中便沒有異味',
      ['王先生已經在這幢大廈居住了十多年', '樓下食肆以售賣小菜為主，晚上十時關門', '大廈管理處最近更換了升降機的按鈕'],
      '食肆休息時異味隨之消失，顯示異味與食肆營業同步，支持王先生的判斷。'],
    ['學校在小息時播放輕音樂，主任相信這有助學生在下一節課集中精神。',
      '播放音樂後，老師指學生上課較少分心',
      ['部分學生希望小息時間可以延長十分鐘', '學校的廣播系統是去年暑假才安裝的新設備', '播放的樂曲由音樂科老師每個月挑選一次'],
      '老師觀察到學生上課較少分心，直接支持播放輕音樂有助集中精神。'],
    ['環保人員相信，河中魚類大量死亡與上游工廠排放污水有關。',
      '死魚只出現在工廠排放口的下游，上游沒有發現',
      ['這條河流全長約三十公里，沿途流經多個村落和市鎮', '上游工廠主要生產紙品，聘用了數百名工人', '過去也曾有附近居民投訴河岸的垃圾無人清理'],
      '死魚的分佈以排放口為界，把問題指向工廠排放，支持這項推測。'],
    ['公司規定員工必須使用雙重認證登入系統。電腦部主管相信此舉能減少帳戶被盜用。',
      '採用同樣措施的其他公司，帳戶被盜個案大減',
      ['有員工抱怨每次登入都要多花半分鐘時間', '公司的電腦系統由一支五人技術團隊負責維護', '新規定在全體員工大會上由總經理親自宣佈'],
      '其他公司採用同一措施後盜用個案大減，為措施有效提供了證據。'],
    ['咖啡店推出會員儲分計劃後，熟客回頭的次數增加。店主認為是儲分計劃吸引熟客多來光顧。',
      '多數熟客表示，為了換領獎品而更常到店消費',
      ['這家咖啡店的裝修以木色為主，氣氛寧靜舒適', '會員卡上印有咖啡店的標誌和營業時間', '店主每天清晨都會親自到市場選購鮮奶'],
      '熟客表明因換領獎品而增加光顧，直接支持店主的看法。'],
    ['有研究指出，長者多參與社交活動，患抑鬱症的風險較低。研究人員建議社區中心多辦長者活動。',
      '新增長者活動的社區，其後長者抑鬱個案有所回落',
      ['社區中心的活動室每逢週末通常都會借給區內居民使用', '不同長者喜愛的活動類型差異可以相當大', '抑鬱症的常見徵狀包括失眠和情緒持續低落'],
      '增加活動後抑鬱個案回落，直接支持多辦活動的建議有效。'],
    ['交通部門估計，新開辦的通宵巴士線能紓緩深夜的士供不應求的情況。',
      '調查指許多深夜等候的士的乘客願意改乘巴士',
      ['通宵巴士的車資將與日間巴士的車資相同', '行駛通宵路線的巴士車身會髹上特別標誌', '有部分的士司機擔心深夜時分在偏遠地區接載乘客'],
      '乘客願意由的士轉乘巴士，的士需求才會下降，這正支持交通部門的估計。'],
    ['農夫認為今年荔枝失收是開花期間氣溫過低所致。',
      '鄰近同樣遭遇低溫的果園，今年荔枝也普遍失收',
      ['今年市場上進口荔枝的零售價比去年略高', '這位農夫種植荔枝已有二十多年的經驗', '種植荔枝樹一般需要充足的陽光和排水良好的泥土'],
      '其他同樣受低溫影響的果園也失收，顯示低溫與失收普遍相關，支持農夫的看法。'],
  ]),

  weaken: argBank('weaken', [
    ['小張吃了某種維他命丸後，第二天感冒就好了。他認為這種維他命丸能治好感冒。',
      '小張當天還服了醫生處方的藥，並充分休息',
      ['這種維他命丸在各大藥房和超級市場都有出售', '小張平時很少吃早餐，午餐也多數隨便解決', '維他命丸的包裝上註明要存放在陰涼乾爽處'],
      '康復可能是藥物或休息的結果，削弱了對維他命丸功效的歸因。'],
    ['某餐廳門外天天大排長龍，所以它的食物一定是全區最好的。',
      '排隊人多主要是因為該餐廳只有十來個座位',
      ['餐廳的廚師曾經在著名酒店的廚房工作多年', '不少食客在網上留言稱讚餐廳的招牌菜', '餐廳位於區內最熱鬧的購物街的中段位置'],
      '人龍可由座位太少解釋，未必反映食物出色。'],
    ['今年參加植樹活動的人數比去年多，可見市民的環保意識提高了。',
      '今年主辦機構向每名參加者派發超市現金券',
      ['植樹活動在較偏遠的郊野公園舉行，交通不便', '參加者種下的樹苗大多是本地原生品種', '去年的植樹活動同樣在星期日上午舉行'],
      '現金券提供了環保以外的參與動機，人數增加未必代表環保意識提高。'],
    ['統計指該區擁有汽車的家庭，子女的閱讀量較高。因此買汽車能令孩子多閱讀。',
      '有車家庭多較富裕，投放在子女教育上的資源較多',
      ['該區近年新建了多個停車場，泊車比以前方便', '私家車的售價和燃油價格在過去一年裏都有所上升', '培養閱讀習慣對孩子的語文能力有長遠幫助'],
      '家庭收入才可能是共同原因，擁有汽車與閱讀量之間並無直接因果。'],
    ['阿明訪問了三位同事，三人都說喜歡新制服，於是他斷定全公司五百名員工都喜歡新制服。',
      '公司內部問卷顯示過半數受訪員工不滿意新制服',
      ['公司的新制服由深藍色上衣配灰色長褲或半截裙組成', '阿明在這家公司的人事部已經工作了三年多', '公司大約每隔五年便會更換一次員工制服'],
      '過半數受訪員工不滿意，直接反駁「全部員工都喜歡」的結論。其餘各項與員工是否喜歡新制服無關。'],
    ['由於電子書閱讀器比紙本書輕便，李老師預測紙本書將在五年內完全消失。',
      '近年紙本書銷量穩定，年輕讀者買得更多',
      ['電子書閱讀器的電池續航力比數年前明顯進步', '一部電子書閱讀器可以儲存數千本書', '部分學校近年鼓勵學生使用平板電腦上課'],
      '紙本書需求穩定甚至在年輕群中增長，直接質疑它會在短期內消失。'],
    ['這家店開業首週天天爆滿，老闆相信今後每天的生意都會同樣興旺。',
      '首週全場半價，這類優惠完結後顧客多會大減',
      ['這家餅店售賣各式麵包和蛋糕，合共有三十多款', '老闆為了開業特別加聘了四名兼職員工', '店舖所在的商場每天上午十時開始營業'],
      '首週旺場很可能由短期優惠帶動，不能推斷往後生意同樣興旺。'],
    ['昨晚停電半小時，今天冰箱裏的牛奶變酸了，所以一定是停電造成的。',
      '那盒牛奶在停電前三天已經過了食用期限',
      ['那盒牛奶是上星期在住所附近的超市購買的', '冰箱的門邊貼有一張記錄購物項目的便條', '管理員表示停電是由大廈電線故障引起的'],
      '牛奶早已過期，提供了另一個更直接的變酸原因。其餘各項都沒有提出其他原因。'],
    ['某補習社宣傳：「本社學生九成考獲佳績，報讀本社課程必能提升成績。」',
      '該社只取錄入學試成績名列前茅的學生',
      ['該社在市內開設了六間分校，交通便利', '該社的學費比區內其他補習社略高', '該社老師每星期都會批改學生的練習'],
      '學生入學前成績已經優秀，佳績未必是課程的功勞。'],
  ]),

  assumption: argBank('assumption', [
    ['外面正在下大雨，所以你出門時應該帶傘。',
      '帶傘可以避免被雨淋濕',
      ['這場大雨會持續一整天', '你今天要去很遠的地方', '所有雨傘的價錢都很便宜'],
      '建議帶傘的前提是傘能擋雨。雨下多久、路程多遠都不是必要條件。'],
    ['這條路線比原來的路線短五公里，所以走這條路線會較快到達。',
      '這條路線的車速不會比原線慢太多',
      ['原來那條路線沿途的風景比較優美', '較短的那條路線任何時候都不塞車', '司機以前從來沒有走過這條新路線'],
      '路程短而要較快到達，須假設車速不會慢到抵銷距離上的優勢；但不需要完全不塞車。'],
    ['圖書館決定逢星期一閉館進行清潔，因為星期一的讀者最少。',
      '閉館清潔應選在影響讀者最少的日子',
      ['星期一以外的日子圖書館都座無虛席', '圖書館的清潔工作只能在星期一完成', '大多數讀者都不知道圖書館何時清潔'],
      '以「讀者最少」作為選星期一的理由，隱含了應盡量減少對讀者影響的前提。'],
    ['這份通告只有中文版，新來的外籍同事恐怕看不懂，我們給他一份英文譯本吧。',
      '這位外籍同事看得懂英文',
      ['這位同事一句中文也聽不懂', '所有通告都必須翻譯成英文', '翻譯這份通告需時不到一小時'],
      '提供英文譯本要有幫助，前提是對方看得懂英文。看不懂中文通告不等於完全聽不懂中文。'],
    ['與其花三百元修理這部舊打印機，不如加錢買一部新的，因為新機種的打印速度快得多。',
      '選購打印機時值得重視打印速度',
      ['舊打印機修理後仍然會經常發生故障', '新打印機的價格是市面上同類中最低的', '辦公室裏每個人都嫌舊打印機速度太慢'],
      '以速度作為購買新機的理由，必須假設速度是值得考慮的因素。'],
    ['會議改在三樓舉行。三樓會議室有二十個座位，足夠全體出席者就座。',
      '出席會議的人數不多於二十人',
      ['三樓會議室比原來的會議室大', '每位出席者都會準時到達會場', '會議將在一個小時之內結束'],
      '二十個座位足夠，前提是出席人數不超過二十。'],
    ['超市把牛奶放在店舖最深處，希望顧客前往購買時順道選購其他商品。',
      '部分顧客經過貨架時會額外購買商品',
      ['牛奶是這家超市裏最暢銷的商品之一', '所有進入超市的顧客都只為購買牛奶', '店舖最深處的位置租金成本比較低'],
      '這個佈局要奏效，須假設有顧客會在途經貨架時順便購物。'],
    ['黃主任說：「這批文件明天就要用，今天必須完成校對，所以請大家加班。」',
      '不加班便無法在今天內完成校對',
      ['每位同事今天晚上都沒有私人約會', '校對出錯會令部門聲譽嚴重受損', '這批文件的頁數是平日的三倍以上'],
      '要求加班的前提是正常工時內無法完成；若能如期完成，便毋須加班。'],
    ['為了讓更多長者學會使用智能電話，中心打算在平日上午開辦課程。',
      '不少長者能在平日上午出席課程',
      ['每位長者都已經擁有智能電話', '平日上午是中心唯一空閒的時段', '課程導師全部都有十年教學經驗'],
      '課程要惠及長者，前提是有相當數量的長者能在該時段出席。'],
  ]),

  conclusion: argBank('conclusion', [
    ['本中心的游泳池逢星期二暫停開放，其餘日子每天上午七時至晚上九時開放。今天是星期三。',
      '今天晚上八時游泳池仍然開放',
      ['明天游泳池將會暫停開放', '今天上午六時游泳池已開放', '游泳池昨天全日開放給市民使用'],
      '星期三照常開放至晚上九時，所以晚上八時仍開放。昨天是星期二，應暫停開放。'],
    ['參加培訓的四十名職員中，二十五人通過了筆試，二十人通過了口試。',
      '至少有五人同時通過筆試和口試',
      ['沒有任何職員兩項測驗都不合格', '恰好有十五人只通過了其中一項', '通過口試的人都同時通過了筆試'],
      '25 + 20 = 45，比總人數 40 多 5，所以至少 5 人兩項都通過。其餘說法都無法確定。'],
    ['甲店的蘋果每個五元，乙店同樣的蘋果六個二十五元。兩店蘋果品質相同，乙店只以六個一份出售。',
      '若需要六個蘋果，在乙店購買較便宜',
      ['無論買多少個，乙店都比甲店便宜', '甲店的蘋果每個比乙店的便宜一元', '在甲店買五個蘋果比在乙店買六個貴'],
      '六個蘋果在甲店要 30 元，在乙店只要 25 元。若只買少量，在甲店反而較省；五個在甲店同樣是 25 元。'],
    ['所有進入倉庫的人員都必須佩戴安全帽。今日進入倉庫的訪客共有八人，全部遵守倉庫的規定。',
      '這八名訪客今日都佩戴了安全帽',
      ['今日只有八個人進入過倉庫', '凡佩戴安全帽的人都是外來訪客', '沒有佩戴安全帽便會被罰款'],
      '訪客進入倉庫且遵守規定，必然佩戴了安全帽。文中沒有說只有訪客進入，也沒有提到罰款。'],
    ['上半年部門共收到投訴一百二十宗，其中關於輪候時間的佔一半，關於職員態度的佔四分之一，其餘與設施有關。',
      '與設施有關的投訴共有三十宗',
      ['關於職員態度的投訴有四十宗', '下半年的投訴數目將會減少', '輪候時間太長是因為人手不足'],
      '其餘佔 1 − 1/2 − 1/4 = 1/4，即 120 × 1/4 = 30 宗。文中沒有提及成因或下半年的情況。'],
    ['植物需要陽光才能進行光合作用。管理員把一盆這類植物放進完全沒有光線的儲物室整整一個月。',
      '這一個月內該植物無法進行光合作用',
      ['該植物在這一個月之內必定已經枯死', '儲物室內的平均溫度比室外低得多', '管理員忘記了給該植物澆水'],
      '沒有光線就缺乏光合作用的必要條件。植物是否枯死、室溫和澆水情況都不能確定。'],
    ['報名須知列明：申請人須年滿十八歲，並持有有效駕駛執照。小周今年二十歲，駕照上個月已過期，至今未有續期。',
      '小周目前不符合報名資格',
      ['小周續領駕照後必定獲得取錄', '大部分申請人都已年滿二十歲', '小周去年曾經報名參加同一活動'],
      '小周雖年滿十八歲，但沒有有效駕照，所以不符合資格。符合資格也不代表必定取錄。'],
    ['某巴士線平日每十分鐘一班，假日每十五分鐘一班。',
      '一小時內平日開出的班次比假日多',
      ['假日乘搭這條巴士線的乘客比較少', '這條巴士線在深夜停止服務', '平日每班巴士都比假日擠迫'],
      '每十分鐘一班即每小時約六班，每十五分鐘一班約四班。班次疏密不能確定乘客人數或擠迫程度。'],
    ['三位同事參加同一考試：美玲的分數高於家豪，俊傑的分數低於家豪。',
      '三人中美玲的分數最高',
      ['三人中家豪的分數最低', '俊傑的分數高於美玲', '家豪和美玲的分數相差最大'],
      '排序為美玲 > 家豪 > 俊傑，所以美玲最高、俊傑最低，兩人的差距最大。'],
  ]),

  fallacy: argBank('fallacy', [
    ['「我認識的兩個會計師都很悶，所以會計師全都是沉悶的人。」',
      '憑極少數例子就對整個群體下結論',
      ['用對方的私人品格取代對論點的討論', '把先發生的事當成後發生的事的原因', '在論述中途轉換話題以迴避原本的問題'],
      '這是以偏概全：兩個人的印象不足以代表所有會計師。'],
    ['「這款手機全城最暢銷，人人都在用，所以它一定是品質最好的。」',
      '以為越多人採用的東西就越正確或越好',
      ['把同一句話換個說法重複一遍當作理由', '以恐嚇或威脅的方式迫使別人接受看法', '把一個整體的特徵強加於其中每個部分'],
      '這是訴諸群眾：暢銷受價格、宣傳等多種因素影響，多人使用不等於品質最好。'],
    ['「那位名歌星都推薦這隻股票，所以買入這隻股票一定賺錢。」',
      '借助某人在不相關領域的名氣來支持主張',
      ['故意曲解別人的說話然後再加以批評', '只因為某種做法由來已久就認定它必然合理', '把兩個碰巧同時出現的現象說成因果'],
      '這是訴諸不適當的權威：歌唱成就與投資判斷無關。'],
    ['「你怎能批評我上班遲到？你自己上星期也遲到過。」',
      '以對方也有同樣過失來迴避批評',
      ['把複雜的問題硬說成只有兩個答案', '從一次個別經驗推廣到所有人身上', '用未經證明的結論去證明結論本身'],
      '對方是否也曾遲到，與自己遲到應否受批評無關，這是「你也一樣」式的謬誤。'],
    ['「我們公司一向用這個方法處理檔案，幾十年來都是如此，所以這是最好的方法。」',
      '僅以行之已久來證明做法最好',
      ['借用專家的意見攻擊對方人格', '把可能發生的事說成必然發生', '以個別失敗例子否定整體成效'],
      '這是訴諸傳統：沿用多年不代表就是最好的方法。'],
    ['「這位申請人失業多時，家中還有病重的母親，所以他提交的計劃書應該評為最優秀。」',
      '以喚起同情代替對計劃書本身的評審',
      ['以大多數評審的意見作為唯一的評分標準', '把事情發生的先後誤當成原因和結果', '在論證中偷換了關鍵概念的意思'],
      '這是訴諸憐憫：申請人的處境值得同情，但不能證明計劃書優秀。'],
    ['「這種說法是錯的，因為它不正確。」',
      '只是重複結論，沒有提出真正理由',
      ['以少數情況概括全部同類的情況', '攻擊提出說法的人，而非說法本身', '把毫不相干的兩件事強行比較'],
      '「不正確」只是「錯」的另一種說法，屬於循環論證，沒有提供任何證據。'],
    ['「要不是你贊成，就是你反對；你沒表示贊成，那就是反對了。」',
      '忽略了贊成與反對以外的其他立場',
      ['以權威人士的說話壓倒對方的意見', '把結果發生的原因歸咎於單一事件', '引用與事實不符的過時統計數字'],
      '一個人還可以中立、未有決定或不了解，論者製造了非此即彼的假兩難。'],
    ['「球隊落敗那天我穿了紅襪子，所以是我的紅襪子害球隊輸球。」',
      '把巧合發生的事當作事情的原因',
      ['訴諸公眾的喜好來證明自己正確', '以權威的身份阻止別人提出疑問', '只列出有利自己的證據而隱瞞其他'],
      '穿紅襪子與球隊落敗只是同時發生，並無因果關係。'],
  ]),

  analogy: analogyBank([
    ['醫生：醫院', '教師：學校', ['學生：課本', '護士：病人', '廚師：菜刀'],
      '醫生在醫院工作，教師在學校工作，是「職業與工作場所」。'],
    ['溫度計：溫度', '磅秤：重量', ['時鐘：電池', '尺子：書桌', '地圖：旅行'],
      '溫度計用來量度溫度，磅秤用來量度重量，是「工具與量度對象」。'],
    ['鉛筆：書寫', '剪刀：裁剪', ['紙張：樹木', '間尺：書包', '膠水：瓶子'],
      '鉛筆用於書寫，剪刀用於裁剪，是「工具與用途」。'],
    ['飢餓：進食', '疲倦：休息', ['運動：健康', '下雨：雨傘', '閱讀：書籤'],
      '感到飢餓便以進食解決，感到疲倦便以休息紓緩，是「狀態與相應的行動」。其餘各組的後一詞都不是回應前一狀態的行動。'],
    ['開端：終結', '入口：出口', ['開始：起初', '左邊：方向', '門前：門口'],
      '開端與終結意思相反，入口與出口也是一組反義詞。'],
    ['蜜蜂：蜂蜜', '乳牛：牛奶', ['農夫：農田', '公雞：啼叫', '綿羊：草原'],
      '蜜蜂產出蜂蜜，乳牛產出牛奶，是「動物與其產出的食品」。'],
    ['頁：書', '層：大廈', ['窗：玻璃', '門：鎖匙', '桌：椅子'],
      '許多頁組成一本書，許多層組成一座大廈，是「組成單位與整體」。'],
    ['火災：消防員', '罪案：警察', ['病人：病床', '學校：操場', '郵件：信封'],
      '火災由消防員處理，罪案由警察處理，是「事件與負責處理的人員」。'],
    ['寒冷：發抖', '緊張：冒汗', ['冬天：夏天', '跑步：運動', '外套：圍巾'],
      '寒冷引致發抖，緊張引致冒汗，是「原因與身體反應」。'],
  ]),
}

// ---------------------------------------------------------------- assembly

const GENERATORS = { seconddiff, interleaved, alternating, powers, fibonacci, missing, twostep, letters, operator, hiddenop, ordering, seating, truth, syllogism, conditional, kinship, direction, matching, selection }

const seenStems = new Set()

/** Cycle through each generator's variants and keep stems unique across both exams. */
function topicsFor() {
  return Object.fromEntries(Object.entries(GENERATORS).map(([slug, make]) => {
    let made = 0
    return [slug, (rng, examType) => {
      const item = make(rng, examType === '430', made)
      if (!item || seenStems.has(item.question)) return null
      const wrong = uniq(item.wrong.map(String)).filter((w) => w !== String(item.answer))
      if (wrong.length < 3) return null
      seenStems.add(item.question)
      made++
      return item
    }]
  }))
}

function bank(examType, fixed) {
  return [
    ...generateBank({ examType, category: 'logic', perTopic: 10, topics: topicsFor() }),
    ...fixedBank({ examType, category: 'logic', topics: fixed }),
  ]
}

export const questions430 = bank('430', FIXED_430)
export const questions260 = bank('260', FIXED_260)
