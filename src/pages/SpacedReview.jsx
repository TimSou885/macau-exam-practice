import { useState } from 'react'
import { Link } from 'react-router-dom'
import ReviewTabs from '../components/ReviewTabs'
import { Confirm, Empty, PageHeader } from '../components/ui'
import { REVIEW_INTERVAL_DAYS } from '../data'
import { useCatalog } from '../hooks/useLoad'
import { weekday } from '../lib/format'
import { addDays, forecast } from '../lib/progress'
import { clearSchedule, useStore } from '../lib/store'

export default function SpacedReview() {
  useCatalog()
  const schedule = useStore((s) => s.reviewSchedule)
  const [confirm, setConfirm] = useState(false)
  const now = Date.now()
  const entries = Object.values(schedule)
  const week = forecast(schedule, now)
  const due = week[0]
  const peak = Math.max(...week, 1)

  return (
    <div className="space-y-6">
      <PageHeader title="間隔複習">答錯的題目會在快要忘記時再出現。</PageHeader>
      <ReviewTabs />

      {entries.length === 0 ? (
        <Empty icon="review" title="還沒有複習排程" to="/exam" cta="去練習">
          練習或挑戰中答錯的題目，會自動排進明天的複習。
        </Empty>
      ) : (
        <>
          <section className="card flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="muted text-sm font-medium">今日待複習</h2>
              <p className="mt-1 text-4xl font-bold tabular-nums">
                {due}
                <span className="muted ml-1.5 text-base font-normal">題</span>
              </p>
              {due === 0 && <p className="muted mt-1 text-sm">今天的複習都完成了。排程中還有 {entries.length} 題。</p>}
            </div>
            {due > 0 ? (
              <Link to="/review/session" className="btn-primary w-full sm:w-auto">
                開始複習
              </Link>
            ) : (
              <Link to="/exam" className="btn-secondary w-full sm:w-auto">
                練新題目
              </Link>
            )}
          </section>

          <section className="card">
            <h2 className="h2">未來 7 天</h2>
            <ol className="mt-4 grid grid-cols-7 gap-2">
              {week.map((n, i) => (
                <li key={i} className="flex min-w-0 flex-col-reverse items-center gap-1.5 text-xs">
                  <span className="muted">{i === 0 ? '今天' : i === 1 ? '明天' : weekday(addDays(now, i))}</span>
                  <div className="flex h-24 w-full max-w-[2.5rem] items-end rounded-md bg-stone-100 dark:bg-stone-800">
                    <div data-bar-fill className={`w-full rounded-md ${i === 0 ? 'bg-primary-600 dark:bg-primary-400' : 'bg-primary-300 dark:bg-primary-700'}`} style={{ height: `${(n / peak) * 100}%` }} />
                  </div>
                  <span className="text-sm font-semibold tabular-nums">
                    {n}
                    <span className="sr-only">題</span>
                  </span>
                </li>
              ))}
            </ol>
          </section>
        </>
      )}

      <section className="card">
        <h2 className="h2">複習怎樣安排</h2>
        <ol className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(3.25rem,1fr))] gap-2 text-center">
          {REVIEW_INTERVAL_DAYS.map((d, i) => (
            <li key={d} className="rounded-xl bg-stone-100 px-1 py-3 dark:bg-stone-800">
              <span className="block font-semibold">{d} 天</span>
              <span className="muted text-xs tabular-nums">{entries.filter((e) => (e.stage ?? 0) === i).length} 題</span>
            </li>
          ))}
        </ol>
        <p className="muted mt-4 text-sm leading-6">
          到期後答對，間隔會延長一級；答錯就回到 1 天。通過 30 天那一級後，題目視為已掌握，離開排程。
        </p>
      </section>

      {entries.length > 0 && (
        <div className="text-center">
          <button type="button" className="btn-ghost text-red-700 dark:text-red-400" onClick={() => setConfirm(true)}>
            清空複習排程
          </button>
        </div>
      )}
      <Confirm open={confirm} title="清空複習排程？" confirmLabel="清空" onConfirm={() => {
          clearSchedule()
          setTimeout(() => document.getElementById('main')?.focus())
        }} onClose={() => setConfirm(false)}>
        所有排程會被刪除，錯題本不受影響。
      </Confirm>
    </div>
  )
}
