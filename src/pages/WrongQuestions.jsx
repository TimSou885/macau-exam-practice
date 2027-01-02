import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { fetchQuestionsByIds, verifyAnswer } from '../api/questions'
import LoadError from '../components/LoadError'
import LoadingBlock from '../components/LoadingBlock'
import ReviewItem from '../components/ReviewItem'
import ReviewTabs from '../components/ReviewTabs'
import SprintPackIntentCard from '../components/SprintPackIntentCard'
import { Confirm, Empty, PageHeader } from '../components/ui'
import { EXAM_TYPES, MAX_ROUND, groupName } from '../data'
import { useLoad } from '../hooks/useLoad'
import { cacheAnswer, clearWrong, forgetQuestions, getState, removeFromList, useStore } from '../lib/store'

const PAGE = 10

export default function WrongQuestions() {
  const [params, setParams] = useSearchParams()
  const saved = params.get('tab') === 'saved'
  return (
    <div className="space-y-6">
      <PageHeader title={saved ? '收藏' : '錯題本'}>
        {saved ? '你標記過的題目，隨時重溫。' : '答錯的題目會自動收進這裏。'}
      </PageHeader>
      <ReviewTabs />
      <Book key={saved ? 'saved' : 'wrong'} saved={saved} category={params.get('category') || 'all'} onCategory={(c) => {
        const next = new URLSearchParams(params)
        if (c === 'all') next.delete('category')
        else next.set('category', c)
        setParams(next, { replace: true })
      }} />
      {!saved && <SprintPackIntentCard />}
    </div>
  )
}

