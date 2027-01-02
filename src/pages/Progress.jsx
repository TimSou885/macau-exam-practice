import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bar, Confirm, Empty, PageHeader, Stat, Toggle } from '../components/ui'
import { EXAM_LIST, EXAM_TYPES } from '../data'
import { useCatalog } from '../hooks/useLoad'
import { formatDay, formatDuration, weekday } from '../lib/format'
import { dayKey, lastDays, percent, streak } from '../lib/progress'
import { MODES, RECENT_RESULTS, sessionLabel } from '../lib/session'
import { exportBackup, getState, importBackup, parseBackup, resetProgress, updateSettings, useStore } from '../lib/store'

const THEMES = [
  ['system', '跟隨系統'],
  ['light', '淺色'],
  ['dark', '深色'],
]

function Backup() {
  const input = useRef(null)
  const [message, setMessage] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [pending, setPending] = useState(null)
  const apply = (data) => {
    importBackup(data)
    setMessage('已匯入備份。')
  }

  const download = () => {
    const url = URL.createObjectURL(new Blob([exportBackup()], { type: 'application/json' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: `macau430-${dayKey(Date.now())}.json` })
    a.click()
    URL.revokeObjectURL(url)
    setMessage('已匯出備份檔。')
  }
  const upload = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    try {
      const data = parseBackup(await file.text())
      const s = getState()
      if (s.stats.totalAnswered || s.wrongAnswers.length || s.bookmarks.length) setPending(data)
      else apply(data)
    } catch (err) {
      setMessage(err.message)
    }
  }

  return (
    <section className="card">
      <h2 className="h2">資料備份</h2>
      <p className="muted mt-1 text-sm">紀錄只存在這個瀏覽器。換裝置前先匯出，再到新裝置匯入。匯入會取代現有紀錄。</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="btn-secondary" onClick={download}>
          匯出備份
        </button>
        <button type="button" className="btn-secondary" onClick={() => input.current.click()}>
          匯入備份
        </button>
        <input ref={input} type="file" accept="application/json,.json" className="hidden" onChange={upload} aria-label="選擇備份檔" />
        <button type="button" className="btn-ghost text-red-700 dark:text-red-400" onClick={() => setConfirm(true)}>
          清除所有紀錄
        </button>
      </div>
      <p className="mt-2 text-sm" role="status">
        {message}
      </p>
      <Confirm open={Boolean(pending)} title="用備份取代現有紀錄？" confirmLabel="匯入" onConfirm={() => apply(pending)} onClose={() => setPending(null)}>
        現有 {getState().stats.totalAnswered} 題作答紀錄會被備份中的 {pending?.stats.totalAnswered} 題取代，無法復原。
      </Confirm>
      <Confirm
        open={confirm}
        title="清除所有紀錄？"
        confirmLabel="清除"
        onConfirm={() => {
          resetProgress()
          setMessage('已清除所有紀錄。')
        }}
        onClose={() => setConfirm(false)}
      >
        作答紀錄、錯題本、收藏和複習排程都會刪除，無法復原。
      </Confirm>
    </section>
  )
}

