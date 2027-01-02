import { Link, useLocation } from 'react-router-dom'
import { dueIds } from '../lib/progress'
import { useStore } from '../lib/store'

export default function ReviewTabs() {
  const { pathname, search } = useLocation()
  const due = useStore((s) => dueIds(s.reviewSchedule, Date.now()).length)
  const wrong = useStore((s) => s.wrongAnswers.length)
  const saved = useStore((s) => s.bookmarks.length)
  const active = pathname === '/review' ? 'review' : new URLSearchParams(search).get('tab') === 'saved' ? 'saved' : 'wrong'
  const tabs = [
    { id: 'review', to: '/review', label: '今日複習', n: due },
    { id: 'wrong', to: '/wrong', label: '錯題本', n: wrong },
    { id: 'saved', to: '/wrong?tab=saved', label: '收藏', n: saved },
  ]
  return (
    <nav aria-label="複習分類" className="grid grid-cols-[repeat(auto-fit,minmax(5.5rem,1fr))] gap-1 rounded-xl bg-stone-200/70 p-1 dark:bg-stone-800">
      {tabs.map((t) => (
        <Link
          key={t.id}
          to={t.to}
          aria-current={active === t.id ? 'page' : undefined}
          className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg text-sm font-medium ${
            active === t.id ? 'bg-white text-primary-800 shadow-sm dark:bg-stone-950 dark:text-primary-300' : 'text-stone-700 dark:text-stone-300'
          }`}
        >
          {t.label}
          <span className="tabular-nums">{t.n}</span>
        </Link>
      ))}
    </nav>
  )
}
