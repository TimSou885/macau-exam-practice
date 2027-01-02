import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { fetchCatalog, fetchQuestionsByIds, verifyAnswer } from '../api/questions'
import Icon from '../components/Icon'
import LoadError from '../components/LoadError'
import LoadingBlock from '../components/LoadingBlock'
import QuestionCard from '../components/QuestionCard'
import { Bar, Confirm, Dialog, Empty } from '../components/ui'
import { EXAM_TYPES, MAX_ROUND } from '../data'
import { useLoad } from '../hooks/useLoad'
import { formatDuration } from '../lib/format'
import { pickIds } from '../lib/pick'
import { dueIds } from '../lib/progress'
import { MODES, clampCount, createSession, nextIndex, sessionLabel, tally } from '../lib/session'
import { completeSession, discardSession, forgetQuestions, getState, recordAnswer, startSession, updateSession, useStore } from '../lib/store'
import { shuffle } from '../utils/shuffle'
import NotFound from './NotFound'

const EMPTY_COPY = {
  practice: ['這個範圍暫時沒有題目', '請選擇其他科目或範圍。'],
  challenge: ['暫時沒有題目', '請稍後再試。'],
  retry: ['沒有可重做的題目', '這些題目可能已從題庫移除。'],
  wrong: ['目前沒有錯題', '答錯的題目會自動收進錯題本。'],
  saved: ['目前沒有收藏', '作答時按題目右上角的書籤即可收藏。'],
  review: ['今天沒有待複習的題目', '答錯的題目會在到期日出現在這裏。'],
}

function readConfig(mode, examType, search) {
  const p = new URLSearchParams(search)
  const settings = getState().settings
  const resolvedMode = mode === 'wrong' && p.get('from') === 'saved' ? 'saved' : mode === 'practice' && p.get('retry') ? 'retry' : mode
  return {
    mode: resolvedMode,
    examType: examType ?? null,
    category: p.get('category') || 'all',
    topic: p.get('topic'),
    count: clampCount(p.get('count'), mode === 'challenge' ? 50 : settings.count),
    retry: p.get('retry'),
  }
}

async function loadQuestions({ mode, examType, category, topic, count, retry }) {
  const s = getState()
  const inCategory = (list) => (category === 'all' ? list : list.filter((q) => q.category === category))
  const loadSaved = async (ids) => {
    const list = await fetchQuestionsByIds(ids, s.settings.examType)
    const found = new Set(list.map((q) => q.id))
    forgetQuestions(ids.filter((id) => !found.has(id)))
    return inCategory(list).slice(0, MAX_ROUND)
  }
  switch (mode) {
    case 'review':
      return loadSaved(dueIds(s.reviewSchedule, Date.now()))
    case 'wrong':
      return loadSaved(shuffle(s.wrongAnswers))
    case 'saved':
      return loadSaved(shuffle(s.bookmarks))
    case 'retry': {
      const r = s.results.find((x) => x.id === retry)
      return r ? r.questions.filter((q) => r.answers[q.id] && !r.answers[q.id].correct) : []
    }
    default: {
      const catalog = await fetchCatalog()
      return fetchQuestionsByIds(pickIds(catalog[examType], { category, topic, count, history: s.history }), examType)
    }
  }
}

export default function Session({ mode }) {
  const { examType } = useParams()
  const { pathname, search } = useLocation()
  return <SessionGate key={pathname + search} mode={mode} examType={examType} path={pathname + search} search={search} />
}

function SessionGate({ mode, examType, path, search }) {
  const navigate = useNavigate()
  const session = useStore((s) => s.session)
  const [config] = useState(() => readConfig(mode, examType, search))
  const [leaving, setLeaving] = useState(false)

  // Clearing the session must not fall through to Starter while navigation is pending.
  const leave = (to, clear) => {
    setLeaving(true)
    const target = clear() ?? to
    navigate(target, { replace: true })
  }

  if (examType && !EXAM_TYPES[examType]) return <NotFound />
  if (leaving) return null
  if (session?.path === path) return <Runner key={session.id} session={session} onLeave={leave} />
  if (session && tally(session).answered > 0) return <ReplacePrompt session={session} config={config} />
  return <Starter config={config} path={path} />
}