export default function Progress() {
  const { stats, history, results, settings } = useStore((s) => s)
  const { data: catalogs } = useCatalog()
  const now = Date.now()
  const week = lastDays(stats.days, now)
  const peak = Math.max(...week.map((d) => d.count), 1)
  const exam = EXAM_TYPES[settings.examType] ?? EXAM_TYPES[430]

  return (
    <div className="space-y-6">
      <PageHeader title="學習進度" />

      {stats.totalAnswered === 0 ? (
        <Empty icon="progress" title="還沒有學習紀錄" to="/exam" cta="開始第一輪練習">
          做完幾題後，這裏會顯示你的作答量和各科正確率。
        </Empty>
      ) : (
        <>
          <section className="card">
            <dl className="grid grid-cols-[repeat(auto-fit,minmax(6rem,1fr))] gap-4">
              <Stat label="累計作答" value={stats.totalAnswered} unit="題" />
              <Stat label="正確率" value={percent(stats.totalCorrect, stats.totalAnswered)} unit="%" />
              <Stat label="連續練習" value={streak(stats.days, now)} unit="天" />
            </dl>
            <h2 className="muted mt-6 text-sm font-medium">最近 7 天作答量</h2>
            <ol className="mt-3 grid grid-cols-7 gap-2">
              {week.map((d, i) => (
                <li key={d.key} className="flex min-w-0 flex-col-reverse items-center gap-1.5 text-xs">
                  <span className="muted">{i === 6 ? '今天' : weekday(d.time)}</span>
                  <div className="flex h-20 w-full max-w-[2.5rem] items-end rounded-md bg-stone-100 dark:bg-stone-800">
                    <div data-bar-fill className="w-full rounded-md bg-primary-600 dark:bg-primary-400" style={{ height: `${(d.count / peak) * 100}%` }} />
                  </div>
                  <span className="text-sm font-semibold tabular-nums">
                    {d.count}
                    <span className="sr-only">題</span>
                  </span>
                </li>
              ))}
            </ol>
          </section>

          <section className="card">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="h2">各科進度</h2>
              <div className="flex gap-2" role="group" aria-label="選擇考試">
                {EXAM_LIST.map((e) => (
                  <button key={e.id} type="button" className="chip" aria-pressed={e.id === exam.id} onClick={() => updateSettings({ examType: e.id })}>
                    {e.id}
                  </button>
                ))}
              </div>
            </div>
            <ul className="space-y-4">
              {exam.categories.map((c) => {
                const stat = stats.byCategory[exam.id]?.[c.id]
                const ids = catalogs?.[exam.id][c.id] ?? []
                const done = ids.filter((id) => history[id]).length
                return (
                  <li key={c.id}>
                    <div className="mb-1 flex flex-wrap items-center justify-between gap-x-2 text-sm">
                      <Link to={`/practice/${exam.id}?category=${c.id}`} className="link inline-flex min-h-[32px] items-center">
                        {c.name}
                      </Link>
                      <span className="muted tabular-nums">
                        {catalogs && `已做 ${done}/${ids.length} · `}
                        {stat ? `正確率 ${percent(stat.correct, stat.answered)}%` : '未有紀錄'}
                      </span>
                    </div>
                    <Bar value={percent(done, ids.length)} label={`${c.name}已做比例`} />
                  </li>
                )
              })}
            </ul>
          </section>
        </>
      )}

      {results.length > 0 && (
        <section className="card">
          <h2 className="h2 mb-2">最近紀錄</h2>
          <ul className="divide-y divide-stone-200 dark:divide-stone-800">
            {results.slice(0, RECENT_RESULTS).map((r) => (
              <li key={r.id}>
                <Link to={`${MODES[r.mode].resultPath}?id=${r.id}`} className="flex items-center justify-between gap-3 py-3 hover:opacity-80">
                  <span>
                    <span className="block font-medium">{sessionLabel(r)}</span>
                    <span className="muted text-sm">
                      {formatDay(r.finishedAt)} · {formatDuration(r.elapsedMs)}
                    </span>
                  </span>
                  <span className="text-right tabular-nums">
                    <span className="block font-semibold">{percent(r.correct, r.answered)} 分</span>
                    <span className="muted text-sm">
                      {r.correct}/{r.answered}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card">
        <h2 className="h2 mb-3">設定</h2>
        <fieldset>
          <legend className="mb-2 font-medium">外觀</legend>
          <div className="flex flex-wrap gap-2">
            {THEMES.map(([id, label]) => (
              <button key={id} type="button" className="chip" aria-pressed={settings.theme === id} onClick={() => updateSettings({ theme: id })}>
                {label}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="mt-3 divide-y divide-stone-200 dark:divide-stone-800">
          <Toggle label="選後即核對" hint="點選選項後立即顯示答案" checked={settings.instant} onChange={(instant) => updateSettings({ instant })} />
          <Toggle label="鍵盤快捷鍵" hint="1–4 或 A–D 選擇，Enter 確認，方向鍵切換題目" checked={settings.shortcuts} onChange={(shortcuts) => updateSettings({ shortcuts })} />
          <Toggle label="答對後移出錯題本" hint="題目仍會留在間隔複習排程" checked={settings.autoRemove} onChange={(autoRemove) => updateSettings({ autoRemove })} />
        </div>
      </section>

      <Backup />
    </div>
  )
}
