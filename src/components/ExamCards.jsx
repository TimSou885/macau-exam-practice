import { Link } from 'react-router-dom'
import Icon from './Icon'
import { EXAM_LIST } from '../data'
import { useCatalog } from '../hooks/useLoad'
import { poolIds } from '../lib/pick'
import { percent } from '../lib/progress'
import { useStore } from '../lib/store'

export default function ExamCards() {
  const { data: catalogs } = useCatalog()
  const byExam = useStore((s) => s.stats.byExam)
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {EXAM_LIST.map((e) => {
        const stat = byExam[e.id]
        return (
          <Link key={e.id} to={`/practice/${e.id}`} className="card-link group flex flex-col">
            <span className="flex items-baseline gap-3">
              <span className="text-3xl font-bold text-primary-700 dark:text-primary-300">{e.id}</span>
              <span className="font-semibold">{e.level}</span>
            </span>
            <span className="muted mt-2 flex-1 text-sm leading-6">{e.description}</span>
            <span className="mt-4 flex items-center justify-between text-sm">
              <span className="muted tabular-nums">
                {stat?.answered ? `已答 ${stat.answered} 題 · 正確率 ${percent(stat.correct, stat.answered)}%` : catalogs ? `${poolIds(catalogs[e.id]).length} 道題目` : ' '}
              </span>
              <span className="flex items-center gap-1 font-semibold text-primary-700 dark:text-primary-300">
                進入練習
                <Icon name="right" className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </span>
            </span>
          </Link>
        )
      })}
    </div>
  )
}