function ReplacePrompt({ session, config }) {
  const navigate = useNavigate()
  const { answered } = tally(session)
  return (
    <div className="card mx-auto max-w-md text-center">
      <h1 className="h2">你有一輪未完成的練習</h1>
      <p className="muted mt-2">
        {sessionLabel(session)}，已作答 {answered} / {session.questions.length} 題。
      </p>
      <div className="mt-5 flex flex-col gap-2">
        <button type="button" className="btn-primary" onClick={() => navigate(session.path, { replace: true })}>
          繼續上一輪
        </button>
        <button type="button" className="btn-secondary" onClick={() => completeSession()}>
          結束上一輪，開始新的{MODES[config.mode].title}
        </button>
        <button type="button" className="btn-ghost" onClick={() => navigate(MODES[config.mode].exit(config), { replace: true })}>
          返回
        </button>
      </div>
    </div>
  )
}

function Starter({ config, path }) {
  const { data, error, loading, retry } = useLoad(path, () => loadQuestions(config))
  useEffect(() => {
    if (data?.length) startSession(createSession({ ...config, path, questions: data, now: Date.now() }))
  }, [data, config, path])
  const exit = MODES[config.mode].exit(config)
  if (error) return <LoadError as="h1" message={error.message} onRetry={retry} backTo={exit} />
  if (loading || data.length) return <LoadingBlock />
  const [title, body] = EMPTY_COPY[config.mode]
  return (
    <Empty as="h1" title={title} to={exit} cta="返回">
      {body}
    </Empty>
  )
}

function useElapsed(initial) {
  const base = useRef(initial)
  const since = useRef(Date.now())
  const [, tick] = useState(0)
  const read = useCallback(() => base.current + (since.current ? Date.now() - since.current : 0), [])
  useEffect(() => {
    const pause = () => {
      base.current = read()
      since.current = 0
      updateSession({ elapsedMs: base.current })
    }
    const onVisibility = () => {
      if (document.hidden) pause()
      else since.current = Date.now()
    }
    const timer = setInterval(() => tick((t) => t + 1), 1000)
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', pause)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', pause)
    }
  }, [read])
  return read
}

