import { useCallback, useEffect, useState } from 'react'
import { fetchCatalog } from '../api/questions'
import { forgetQuestions, getState, pruneAnswers } from '../lib/store'

/** Runs `load` whenever `key` changes. */
export function useLoad(key, load) {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState({ key: null, data: null, error: null })
  const runKey = `${key}#${attempt}`

  useEffect(() => {
    let cancelled = false
    load().then(
      (data) => !cancelled && setState({ key: runKey, data, error: null }),
      (error) => !cancelled && setState({ key: runKey, data: null, error }),
    )
    return () => {
      cancelled = true
    }
  }, [runKey])

  const retry = useCallback(() => setAttempt((a) => a + 1), [])
  const loading = state.key !== runKey
  return { data: loading ? null : state.data, error: loading ? null : state.error, loading, retry }
}

async function loadCatalog() {
  const catalog = await fetchCatalog()
  const known = new Set(Object.values(catalog).flatMap((c) => Object.values(c).flat()))
  if (known.size) {
    const s = getState()
    const used = new Set([...s.wrongAnswers, ...s.bookmarks, ...Object.keys(s.reviewSchedule)])
    forgetQuestions([...used].filter((id) => !known.has(id)))
    pruneAnswers()
  }
  return catalog
}

export function useCatalog() {
  return useLoad('catalog', loadCatalog)
}
