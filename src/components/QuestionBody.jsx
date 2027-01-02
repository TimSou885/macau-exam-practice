import { useEffect, useMemo, useRef, useState } from 'react'
import { parseQuestion } from '../lib/questionText'

const COLORS = ['#21806a', '#c2701a', '#3b6fb6', '#a8457a', '#6b7a1f', '#6d5bb5']

const seriesFill = (i) =>
  i % 2 ? `repeating-linear-gradient(135deg, ${COLORS[i]} 0 5px, ${COLORS[i]}b3 5px 9px)` : COLORS[i]

function Table({ header, rows }) {
  const cell = header.length > 4 ? 'px-1 py-2 sm:px-2.5' : 'px-2 py-2 sm:px-2.5'
  return (
    <table className={`w-full border-collapse tabular-nums ${header.length > 4 ? 'text-xs sm:text-sm' : 'text-sm'}`}>
      <thead>
        <tr>
          {header.map((h, i) => (
            <th key={i} scope="col" className={`border-b-2 border-stone-300 bg-stone-100 text-left font-semibold dark:border-stone-600 dark:bg-stone-800 ${cell}`}>
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className="border-b border-stone-200 last:border-0 dark:border-stone-800">
            {r.map((c, j) =>
              j === 0 ? (
                <th key={j} scope="row" className={`whitespace-nowrap text-left font-medium ${cell}`}>
                  {c}
                </th>
              ) : (
                <td key={j} className={cell}>
                  {c}
                </td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function DataTable({ header, rows, caption }) {
  const ref = useRef(null)
  const [scrolls, setScrolls] = useState(false)
  useEffect(() => {
    const el = ref.current
    const check = () => setScrolls(el.scrollWidth > el.clientWidth + 1)
    check()
    const ro = new ResizeObserver(check)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <>
      <div ref={ref} data-scroll className="overflow-x-auto" {...(scrolls && { tabIndex: 0, role: 'region', 'aria-label': caption ?? '數據表' })}>
        <Table header={header} rows={rows} />
      </div>
      {scrolls && <p className="muted mt-2 text-xs">左右滑動查看完整表格</p>}
    </>
  )
}

function Legend({ names }) {
  return (
    <ul className="muted mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
      {names.map((n, i) => (
        <li key={n} className="flex items-center gap-1.5">
          <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: seriesFill(i) }} />
          {n}
        </li>
      ))}
    </ul>
  )
}

function BarChart({ header, rows }) {
  const max = Math.max(...rows.flatMap((r) => r.slice(1).map(Number)), 1)
  return (
    <div aria-hidden="true">
      <Legend names={header.slice(1)} />
      <div className="space-y-2.5">
        {rows.map((r) => (
          <div key={r[0]} className="flex items-center gap-2 text-sm">
            <span className="w-[min(5rem,28%)] shrink-0 text-right leading-tight">{r[0]}</span>
            <div className="flex-1 space-y-1 border-l border-stone-300 dark:border-stone-600">
              {r.slice(1).map((v, i) => (
                <div key={i} className="flex items-center gap-1.5">
                  <div className="h-4 rounded-r" style={{ width: `${(Number(v) / max) * 82}%`, background: seriesFill(i) }} />
                  <span className="text-xs font-medium tabular-nums">{v}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function LineChart({ header, rows }) {
  const W = 320
  const H = 210
  const pad = { l: 22, r: 22, t: 24, b: 30 }
  const values = rows.flatMap((r) => r.slice(1).map(Number))
  const max = Math.max(...values, 1)
  const x = (i) => pad.l + (rows.length === 1 ? 0 : (i * (W - pad.l - pad.r)) / (rows.length - 1))
  const y = (v) => H - pad.b - (v / max) * (H - pad.t - pad.b)
  return (
    <div aria-hidden="true">
      <Legend names={header.slice(1)} />
      <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto w-full max-w-lg overflow-visible">
        <line x1="0" x2={W} y1={H - pad.b} y2={H - pad.b} className="stroke-stone-300 dark:stroke-stone-600" />
        {header.slice(1).map((name, s) => (
          <g key={name}>
            <polyline fill="none" stroke={COLORS[s]} strokeWidth="2.5" strokeDasharray={s ? '6 4' : undefined} points={rows.map((r, i) => `${x(i)},${y(+r[s + 1])}`).join(' ')} />
            {rows.map((r, i) => {
              const v = +r[s + 1]
              const below = header.length > 2 && v < +r[s === 0 ? 2 : 1]
              return (
                <g key={i}>
                  <circle cx={x(i)} cy={y(v)} r="4" fill={COLORS[s]} />
                  <text x={x(i)} y={y(v) + (below ? 17 : -9)} textAnchor="middle" fontSize="13" fontWeight="600" fill="currentColor">
                    {r[s + 1]}
                  </text>
                </g>
              )
            })}
          </g>
        ))}
        {rows.map((r, i) => (
          <text key={i} x={x(i)} y={H - 10} textAnchor="middle" fontSize={rows.length > 5 ? 11 : 12.5} fill="currentColor" opacity="0.75">
            {r[0]}
          </text>
        ))}
      </svg>
    </div>
  )
}

function PieChart({ header, rows }) {
  const total = rows.reduce((sum, r) => sum + Number(r[1]), 0) || 1
  let acc = 0
  const stops = rows.map((r, i) => {
    const from = (acc / total) * 100
    acc += Number(r[1])
    return `${COLORS[i % COLORS.length]} ${from}% ${(acc / total) * 100}%`
  })
  return (
    <div aria-hidden="true" className="flex flex-wrap items-center justify-center gap-4 sm:gap-8">
      <div className="aspect-square w-[min(6.5rem,120px)] shrink-0 rounded-full sm:w-[min(10rem,180px)]" style={{ background: `conic-gradient(${stops.join(',')})` }} />
      <div className="min-w-0 flex-1 basis-28 text-sm sm:max-w-[14rem]">
        <p className="muted mb-1.5 text-xs">{header[1]}</p>
        <ul className="space-y-1.5">
          {rows.map((r, i) => (
            <li key={r[0]} className="flex items-center gap-2">
              <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: COLORS[i % COLORS.length] }} />
              <span className="flex-1 pr-3">{r[0]}</span>
              <span className="font-semibold tabular-nums">{r[1]}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

const CHARTS = { bar: BarChart, line: LineChart, pie: PieChart }

function DataBlock(block) {
  const Chart = CHARTS[block.kind]
  const [asTable, setAsTable] = useState(false)
  return (
    <figure className="rounded-xl border border-stone-200 bg-stone-50/60 p-[min(0.75rem,10px)] font-normal dark:border-stone-700 dark:bg-stone-950/40 sm:p-4">
      {block.caption && <figcaption className="mb-3 text-sm font-semibold">{block.caption}</figcaption>}
      {Chart ? (
        <>
          {asTable ? (
            <DataTable {...block} />
          ) : (
            <>
              <Chart {...block} />
              <div className="sr-only">
                <Table {...block} />
              </div>
            </>
          )}
          {block.kind === 'line' && (
            <button type="button" aria-pressed={asTable} onClick={() => setAsTable(!asTable)} className="link mt-2 min-h-[32px] text-xs">
              以表格顯示
            </button>
          )}
        </>
      ) : (
        <DataTable {...block} />
      )}
    </figure>
  )
}

export default function QuestionBody({ text }) {
  const blocks = useMemo(() => parseQuestion(text), [text])
  return (
    <div className="space-y-4">
      {blocks.map((b, i) => {
        if (b.type === 'data') return <DataBlock key={i} {...b} />
        const isLead = i < blocks.length - 1
        return (
          <p
            key={i}
            className={`whitespace-pre-line break-words ${
              isLead
                ? 'rounded-xl bg-stone-100 p-[min(1rem,16px)] text-base leading-8 text-stone-800 dark:bg-stone-800/70 dark:text-stone-200'
                : 'text-[1.0625rem] font-semibold leading-relaxed sm:text-lg'
            }`}
          >
            {b.text}
          </p>
        )
      })}
    </div>
  )
}
