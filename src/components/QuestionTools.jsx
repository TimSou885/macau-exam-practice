import { useId, useState } from 'react'
import { reportQuestion } from '../api/questions'
import { markReported, saveNote, useStore } from '../lib/store'

export default function QuestionTools({ id, answer }) {
  const note = useStore((s) => s.notes[id] ?? '')
  const reported = useStore((s) => s.reported.includes(id))
  const [draft, setDraft] = useState(null)
  const [status, setStatus] = useState('')
  const fieldId = useId()

  const report = async () => {
    setStatus('sending')
    try {
      await reportQuestion(id)
      markReported(id)
      setStatus('')
    } catch {
      setStatus('failed')
    }
  }

  return (
    <div className="mt-3 text-sm">
      {draft !== null ? (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            saveNote(id, draft, answer)
            setDraft(null)
          }}
        >
          <label htmlFor={fieldId} className="mb-1 block font-medium">
            我的筆記
          </label>
          <p className="muted mb-2 text-xs">儲存後題目會加入收藏。</p>
          <textarea id={fieldId} autoFocus rows={3} maxLength={500} value={draft} onChange={(e) => setDraft(e.target.value)} className="input w-full py-2" />
          <div className="mt-2 flex gap-2">
            <button type="submit" className="btn-secondary">
              儲存筆記
            </button>
            <button type="button" className="btn-ghost" onClick={() => setDraft(null)}>
              取消
            </button>
          </div>
        </form>
      ) : (
        <>
          {note && (
            <div className="mb-2 rounded-xl bg-amber-50 p-3 dark:bg-amber-950/40">
              <p className="font-medium">我的筆記</p>
              <p className="mt-1 whitespace-pre-line break-words">{note}</p>
            </div>
          )}
          <div className="-mx-3 flex flex-wrap items-center justify-between">
            <button type="button" className="btn-ghost text-sm" onClick={() => setDraft(note)}>
              {note ? '編輯筆記' : '加筆記'}
            </button>
            <span role="status" className="muted">
              {reported ? (
                <span className="px-3">已收到回報，謝謝。</span>
              ) : (
                <button type="button" className="btn-ghost text-sm" disabled={status === 'sending'} onClick={report}>
                  {status === 'failed' ? '回報失敗，再試一次' : '這題有錯？'}
                </button>
              )}
            </span>
          </div>
        </>
      )}
    </div>
  )
}
