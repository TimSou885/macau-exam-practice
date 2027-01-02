import { useState } from 'react'
import { dayKey, daysUntil, percent } from '../lib/progress'
import { updateSettings, useStore } from '../lib/store'
import { Bar } from './ui'

const GOALS = [10, 20, 30, 50]

export default function StudyGoal({ done, now }) {
  const { goal, examDate } = useStore((s) => s.settings)
  const [editing, setEditing] = useState(false)
  const left = examDate ? daysUntil(new Date(`${examDate}T00:00`).getTime(), now) : null

  return (
    <div className="mt-5 border-t border-stone-200 pt-4 dark:border-stone-800">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3 text-sm">
        <span className="font-medium tabular-nums">
          今日目標 {Math.min(done, goal)} / {goal}
          {done >= goal && <span className="ml-2 text-primary-700 dark:text-primary-300">已達成</span>}
        </span>
        <span className="flex items-center gap-3">
          {left !== null && left >= 0 && <span className="font-medium">{left === 0 ? '今天考試，祝順利！' : `距離考試 ${left} 天`}</span>}
          <button type="button" className="link min-h-[36px]" aria-expanded={editing} onClick={() => setEditing(!editing)}>
            {editing ? '完成' : '設定目標'}
          </button>
        </span>
      </div>
      <Bar value={Math.min(100, percent(done, goal))} label="今日目標進度" />
      {editing && (
        <div className="mt-4 flex flex-wrap items-end gap-6">
          <fieldset>
            <legend className="mb-2 text-sm font-medium">每日題數</legend>
            <div className="flex flex-wrap gap-2">
              {GOALS.map((n) => (
                <button key={n} type="button" className="chip" aria-pressed={goal === n} onClick={() => updateSettings({ goal: n })}>
                  {n}
                </button>
              ))}
            </div>
          </fieldset>
          <label className="text-sm font-medium">
            <span className="mb-2 block">考試日期</span>
            <input type="date" min={dayKey(now)} value={examDate} onChange={(e) => updateSettings({ examDate: e.target.value })} className="input" />
          </label>
        </div>
      )}
    </div>
  )
}
