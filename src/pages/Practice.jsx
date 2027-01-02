import { useEffect, useRef } from 'react'
import { Link, useSearchParams, useParams } from 'react-router-dom'
import Icon from '../components/Icon'
import LoadError from '../components/LoadError'
import LoadingBlock from '../components/LoadingBlock'
import { Bar, PageHeader, Toggle } from '../components/ui'
import { EXAM_LIST, EXAM_TYPES, LAW_TOPICS, ROUND_SIZES, categoryName } from '../data'
import { useCatalog } from '../hooks/useLoad'
import { poolIds, topicOf } from '../lib/pick'
import { percent } from '../lib/progress'
import { updateSettings, useStore } from '../lib/store'
import NotFound from './NotFound'

export default function Practice() {
  const { examType } = useParams()
  const [params, setParams] = useSearchParams()
  const exam = EXAM_TYPES[examType]
  const { data: catalogs, error, loading, retry } = useCatalog()
  const settings = useStore((s) => s.settings)
  const history = useStore((s) => s.history)
  const byCategory = useStore((s) => s.stats.byCategory[examType])
  const lawRef = useRef(null)
  const revealLaw = useRef(false)
  const requested = params.get('category')

  useEffect(() => {
    if (revealLaw.current && lawRef.current) {
      revealLaw.current = false
      lawRef.current.scrollIntoView({ block: 'nearest' })
    }
  }, [requested])

  useEffect(() => {
    if (exam) updateSettings({ examType })
  }, [exam, examType])

  if (!exam) return <NotFound />
  if (loading) return <LoadingBlock />
  if (error) return <LoadError as="h1" message={error.message} onRetry={retry} />

  const catalog = catalogs[examType]
  const category = exam.categories.some((c) => c.id === requested) ? requested : 'all'
  const pastCount = category === 'all' || category === 'law' ? 0 : poolIds(catalog, category, 'past').length
  const wanted = params.get('topic')
  const topic = (category === 'law' && LAW_TOPICS[wanted]) || (wanted === 'past' && pastCount) ? wanted : null
  const ids = poolIds(catalog, category, topic)
  const count = Math.min(settings.count, ids.length)
  const seen = (list) => list.filter((id) => history[id]).length

  const choose = (c, t) => {
    const next = {}
    if (c !== 'all') next.category = c
    if (t) next.topic = t
    revealLaw.current = c === 'law' && category !== 'law'
    setParams(next, { replace: true })
  }

  const topicCounts = {}
  for (const id of catalog.law ?? []) topicCounts[topicOf(id)] = (topicCounts[topicOf(id)] ?? 0) + 1

  const query = new URLSearchParams({ category, count })
  if (topic) query.set('topic', topic)

  const options = [{ id: 'all', name: '全部科目', hint: '各科平均抽題' }, ...exam.categories]

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${exam.name}練習`}
        action={
          <nav aria-label="切換考試" className="flex gap-1 rounded-xl bg-stone-200/70 p-1 dark:bg-stone-800">
            {EXAM_LIST.map((e) => (
              <Link
                key={e.id}
                to={`/practice/${e.id}`}
                aria-current={e.id === examType ? 'page' : undefined}
                className={`flex min-h-[40px] items-center rounded-lg px-4 text-sm font-semibold ${
                  e.id === examType ? 'bg-white text-primary-800 shadow-sm dark:bg-stone-950 dark:text-primary-300' : 'text-stone-700 dark:text-stone-300'
                }`}
              >
                {e.id}
              </Link>
            ))}
          </nav>
        }
      >
        {exam.fullName}
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_min(20rem,35%)]">
        <div className="space-y-6">
          <section aria-labelledby="cat-title">
            <h2 id="cat-title" className="h2 mb-3">
              科目
            </h2>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9.5rem),1fr))] gap-2.5 sm:grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] sm:gap-3">
              {options.map((c) => {
                const list = poolIds(catalog, c.id)
                const done = seen(list)
                const stat = byCategory?.[c.id]
                const active = c.id === category
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => choose(c.id)}
                    className={`rounded-2xl border-2 p-3 text-left sm:p-4 transition ${
                      active
                        ? 'border-primary-600 bg-primary-50 dark:border-primary-400 dark:bg-primary-900/30'
                        : 'border-stone-200 bg-white hover:border-stone-400 dark:border-stone-800 dark:bg-stone-900 dark:hover:border-stone-600'
                    }`}
                  >
                    <span className="flex flex-wrap items-center gap-2 sm:gap-3">
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg sm:h-10 sm:w-10 sm:rounded-xl ${active ? 'bg-primary-600 text-white' : 'bg-stone-100 text-primary-700 dark:bg-stone-800 dark:text-primary-300'}`}>
                        <Icon name={c.id} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">{c.name}</span>
                        <span className="muted hidden text-sm sm:block">{c.hint}</span>
                      </span>
                    </span>
                    <span className="mt-3 block" aria-hidden="true">
                      <Bar value={percent(done, list.length)} />
                    </span>
                    <span className="muted mt-1.5 flex flex-wrap justify-between gap-x-2 text-xs tabular-nums">
                      <span>
                        已做 {done} / {list.length}
                      </span>
                      {stat && <span>正確率 {percent(stat.correct, stat.answered)}%</span>}
                    </span>
                  </button>
                )
              })}
            </div>
          </section>

          {category === 'law' && (
            <section ref={lawRef} aria-labelledby="law-title">
              <h2 id="law-title" className="h2 mb-3">
                法例範圍
              </h2>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="chip" aria-pressed={!topic} onClick={() => choose('law')}>
                  全部法例
                </button>
                {Object.entries(LAW_TOPICS)
                  .filter(([id]) => topicCounts[id])
                  .map(([id, name]) => (
                    <button key={id} type="button" className="chip" aria-pressed={topic === id} onClick={() => choose('law', id)}>
                      {name} <span className="tabular-nums opacity-80">{topicCounts[id]}</span>
                    </button>
                  ))}
              </div>
            </section>
          )}
          {pastCount > 0 && (
            <section aria-labelledby="source-title">
              <h2 id="source-title" className="h2 mb-3">
                題目來源
              </h2>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="chip" aria-pressed={!topic} onClick={() => choose(category)}>
                  全部
                </button>
                <button type="button" className="chip" aria-pressed={topic === 'past'} onClick={() => choose(category, 'past')}>
                  只做歷屆回憶題 <span className="tabular-nums opacity-80">{pastCount}</span>
                </button>
              </div>
            </section>
          )}
        </div>

        <aside className="card h-fit space-y-5 lg:sticky lg:top-24">
          <div>
            <h2 id="count-title" className="h2 mb-3">每輪題數</h2>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(3rem,1fr))] gap-2" role="group" aria-labelledby="count-title">
              {ROUND_SIZES.map((n) => (
                <button key={n} type="button" className="chip px-0" aria-pressed={settings.count === n} onClick={() => updateSettings({ count: n })}>
                  {n}
                </button>
              ))}
            </div>
          </div>
          <Toggle label="選後即核對" hint="省去按「確認答案」" checked={settings.instant} onChange={(instant) => updateSettings({ instant })} />
          <div data-fixed-cta className="fixed inset-x-0 bottom-[calc(var(--bottom-tab-height)+env(safe-area-inset-bottom))] z-20 border-t border-stone-200 bg-white/95 p-3 backdrop-blur dark:border-stone-800 dark:bg-stone-950/95 md:static md:border-0 md:bg-transparent md:p-0 dark:md:bg-transparent md:backdrop-blur-none">
            {count > 0 ? (
              <Link to={`/quiz/${examType}?${query}`} className="btn-primary w-full">
                開始練習 · {LAW_TOPICS[topic] ?? categoryName(category, examType)} {count} 題
              </Link>
            ) : (
              <p className="muted text-center">這個範圍暫時沒有題目。</p>
            )}
          </div>
          <p className="muted text-xs">系統會優先抽出你未做過的題目。</p>
          {examType === '430' && (
            <a href="/430-syllabus" className="link text-sm">
              430 考試範圍與題型
            </a>
          )}
        </aside>
      </div>
      <div data-cta-spacer className="h-16 md:hidden" aria-hidden="true" />
    </div>
  )
}
