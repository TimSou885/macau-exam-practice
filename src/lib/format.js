export function formatDuration(ms) {
  const total = Math.max(0, Math.round(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = String(total % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

export function formatDay(time) {
  const d = new Date(time)
  return `${d.getMonth() + 1}月${d.getDate()}日`
}

export const weekday = (time) => `週${'日一二三四五六'[new Date(time).getDay()]}`
