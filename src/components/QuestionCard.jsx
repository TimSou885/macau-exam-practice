import { useId } from 'react'
import { LAW_TOPICS, categoryName } from '../data'
import { topicOf } from '../lib/pick'
import { toggleBookmark, useStore } from '../lib/store'
import Icon from './Icon'
import QuestionBody from './QuestionBody'
import QuestionTools from './QuestionTools'

const OPTION_STYLES = {
  idle: 'border-stone-200 bg-white hover:border-primary-400 hover:bg-primary-50/50 dark:border-stone-700 dark:bg-stone-900 dark:hover:border-primary-500 dark:hover:bg-stone-800',
  selected: 'border-primary-600 bg-primary-50 dark:border-primary-400 dark:bg-primary-900/40',
  correct: 'border-emerald-600 bg-emerald-50 dark:border-emerald-500 dark:bg-emerald-950/50',
  wrong: 'border-red-600 bg-red-50 dark:border-red-500 dark:bg-red-950/50',
  dim: 'border-stone-200 text-stone-600 dark:border-stone-800 dark:text-stone-400',
}
const KEY_STYLES = {
  idle: 'border-stone-300 text-stone-600 dark:border-stone-600 dark:text-stone-300',
  selected: 'border-primary-600 bg-primary-600 text-white',
  correct: 'border-emerald-700 bg-emerald-700 text-white',
  wrong: 'border-red-700 bg-red-700 text-white',
  dim: 'border-stone-300 text-stone-600 dark:border-stone-600 dark:text-stone-300',
}

function optionState(key, selectedKey, answer) {
  if (!answer) return key === selectedKey ? 'selected' : 'idle'
  if (key === answer.correctKey) return 'correct'
  return key === selectedKey ? 'wrong' : 'dim'
}

function sourceTag(q) {
  const topic = topicOf(q.id)
  if (topic === 'past') return '歷屆回憶'
  if (q.category === 'law') return LAW_TOPICS[topic]
  return null
}

export default function QuestionCard({ question, selectedKey, answer, onSelect, disabled, showVerdict = true, hideBookmark = false }) {
  const stemId = useId()
  const locked = Boolean(answer) || !onSelect
  const Option = locked ? 'div' : 'button'
  const saved = useStore((s) => s.bookmarks.includes(question.id))
  const tag = sourceTag(question)
  const correct = answer && selectedKey === answer.correctKey

  return (
    <article className="card" data-question-id={question.id}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          <span className="tag bg-primary-50 text-primary-800 dark:bg-primary-900/60 dark:text-primary-200">
            {categoryName(question.category, question.examType)}
          </span>
          {tag && <span className="tag">{tag}</span>}
        </div>
        {!hideBookmark && (
          <button
            type="button"
            onClick={() => toggleBookmark(question.id, answer)}
            aria-pressed={saved}
            aria-label="收藏此題"
            title={saved ? '取消收藏' : '收藏此題'}
            className={`-my-2 -mr-2 flex h-11 w-11 items-center justify-center rounded-full hover:bg-stone-100 dark:hover:bg-stone-800 ${
              saved ? 'text-amber-600 dark:text-amber-400' : 'text-stone-500 dark:text-stone-400'
            }`}
          >
            <Icon name="bookmark" filled={saved} />
          </button>
        )}
      </div>

      <div id={stemId} tabIndex={-1} data-stem>
        <QuestionBody text={question.question} />
      </div>

      <div className="mt-5 flex flex-col gap-2.5" role={locked ? 'list' : 'group'} aria-labelledby={stemId}>
        {question.options.map((opt) => {
          const st = optionState(opt.key, selectedKey, answer)
          return (
            <Option
              key={opt.key}
              {...(locked
                ? { role: 'listitem' }
                : { type: 'button', 'aria-pressed': opt.key === selectedKey, 'aria-disabled': disabled, onClick: () => !disabled && onSelect(opt.key) })}
              data-key={opt.key}
              className={`flex min-h-[52px] w-full flex-wrap items-center gap-3 rounded-xl border-2 px-[min(0.75rem,12px)] py-2.5 text-left transition ${OPTION_STYLES[st]}`}
            >
              <span className={`flex h-[min(2rem,40px)] w-[min(2rem,40px)] shrink-0 items-center justify-center rounded-lg border text-sm font-semibold ${KEY_STYLES[st]}`}>
                {opt.key}
              </span>
              <span className="min-w-[6rem] flex-1 break-words leading-snug">{opt.text}</span>
              {st === 'correct' && (
                <span className="flex items-center gap-1 text-sm font-medium text-emerald-800 dark:text-emerald-300">
                  <Icon name="check" />
                  <span className="sr-only sm:not-sr-only">正確答案</span>
                </span>
              )}
              {st === 'wrong' && (
                <span className="flex items-center gap-1 text-sm font-medium text-red-800 dark:text-red-300">
                  <Icon name="x" />
                  <span className="sr-only sm:not-sr-only">你的選擇</span>
                </span>
              )}
            </Option>
          )
        })}
      </div>

      <div aria-live="polite">
        {answer && (
          <div
            className={`mt-5 rounded-xl border-l-4 p-4 ${
              !showVerdict
                ? 'border-stone-400 bg-stone-100 dark:bg-stone-800'
                : correct
                  ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40'
                  : 'border-red-600 bg-red-50 dark:bg-red-950/40'
            }`}
          >
            <p className="font-semibold">
              {!showVerdict ? `答案 ${answer.correctKey}` : correct ? '答對了' : `答錯了，正確答案是 ${answer.correctKey}`}
            </p>
            {answer.explanation && <p className="mt-1.5 whitespace-pre-line break-words leading-7 text-stone-800 dark:text-stone-200">{answer.explanation}</p>}
          </div>
        )}
      </div>
      {answer && <QuestionTools key={question.id} id={question.id} answer={answer} />}
    </article>
  )
}
