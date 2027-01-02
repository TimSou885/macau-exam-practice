import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import LoadError from '../components/LoadError'
import LoadingBlock from '../components/LoadingBlock'
import { PageHeader } from '../components/ui'
import { CHALLENGE_LIVES, EXAM_LIST, MAX_ROUND } from '../data'
import { useCatalog } from '../hooks/useLoad'
import { poolIds } from '../lib/pick'
import { updateSettings, useStore } from '../lib/store'

const PRESETS = [20, 50, 100]
const MIN = 10

export default function Challenge() {
  const navigate = useNavigate()
  const examType = useStore((s) => s.settings.examType)
  const results = useStore((s) => s.results)
  const { data: catalogs, error, loading, retry } = useCatalog()
  const [preset, setPreset] = useState(50)
  const [custom, setCustom] = useState('')

  const header = <PageHeader title="挑戰模式">各科隨機出題，答錯 {CHALLENGE_LIVES} 題即止。撐到最後一題就算通關。</PageHeader>
  if (loading) return <LoadingBlock />
  if (error) return <LoadError as="h1" message={error.message} onRetry={retry} />

  const max = Math.min(MAX_ROUND, poolIds(catalogs[examType]).length)
  const count = preset ?? Number(custom)
  const valid = Number.isInteger(count) && count >= MIN && count <= max
  const past = results.filter((r) => r.mode === 'challenge' && r.examType === examType)
  const best = past.reduce((m, r) => Math.max(m, r.correct), 0)

  return (
    <form
      className="mx-auto max-w-2xl space-y-6"
      onSubmit={(e) => {
        e.preventDefault()
        if (valid) navigate(`/challenge/${examType}?count=${count}`)
      }}
    >
      {header}
      <section className="card space-y-6">
        <fieldset>
          <legend className="h2 mb-3">考試</legend>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] gap-3">
            {EXAM_LIST.map((e) => (
              <button
                key={e.id}
                type="button"
                aria-pressed={examType === e.id}
                onClick={() => updateSettings({ examType: e.id })}
                className={`rounded-xl border-2 p-4 text-left transition ${
                  examType === e.id ? 'border-primary-600 bg-primary-50 dark:border-primary-400 dark:bg-primary-900/30' : 'border-stone-200 dark:border-stone-700'
                }`}
              >
                <span className="block text-lg font-bold">{e.name}</span>
                <span className="muted block text-sm">{e.level}</span>
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="h2 mb-3">題數</legend>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((n) => (
              <button key={n} type="button" className="chip" aria-pressed={preset === n} onClick={() => setPreset(n)}>
                {n} 題
              </button>
            ))}
            <button type="button" className="chip" aria-pressed={preset === null} onClick={() => setPreset(null)}>
              自訂
            </button>
          </div>
          {preset === null && (
            <div className="mt-3">
              <label htmlFor="custom-count" className="mb-1 block text-sm font-medium">
                自訂題數（{MIN} 至 {max}）
              </label>
              <input
                id="custom-count"
                type="number"
                inputMode="numeric"
                min={MIN}
                max={max}
                autoFocus
                value={custom}
                onChange={(e) => setCustom(e.target.value)}
                aria-invalid={custom !== '' && !valid}
                aria-describedby="custom-hint"
                className="input w-32"
              />
              <p id="custom-hint" aria-live="polite" className="mt-1 min-h-[1.25rem] text-sm text-red-700 dark:text-red-400">
                {custom !== '' && !valid && `請輸入 ${MIN} 至 ${max} 之間的整數。`}
              </p>
            </div>
          )}
        </fieldset>
        <button type="submit" className="btn-primary w-full" disabled={!valid}>
          {valid ? `開始挑戰（${count} 題）` : '開始挑戰'}
        </button>
      </section>
      {past.length > 0 && (
        <p className="muted text-center text-sm">
          近期挑戰 {past.length} 次，通關 {past.filter((r) => r.outcome === 'done').length} 次，單次最多答對 {best} 題。
        </p>
      )}
    </form>
  )
}
