import { useState } from 'react'
import { categoryName } from '../data'
import { questionSummary } from '../lib/questionText'
import Icon from './Icon'
import QuestionCard from './QuestionCard'

export default function ReviewItem({ question, answer, selectedKey, status, children, onOpen }) {
  const [open, setOpen] = useState(false)
  return (
    <li className="overflow-hidden rounded-2xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          if (!open) onOpen?.()
          setOpen(!open)
        }}
        className="flex w-full items-center gap-3 p-4 text-left hover:bg-stone-50 dark:hover:bg-stone-800/50"
      >
        {status}
        <span className="min-w-0 flex-1">
          <span className="muted block text-xs">{categoryName(question.category, question.examType)}</span>
          <span className="line-clamp-2 break-words">{questionSummary(question.question)}</span>
        </span>
        <Icon name="down" className={`muted h-5 w-5 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="border-t border-stone-200 p-2 dark:border-stone-800 sm:p-3 [&>article]:border-0 [&>article]:shadow-none">
          <QuestionCard question={question} selectedKey={selectedKey} answer={answer} disabled showVerdict={Boolean(selectedKey)} />
          {children}
        </div>
      )}
    </li>
  )
}
