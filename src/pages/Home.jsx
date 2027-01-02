import { Link } from 'react-router-dom'
import ExamCards from '../components/ExamCards'
import Icon from '../components/Icon'
import StudyGoal from '../components/StudyGoal'
import { Bar, Stat } from '../components/ui'
import { CHALLENGE_LIVES, EXAM_TYPES, MAX_ROUND, OFFICIAL_URL } from '../data'
import { FAQ } from '../data/faq'
import { dayKey, dueIds, percent, streak } from '../lib/progress'
import { sessionLabel, tally } from '../lib/session'
import { useStore } from '../lib/store'

function Shortcut({ to, icon, title, children }) {
  return (
    <Link to={to} className="card-link flex items-start gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700 dark:bg-primary-900/50 dark:text-primary-300">
        <Icon name={icon} />
      </span>
      <span>
        <span className="block font-semibold">{title}</span>
        <span className="muted mt-0.5 block text-sm">{children}</span>
      </span>
    </Link>
  )
}

export default function Home() {
  const { session, stats, reviewSchedule, wrongAnswers, settings } = useStore((s) => s)
  const now = Date.now()
  const due = dueIds(reviewSchedule, now).length
  const exam = EXAM_TYPES[settings.examType]
  const returning = stats.totalAnswered > 0
  const resumed = session && tally(session).answered

  return (
    <div className="space-y-8">
      {returning ? (
        <section className="space-y-4">
          <h1 className="h1">歡迎回來</h1>
          {resumed > 0 && (
            <Link to={session.path} className="card-link border-primary-500 dark:border-primary-500">
              <span className="flex items-center justify-between gap-3">
                <span>
                  <span className="block font-semibold">繼續未完成的練習</span>
                  <span className="muted text-sm">
                    {sessionLabel(session)} · 已答 {resumed} / {session.questions.length}
                  </span>
                </span>
                <span className="btn-primary">繼續</span>
              </span>
              <span className="mt-3 block">
                <Bar value={percent(resumed, session.questions.length)} />
              </span>
            </Link>
          )}
          <div className="card">
            <dl className="grid grid-cols-[repeat(auto-fit,minmax(7rem,1fr))] gap-4">
              <Stat label="今日已答" value={stats.days[dayKey(now)] ?? 0} unit="題" />
              <Stat label="連續練習" value={streak(stats.days, now)} unit="天" />
              <Stat label="累計作答" value={stats.totalAnswered} unit="題" />
              <Stat label="正確率" value={percent(stats.totalCorrect, stats.totalAnswered)} unit="%" />
            </dl>
            <StudyGoal done={stats.days[dayKey(now)] ?? 0} now={now} />
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              {due > 0 && (
                <Link to="/review/session" className="btn-primary">
                  複習今日 {Math.min(due, MAX_ROUND)} 題
                </Link>
              )}
              <Link to={`/quiz/${exam.id}?category=all&count=${settings.count}`} className={due > 0 ? 'btn-secondary' : 'btn-primary'}>
                快速練習 {exam.id} · {settings.count} 題
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <section className="grid items-center gap-10 rounded-3xl bg-primary-800 px-6 py-10 text-white sm:px-10 sm:py-14 md:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="text-sm font-medium text-primary-200">免費 · 毋須註冊</p>
            <h1 className="mt-2 text-3xl font-bold leading-tight sm:text-4xl">澳門政府統考練習</h1>
            <p className="mt-3 max-w-xl leading-7 text-primary-50">
              430 學士學位程度與 260 高中畢業程度綜合能力評估。每題附解析，答錯的題目會自動安排複習。
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/quiz/430?category=all&count=10" className="btn bg-white text-primary-800 hover:bg-primary-50 focus-visible:ring-white focus-visible:ring-offset-primary-800">
                試做 10 題 430
              </Link>
              <Link to="/quiz/260?category=all&count=10" className="btn border border-primary-300 text-white hover:bg-primary-700 focus-visible:ring-white focus-visible:ring-offset-primary-800">
                試做 10 題 260
              </Link>
          </div>
          </div>
          <div className="hidden rounded-2xl bg-white p-5 text-stone-900 shadow-lg md:block" aria-hidden="true">
            <span className="rounded-md bg-primary-50 px-2 py-0.5 text-xs font-medium text-primary-800">邏輯推理</span>
            <p className="mt-3 font-semibold">2，5，11，23，47，？</p>
            <div className="mt-3 space-y-2 text-sm">
              <p className="rounded-lg border-2 border-stone-200 px-3 py-2">A　91</p>
              <p className="flex justify-between rounded-lg border-2 border-emerald-600 bg-emerald-50 px-3 py-2">
                B　95 <Icon name="check" className="h-5 w-5 text-emerald-700" />
              </p>
            </div>
            <p className="mt-3 text-sm text-stone-600">每項是前一項的 2 倍加 1，47 × 2 + 1 = 95。</p>
          </div>
        </section>
      )}

      <section>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3">
          <h2 className="h2">選擇考試</h2>
          <a href="/430-vs-260" className="link inline-flex min-h-[40px] items-center text-sm">
            430 與 260 有何分別？
          </a>
        </div>
        <ExamCards />
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <Shortcut to="/challenge" icon="challenge" title="挑戰模式">
          錯 {CHALLENGE_LIVES} 題即止，看你撐到第幾題
        </Shortcut>
        <Shortcut to="/review" icon="review" title="間隔複習">
          {due > 0 ? `今日有 ${due} 題到期` : '按 1、3、7、15、30 天重溫錯題'}
        </Shortcut>
        <Shortcut to="/wrong" icon="book" title="錯題本">
          {wrongAnswers.length ? `${wrongAnswers.length} 題待攻克` : '集中重練答錯的題目'}
        </Shortcut>
      </section>

      <section>
        <h2 className="h2 mb-3">常見問題</h2>
        <div className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white dark:divide-stone-800 dark:border-stone-800 dark:bg-stone-900">
          {FAQ.map((f) => (
            <details key={f.q} className="group px-4 sm:px-5">
              <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-3 py-3 font-medium [&::-webkit-details-marker]:hidden">
                {f.q}
                <Icon name="down" className="muted h-5 w-5 transition group-open:rotate-180" />
              </summary>
              <p className="muted pb-4 leading-7">{f.a}</p>
            </details>
          ))}
        </div>
        <p className="muted mt-3 text-sm">
          正式開考資訊請查閱{' '}
          <a href={OFFICIAL_URL} className="link" rel="noopener noreferrer">
            公職開考網頁
          </a>
          。
        </p>
      </section>
    </div>
  )
}