function Runner({ session, onLeave }) {
  const instant = useStore((s) => s.settings.instant)
  const shortcuts = useStore((s) => s.settings.shortcuts)
  const elapsed = useElapsed(session.elapsedMs)
  const [selected, setSelected] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [dialog, setDialog] = useState(null)
  const busyRef = useRef(false)
  const revealRef = useRef(false)
  const movedRef = useRef(false)
  const barRef = useRef(null)

  const mode = MODES[session.mode]
  const { questions, index, answers } = session
  const current = questions[index]
  const answer = answers[current.id]
  const t = tally(session)
  const target = nextIndex(session)
  const over = target === null
  const left = questions.length - t.answered
  const failed = mode.lives && t.wrong >= mode.lives

  useEffect(() => {
    if (!answer || !revealRef.current) return
    revealRef.current = false
    const box = document.querySelector('article [aria-live]').getBoundingClientRect()
    const hidden = box.bottom - (barRef.current.getBoundingClientRect().top - 16)
    const top = document.querySelector('[data-app-header]').getBoundingClientRect().bottom + 16
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    if (hidden > 0) window.scrollBy({ top: Math.min(hidden, box.top - top), behavior })
  }, [answer])

  useEffect(() => {
    if (!movedRef.current) return
    movedRef.current = false
    document.querySelector('[data-stem]')?.focus({ preventScroll: true })
  }, [index])

  const go = (i) => {
    movedRef.current = true
    setSelected(null)
    setError(null)
    updateSession({ index: i, elapsedMs: elapsed() })
    window.scrollTo({ top: 0 })
  }

  const finish = () =>
    onLeave(mode.exit(session), () => {
      const result = completeSession(elapsed())
      return result.answered ? `${mode.resultPath}?id=${result.id}` : null
    })

  const submit = async (key) => {
    if (!key || answer || busyRef.current) return
    busyRef.current = true
    setBusy(true)
    setError(null)
    try {
      const r = await verifyAnswer(current.id, key)
      revealRef.current = true
      recordAnswer(session.id, current, { ...r, selectedKey: key }, elapsed())
    } catch (err) {
      setError(err)
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  const select = (key) => {
    setSelected(key)
    if (instant) submit(key)
  }
  const next = () => (over ? finish() : go(target))

  const onKey = useRef()
  onKey.current = (e) => {
    if (!shortcuts || dialog || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.repeat) return
    if (e.target.closest?.('[data-scroll], textarea, input')) return
    const k = e.key.toLowerCase()
    const n = '1234'.includes(k) ? Number(k) - 1 : 'abcd'.indexOf(k)
    const focused = e.target.closest?.('button[data-key]')?.dataset.key
    if (k.length === 1 && n >= 0 && !answer && !busy) {
      select(current.options[n].key)
      if (focused) document.querySelector(`button[data-key="${current.options[n].key}"]`).focus()
    } else if (k === 'enter' && (focused || !e.target.closest?.('button, a'))) {
      e.preventDefault()
      if (answer) next()
      else if (focused && focused !== selected) select(focused)
      else submit(selected)
    } else if (k === 'arrowright' && answer) next()
    else if (k === 'arrowleft' && index > 0 && !mode.lives) go(index - 1)
  }
  useEffect(() => {
    const handler = (e) => onKey.current(e)
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  return (
    <div className="mx-auto max-w-2xl pb-24">
      <div className="mb-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <button type="button" className="btn-ghost -ml-3" onClick={() => setDialog('exit')}>
            <Icon name="x" />
            離開
          </button>
          <div className="muted flex items-center gap-3 text-sm tabular-nums">
            {mode.lives ? (
              <span className="flex items-center gap-1">
                {Array.from({ length: mode.lives }, (_, i) => (
                  <span key={i} aria-hidden="true" className={`h-2.5 w-2.5 rounded-full max-[359px]:hidden ${i < t.wrong ? 'bg-red-600' : 'bg-stone-300 dark:bg-stone-700'}`} />
                ))}
                <span className="ml-1">
                  錯 {t.wrong}/{mode.lives}
                </span>
              </span>
            ) : (
              <span className="flex items-center gap-1">
                <Icon name="clock" className="h-4 w-4" />
                <span className="sr-only">用時</span>
                {formatDuration(elapsed())}
              </span>
            )}
            {mode.lives ? (
              <span className="whitespace-nowrap px-2 font-semibold text-stone-900 dark:text-stone-100">
                {index + 1} / {questions.length}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setDialog('grid')}
                className="flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-lg px-2 font-semibold text-stone-900 hover:bg-stone-200/60 dark:text-stone-100 dark:hover:bg-stone-800"
              >
                <Icon name="grid" className="h-4 w-4" />
                {index + 1} / {questions.length}
                <span className="sr-only">，開啟題號</span>
              </button>
            )}
          </div>
        </div>
        <Bar value={(t.answered / questions.length) * 100} label="作答進度" />
      </div>

      <h1 className="sr-only">{sessionLabel(session)}</h1>
      <p className="sr-only" aria-live="polite">
        第 {index + 1} 題，共 {questions.length} 題
      </p>
      <QuestionCard question={current} selectedKey={answer?.selectedKey ?? selected} answer={answer} onSelect={select} disabled={busy} />

      {shortcuts && <p className="muted mt-4 hidden text-center text-xs md:block">鍵盤：1–4 或 A–D 選擇，Enter 確認或下一題</p>}

      <div ref={barRef} data-quiz-bar className="fixed inset-x-0 bottom-0 z-20 border-t border-stone-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-stone-800 dark:bg-stone-950/95">
        <div role="status">
          {failed && <p className="bg-amber-100 p-2 text-center text-sm font-medium text-amber-900 dark:bg-amber-950 dark:text-amber-200">已錯滿 {mode.lives} 題，挑戰結束。</p>}
        </div>
        {error && (
          <div className="bg-red-50 p-2 text-center text-sm text-red-800 dark:bg-red-950 dark:text-red-200" role="alert">
            {error.message}
            {error.status === 404 && (
              <button type="button" className="ml-2 underline" onClick={() => (index < questions.length - 1 ? go(index + 1) : finish())}>
                跳過此題
              </button>
            )}
          </div>
        )}
        <div className="mx-auto flex max-w-2xl flex-wrap gap-2 px-4 py-3">
          {!mode.lives && (
            <button type="button" className="btn-secondary px-3" disabled={index === 0 || busy} onClick={() => go(index - 1)} aria-label="上一題">
              <Icon name="left" />
            </button>
          )}
          {answer ? (
            <>
              {!over && target < index && (
                <button type="button" className="btn-ghost" onClick={finish}>
                  看結果
                </button>
              )}
              <button type="button" className="btn-primary flex-1" onClick={next}>
                {over ? '查看結果' : target < index ? `前往未答題（${left}）` : '下一題'}
              </button>
            </>
          ) : (
            <>
              {!mode.lives && index < questions.length - 1 && (
                <button type="button" className="btn-ghost" disabled={busy} onClick={() => go(index + 1)}>
                  跳過
                </button>
              )}
              {!mode.lives && index === questions.length - 1 && t.answered > 0 && (
                <button type="button" className="btn-ghost" disabled={busy} onClick={finish}>
                  看結果
                </button>
              )}
              <button
                type="button"
                className="btn-primary flex-1 aria-disabled:opacity-50"
                disabled={!selected}
                aria-disabled={busy}
                onClick={() => submit(selected)}
              >
                {busy ? '核對中…' : selected ? '確認答案' : '請選擇答案'}
              </button>
            </>
          )}
        </div>
      </div>

      <Dialog open={dialog === 'grid'} title="題號" onClose={() => setDialog(null)}>
        <p className="muted flex flex-wrap gap-x-3 text-sm">
          <span className="flex items-center gap-1"><Icon name="check" className="h-4 w-4" />答對 {t.correct}</span>
          <span className="flex items-center gap-1"><Icon name="x" className="h-4 w-4" />答錯 {t.wrong}</span>
          <span>未答 {left}</span>
        </p>
        <div className="mt-3 grid min-h-0 grid-cols-[repeat(auto-fill,minmax(3.25rem,1fr))] gap-2 overflow-y-auto p-1">
          {questions.map((q, i) => {
            const a = answers[q.id]
            return (
              <button
                key={q.id}
                type="button"
                aria-current={i === index ? 'step' : undefined}
                data-autofocus={i === index ? '' : undefined}
                aria-label={`第 ${i + 1} 題，${a ? (a.correct ? '答對' : '答錯') : '未答'}`}
                onClick={() => {
                  go(i)
                  setDialog(null)
                }}
                className={`flex h-11 items-center justify-center gap-0.5 rounded-lg border-[3px] text-sm font-medium tabular-nums ${i === index ? 'border-stone-900 font-bold dark:border-white' : 'border-transparent'} ${
                  a ? (a.correct ? 'bg-emerald-700 text-white' : 'bg-red-700 text-white') : 'bg-stone-100 dark:bg-stone-800'
                }`}
              >
                {i + 1}
                {a && <Icon name={a.correct ? 'check' : 'x'} className="h-3.5 w-3.5" />}
              </button>
            )
          })}
        </div>
        <div className="mt-4 flex shrink-0 flex-wrap justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={() => setDialog(null)}>
            關閉
          </button>
          {t.answered > 0 && (
            <button type="button" className="btn-primary" onClick={finish}>
              結束並看結果
            </button>
          )}
        </div>
      </Dialog>

      {mode.lives ? (
        <Confirm open={dialog === 'exit'} title="結束挑戰？" confirmLabel="結束挑戰" onConfirm={finish} onClose={() => setDialog(null)}>
          中途離開會結束這次挑戰。已作答的紀錄會保留。
        </Confirm>
      ) : (
        <Dialog open={dialog === 'exit'} title="要離開嗎？" onClose={() => setDialog(null)}>
          <p className="muted">
            已作答 {t.answered} / {questions.length} 題。
          </p>
          <div className="mt-5 flex flex-col gap-2">
            {t.answered > 0 && (
              <>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => onLeave('/', () => updateSession({ elapsedMs: elapsed() }))}
                >
                  稍後繼續
                </button>
                <button type="button" className="btn-secondary" onClick={finish}>
                  結束並看結果
                </button>
              </>
            )}
            {t.answered === 0 && (
              <button
                type="button"
                className="btn-primary"
                onClick={() => onLeave(mode.exit(session), discardSession)}
              >
                離開
              </button>
            )}
            <button type="button" className="btn-ghost" onClick={() => setDialog(null)}>
              繼續作答
            </button>
          </div>
        </Dialog>
      )}
    </div>
  )
}
