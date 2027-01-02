import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Icon from '../components/Icon'
import ReviewItem from '../components/ReviewItem'
import SprintPackIntentCard from '../components/SprintPackIntentCard'
import { Bar, Empty, Stat } from '../components/ui'
import { CHALLENGE_LIVES, PASS_SCORE, groupName } from '../data'
import { formatDuration } from '../lib/format'
import { percent } from '../lib/progress'
import { MODES, sessionLabel } from '../lib/session'
import { useStore } from '../lib/store'

function headline(r, score) {
  if (r.mode === 'challenge') {
    if (r.outcome === 'failed') return ['挑戰失敗', `答錯滿 ${CHALLENGE_LIVES} 題，這次撐過了 ${r.answered} 題。`]
    if (r.outcome === 'quit') return ['挑戰中止', `你在第 ${r.answered} 題後結束了挑戰。`]
    return r.wrong === 0 ? ['完美通關', `${r.total} 題全部答對。`] : ['挑戰成功', `完成 ${r.total} 題，只錯了 ${r.wrong} 題。`]
  }
  const name = r.mode === 'practice' ? '練習' : MODES[r.mode].title
  const title = r.answered < r.total ? `${name}結束` : `${name}完成`
  if (r.mode === 'review') return [title, '答對的題目會延後再出現，答錯的明天再複習。']
  if (r.mode !== 'practice') return [title, `這一輪答對 ${r.correct} 題。`]
  return [title, score >= PASS_SCORE ? `達到 ${PASS_SCORE} 分合格參考線。` : `距離 ${PASS_SCORE} 分合格參考線還差 ${PASS_SCORE - score} 分。`]
}

function ScoreRing({ score }) {
  const c = 2 * Math.PI * 52
  return (
    <div className="relative aspect-square w-[min(9rem,60vw)] shrink-0">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r="52" fill="none" strokeWidth="10" className="stroke-stone-200 dark:stroke-stone-800" />
        <circle
          cx="60"
          cy="60"
          r="52"
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${(c * score) / 100} ${c}`}
          className={score >= PASS_SCORE ? 'stroke-primary-600 dark:stroke-primary-400' : 'stroke-amber-600'}
        />
      </svg>
      <p className="absolute inset-0 flex items-center justify-center text-4xl font-bold tabular-nums">
        {score}
        <span className="muted ml-0.5 mt-3 text-base font-normal">分</span>
      </p>
    </div>
  )
}

export default function Result({ challenge = false }) {
  const [params] = useSearchParams()
  const results = useStore((s) => s.results)
  const id = params.get('id')
  const r = id ? results.find((x) => x.id === id) : results.find((x) => (x.mode === 'challenge') === challenge)
  const [filter, setFilter] = useState(null)

  if (!r) {
    return (
      <div className="space-y-6">
        <h1 className="h1">{challenge ? '挑戰結果' : '練習結果'}</h1>
        <Empty icon="progress" title="還沒有作答紀錄" to={challenge ? '/challenge' : '/exam'} cta={challenge ? '開始挑戰' : '開始練習'}>
          完成一輪後，成績和逐題解析會顯示在這裏。
        </Empty>
      </div>
    )
  }

  const score = percent(r.correct, r.answered)
  const [title, subtitle] = headline(r, score)
  const answered = r.questions.filter((q) => r.answers[q.id])
  const shown = filter ?? (r.wrong > 0 ? 'wrong' : 'all')
  const list = shown === 'wrong' ? answered.filter((q) => !r.answers[q.id].correct) : answered
  const categories = Object.entries(r.byCategory)
  const canRepeat = r.mode === 'practice' || r.mode === 'challenge'
  const retryExam = r.examType ?? answered[0]?.examType

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <section className="card">
        <div className="flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
          <ScoreRing score={score} />
          <div>
            <p className="muted text-sm">{sessionLabel(r)}</p>
            <h1 className="h1 mt-1">{title}</h1>
            <p className="muted mt-2">{subtitle}</p>
            {r.mode !== 'challenge' && r.answered < r.total && (
              <p className="mt-1 text-sm text-amber-800 dark:text-amber-300">
                共 {r.total} 題，其中 {r.total - r.answered} 題未作答，成績只計已答題目。
              </p>
            )}
          </div>
        </div>
        <dl className="mt-6 grid grid-cols-[repeat(auto-fit,minmax(5.5rem,1fr))] gap-3 border-t border-stone-200 pt-5 text-center dark:border-stone-800">
          <Stat label="答對" value={`${r.correct}/${r.answered}`} />
          <Stat label="用時" value={formatDuration(r.elapsedMs)} />
          <Stat label="平均每題" value={Math.round(r.elapsedMs / 1000 / r.answered)} unit="秒" />
        </dl>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          {canRepeat && (
            <Link to={r.path} className="btn-primary flex-1">
              {r.mode === 'challenge' ? '再挑戰一次' : '再練一輪'}
            </Link>
          )}
          {r.wrong > 0 && answered.length > 0 && (
            <Link to={`/quiz/${retryExam}?retry=${r.id}`} className={`${canRepeat ? 'btn-secondary' : 'btn-primary'} flex-1`}>
              重做 {r.wrong} 道錯題
            </Link>
          )}
          <Link to={MODES[r.mode].exit(r)} className="btn-secondary flex-1">
            {r.mode === 'practice' ? '選擇其他科目' : '返回'}
          </Link>
        </div>
      </section>

      {categories.length > 1 && (
        <section className="card">
          <h2 className="h2 mb-4">各科表現</h2>
          <ul className="space-y-3">
            {categories.map(([c, v]) => (
              <li key={c}>
                <div className="mb-1.5 flex justify-between text-sm">
                  <span className="font-medium">{groupName(c, answered)}</span>
                  <span className="muted tabular-nums">
                    {v.correct} / {v.answered}
                  </span>
                </div>
                <Bar value={percent(v.correct, v.answered)} label={groupName(c, answered)} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <SprintPackIntentCard />

      {answered.length > 0 && (
        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="h2">逐題回顧</h2>
            <div className="flex flex-wrap gap-2" role="group" aria-label="篩選題目">
              <button type="button" className="chip" aria-pressed={shown === 'wrong'} onClick={() => setFilter('wrong')}>
                錯題 {r.wrong}
              </button>
              <button type="button" className="chip" aria-pressed={shown === 'all'} onClick={() => setFilter('all')}>
                全部 {r.answered}
              </button>
            </div>
          </div>
          {list.length === 0 && <p className="muted card text-center">這一輪沒有錯題。</p>}
          <ul className="space-y-2">
            {list.map((q) => {
              const a = r.answers[q.id]
              return (
                <ReviewItem
                  key={q.id}
                  question={q}
                  answer={a}
                  selectedKey={a.selectedKey}
                  status={
                    <span className={`flex h-7 w-7 items-center justify-center rounded-full text-white ${a.correct ? 'bg-emerald-700' : 'bg-red-700'}`}>
                      <Icon name={a.correct ? 'check' : 'x'} className="h-4 w-4" />
                      <span className="sr-only">{a.correct ? '答對' : '答錯'}</span>
                    </span>
                  }
                />
              )
            })}
          </ul>
        </section>
      )}
    </div>
  )
}
