const API_BASE = import.meta.env.VITE_API_BASE ?? ''
const CHUNK = 200

async function request(path, body) {
  let response
  try {
    response = await fetch(
      `${API_BASE}${path}`,
      body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
    )
  } catch {
    throw new Error('網絡連線失敗，請檢查網絡後再試。')
  }
  if (!response.ok) {
    const error = new Error(response.status === 404 ? '這道題目已從題庫移除。' : '伺服器暫時未能回應，請稍後再試。')
    error.status = response.status
    throw error
  }
  return response.json()
}

let catalogPromise = null

/** { '430': { law: [ids], ... }, '260': {...} } */
export function fetchCatalog() {
  catalogPromise ??= request('/api/questions/catalog')
    .then((data) => data.exams)
    .catch((err) => {
      catalogPromise = null
      throw err
    })
  return catalogPromise
}

export async function fetchQuestionsByIds(ids, examType) {
  const chunks = []
  for (let i = 0; i < ids.length; i += CHUNK) chunks.push(ids.slice(i, i + CHUNK))
  const pages = await Promise.all(chunks.map((c) => request('/api/questions/by-ids', { ids: c, examType })))
  return pages.flatMap((p) => p.questions)
}

export function verifyAnswer(questionId, selectedKey) {
  return request('/api/questions/verify', { questionId, selectedKey })
}
