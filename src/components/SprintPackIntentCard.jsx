import { useEffect, useRef, useState } from 'react'
import { STORAGE_KEYS } from '../data'
import { recordIntentEvent } from '../api/intent'

const IMPRESSION_SESSION_KEY = 'macau-exam-sprint-pack-intent-impression'

const EXAM_OPTIONS = [
  { id: '430', label: '430' },
  { id: '260', label: '260' },
  { id: 'other', label: '其他' },
]

const WANTED_OPTIONS = [
  { id: 'explanations', label: '模擬卷解析' },
  { id: 'weak_report', label: '弱項報告' },
  { id: 'checklist', label: '溫習清單' },
]

function loadStoredStatus() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.sprintPackIntent)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (parsed === 'dismissed' || parsed === 'interested') return parsed
    if (parsed && (parsed.status === 'dismissed' || parsed.status === 'interested')) {
      return parsed.status
    }
    return null
  } catch {
    return null
  }
}

function saveStoredStatus(status) {
  try {
    localStorage.setItem(STORAGE_KEYS.sprintPackIntent, JSON.stringify({ status }))
  } catch (e) {
    console.warn('localStorage save failed', e)
  }
}

function markSessionImpression() {
  try {
    if (sessionStorage.getItem(IMPRESSION_SESSION_KEY) === '1') return false
    sessionStorage.setItem(IMPRESSION_SESSION_KEY, '1')
    return true
  } catch {
    return true
  }
}

function PickGroup({ legend, options, value, onChange }) {
  return (
    <fieldset>
      <legend className="text-sm font-medium text-stone-800 dark:text-stone-200">
        {legend}
      </legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((option) => {
          const selected = value === option.id
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(option.id)}
              className={`min-h-[44px] rounded-xl border-2 px-4 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 dark:focus:ring-offset-stone-900 ${
                selected
                  ? 'border-primary-600 bg-primary-50 text-primary-800 dark:border-primary-400 dark:bg-primary-900/40 dark:text-primary-100'
                  : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-50 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700'
              }`}
            >
              {option.label}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

export default function SprintPackIntentCard() {
  const stored = loadStoredStatus()
  const [phase, setPhase] = useState(() => (stored ? 'hidden' : 'offer'))
  const [examPick, setExamPick] = useState(null)
  const [wantedPick, setWantedPick] = useState(null)
  const recordedPicks = useRef({ exam: new Set(), wanted: new Set() })
  const impressionSent = useRef(false)

  useEffect(() => {
    if (phase !== 'offer' || impressionSent.current) return
    impressionSent.current = true
    if (markSessionImpression()) {
      recordIntentEvent('impression')
    }
  }, [phase])

  if (phase === 'hidden') return null

  const handleDismiss = () => {
    saveStoredStatus('dismissed')
    recordIntentEvent('dismiss')
    setPhase('hidden')
  }

  const handleInterested = () => {
    recordIntentEvent('interested')
    setPhase('details')
  }

  const handleExamPick = (id) => {
    setExamPick(id)
    if (!recordedPicks.current.exam.has(id)) {
      recordedPicks.current.exam.add(id)
      recordIntentEvent('exam_pick', id)
    }
  }

  const handleWantedPick = (id) => {
    setWantedPick(id)
    if (!recordedPicks.current.wanted.has(id)) {
      recordedPicks.current.wanted.add(id)
      recordIntentEvent('wanted_pick', id)
    }
  }

  const handleFinish = () => {
    saveStoredStatus('interested')
    setPhase('thanks')
  }

  return (
    <aside
      className="rounded-2xl border-2 border-stone-200 bg-white p-4 sm:p-6 dark:border-stone-700 dark:bg-stone-800/50"
      aria-labelledby="sprint-pack-intent-title"
    >
      {phase === 'offer' && (
        <div className="space-y-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-primary-700 dark:text-primary-400">
              可選意向（不收費）
            </p>
            <h2
              id="sprint-pack-intent-title"
              className="mt-1 text-xl font-bold text-stone-900 dark:text-stone-100"
            >
              考前想做幾份完整模擬卷？
            </h2>
          </div>
          <div className="space-y-2 text-sm leading-relaxed text-stone-600 dark:text-stone-400 sm:text-base">
            <p>Macau430 的分類練習、挑戰模式、錯題本同間隔複習會繼續免費。</p>
            <p>
              我哋考慮推出一份一次性的「考前衝刺包」：3 份限時模擬卷連逐題解析、按你本機錯題整理的弱項報告，同埋考前
              14 日溫習清單。
            </p>
            <p>如果你有興趣，撳一下話我哋知。呢一步唔會收費，亦唔需要留聯絡資料。</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={handleInterested}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-primary-600 px-4 py-3 text-center text-sm font-medium text-white shadow-sm hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 dark:bg-primary-400 dark:text-stone-950 dark:hover:bg-primary-300 sm:text-base"
            >
              有興趣了解（建議價 MOP 68，一次性）
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl border-2 border-stone-300 bg-white px-4 py-3 text-sm font-medium text-stone-700 hover:bg-stone-50 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700 sm:text-base"
            >
              暫時唔需要
            </button>
          </div>
        </div>
      )}

      {phase === 'details' && (
        <div className="space-y-5">
          <div>
            <h2
              id="sprint-pack-intent-title"
              className="text-xl font-bold text-stone-900 dark:text-stone-100"
            >
              多謝你有興趣
            </h2>
            <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
              以下兩題可選，唔填都可以。呢一步唔會收費，亦唔需要留聯絡資料。
            </p>
          </div>
          <PickGroup
            legend="你準備緊邊個考試？"
            options={EXAM_OPTIONS}
            value={examPick}
            onChange={handleExamPick}
          />
          <PickGroup
            legend="你最想要邊樣？"
            options={WANTED_OPTIONS}
            value={wantedPick}
            onChange={handleWantedPick}
          />
          <button
            type="button"
            onClick={handleFinish}
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-primary-600 px-4 py-3 text-base font-medium text-white shadow-sm hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 dark:bg-primary-400 dark:text-stone-950 dark:hover:bg-primary-300"
          >
            完成
          </button>
        </div>
      )}

      {phase === 'thanks' && (
        <div className="space-y-2" role="status">
          <h2
            id="sprint-pack-intent-title"
            className="text-xl font-bold text-stone-900 dark:text-stone-100"
          >
            多謝你話我哋知
          </h2>
          <p className="text-sm leading-relaxed text-stone-600 dark:text-stone-400 sm:text-base">
            呢一步唔會收費，亦唔需要留聯絡資料。如果之後推出「考前衝刺包」，會考慮支援 MPay
            同中銀澳門本地轉帳。分類練習、挑戰模式、錯題本同間隔複習會繼續免費。
          </p>
        </div>
      )}
    </aside>
  )
}