function Book({ saved, category, onCategory }) {
  const field = saved ? 'bookmarks' : 'wrongAnswers'
  const ids = useStore((s) => s[field])
  const answers = useStore((s) => s.answers)
  const autoRemove = useStore((s) => s.settings.autoRemove)
  const [limit, setLimit] = useState(PAGE)
  const [confirm, setConfirm] = useState(false)
  const [failed, setFailed] = useState({})
  const [undo, setUndo] = useState(null)
  const [query, setQuery] = useState('')
  const notes = useStore((s) => s.notes)
  const listRef = useRef(null)
  const undoRef = useRef(null)
  const focusRow = useRef(null)

  useEffect(() => {
    if (undo) undoRef.current?.focus()
  }, [undo])
  useEffect(() => {
    if (focusRow.current === null) return
    listRef.current?.children[focusRow.current]?.querySelector('button')?.focus()
    focusRow.current = null
  }, [limit])

  const { data, error, loading, retry } = useLoad(field, async () => {
    const wanted = [...getState()[field]].reverse()
    const list = await fetchQuestionsByIds(wanted, getState().settings.examType)
    const found = new Set(list.map((q) => q.id))
    forgetQuestions(wanted.filter((id) => !found.has(id)))
    return list
  })

  const undoBar = (
    <div role="status" className={undo ? undefined : "!mt-0"}>
      {undo && (
        <div className="flex items-center justify-between gap-3 rounded-xl bg-stone-800 px-4 py-1 text-sm text-white">
          {saved ? '已取消收藏。' : '已移出錯題本。'}
          <button
            ref={undoRef}
            type="button"
            className="min-h-[44px] px-2 font-semibold underline"
            onClick={() => {
              undo()
              setUndo(null)
            }}
          >
            復原
          </button>
        </div>
      )}
    </div>
  )

  if (!ids.length) {
    return (
      <>
        {undoBar}
        {saved ? (
          <Empty icon="bookmark" title="還沒有收藏題目" to="/exam" cta="去練習">
            作答時按題目右上角的書籤，就能把題目留在這裏。
          </Empty>
        ) : (
          <Empty icon="check" title="錯題本是空的" to="/exam" cta="去練習">
            完成練習後，答錯的題目會自動加入這裏。
          </Empty>
        )}
      </>
    )
  }
  if (loading) return <LoadingBlock />
  if (error) return <LoadError message={error.message} onRetry={retry} />

  const present = new Set(ids)
  const all = data.filter((q) => present.has(q.id))
  const inCategory = category === 'all' ? all : all.filter((q) => q.category === category)
  const term = query.trim().toLowerCase()
  const list = term
    ? inCategory.filter((q) => [q.question, notes[q.id], answers[q.id]?.explanation].join(' ').toLowerCase().includes(term))
    : inCategory
  const counts = EXAM_TYPES[430].categories
    .map((c) => ({ id: c.id, name: groupName(c.id, all), n: all.filter((q) => q.category === c.id).length }))
    .filter((c) => c.n > 0)

  const reveal = (q) => {
    if (getState().answers[q.id]) return
    setFailed((f) => ({ ...f, [q.id]: false }))
    verifyAnswer(q.id, q.options[0].key).then(
      (r) => cacheAnswer(q.id, r),
      () => setFailed((f) => ({ ...f, [q.id]: true })),
    )
  }

  const quiz = new URLSearchParams()
  if (saved) quiz.set('from', 'saved')
  if (category !== 'all') quiz.set('category', category)

  return (
    <>
      {undoBar}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="按科目篩選">
          {[{ id: 'all', name: '全部', n: all.length }, ...counts].map((c) => (
            <button
              key={c.id}
              type="button"
              className="chip"
              aria-pressed={category === c.id}
              onClick={() => {
                onCategory(c.id)
                setLimit(PAGE)
              }}
            >
              {c.name} <span className="tabular-nums opacity-80">{c.n}</span>
            </button>
          ))}
        </div>
        {inCategory.length > 0 && (
          <Link to={`/wrong/quiz?${quiz}`} className="btn-primary w-full sm:w-auto">
            重練 {Math.min(inCategory.length, MAX_ROUND)} 題
          </Link>
        )}
      </div>
      {!saved && <p className="muted text-sm">{autoRemove ? '重練時答對或手動移出的題目會離開錯題本' : '手動移出的題目會離開錯題本'}，但仍會按間隔複習排程再出現。</p>}
      {all.length > PAGE && (
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setLimit(PAGE)
          }}
          placeholder="搜尋題目、解析或筆記"
          aria-label="搜尋題目、解析或筆記"
          className="input w-full"
        />
      )}
      {list.length === 0 && <p className="card muted text-center">{term ? '找不到相符的題目。' : `${groupName(category, all)}沒有題目。`}</p>}
      <ul ref={listRef} className="space-y-2">
        {list.slice(0, limit).map((q) => (
          <ReviewItem key={q.id} question={q} answer={answers[q.id]} selectedKey={answers[q.id]?.selectedKey} onOpen={() => reveal(q)} hideBookmark={saved}>
            {!answers[q.id] && (
              <p className="muted px-4 pb-2 text-sm" role="status">
                {failed[q.id] ? (
                  <button type="button" className="link" onClick={() => reveal(q)}>
                    答案載入失敗，按此重試
                  </button>
                ) : (
                  '載入答案中…'
                )}
              </p>
            )}
            <div className="flex justify-end px-2 pb-1">
              <button type="button" className="btn-ghost" onClick={() => setUndo(() => removeFromList(field, q.id))}>
                {saved ? '取消收藏' : '已掌握，移出錯題本'}
              </button>
            </div>
          </ReviewItem>
        ))}
      </ul>
      {list.length > limit && (
        <button type="button" className="btn-secondary w-full" onClick={() => {
            focusRow.current = limit
            setLimit(limit + PAGE)
          }}>
          顯示更多（尚餘 {list.length - limit} 題）
        </button>
      )}
      {!saved && (
        <div className="text-center">
          <button type="button" className="btn-ghost text-red-700 dark:text-red-400" onClick={() => setConfirm(true)}>
            {category === 'all' ? '清空錯題本' : `清空全部 ${ids.length} 題`}
          </button>
        </div>
      )}
      <Confirm open={confirm} title="清空錯題本？" confirmLabel="清空" onConfirm={() => {
          setUndo(null)
          clearWrong()
          setTimeout(() => document.getElementById('main')?.focus())
        }} onClose={() => setConfirm(false)}>
        這 {ids.length} 道錯題和它們的複習排程會一併刪除，無法復原。
      </Confirm>
    </>
  )
}
