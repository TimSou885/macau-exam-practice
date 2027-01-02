import { shuffle } from '../utils/shuffle.js'

const TOPIC_ALIAS = { estatuto: 'staff' }

/** Topic encoded in an id, e.g. 430-math-ratio-3 -> ratio, law-gov-extra-2 -> gov. */
export function topicOf(id) {
  const law = id.match(/^430-law-official-([a-z]+)-/) ?? id.match(/^law-([a-z]+)-extra-/)
  if (law) return TOPIC_ALIAS[law[1]] ?? law[1]
  if (id.includes('-past-')) return 'past'
  return id.match(/^\d+-[a-z]+-([a-z]+)-\d+$/)?.[1] ?? 'other'
}

export function poolIds(catalog, category = 'all', topic = null) {
  const ids = category === 'all' ? Object.values(catalog).flat() : (catalog[category] ?? [])
  return topic ? ids.filter((id) => topicOf(id) === topic) : ids
}

function interleave(groups) {
  const out = []
  for (let i = 0; groups.some((g) => i < g.length); i++) {
    for (const g of groups) if (i < g.length) out.push(g[i])
  }
  return out
}

function groupBy(list, keyOf) {
  const map = new Map()
  for (const item of list) {
    const k = keyOf(item)
    if (!map.has(k)) map.set(k, [])
    map.get(k).push(item)
  }
  return [...map.values()]
}

/** Unseen questions first, then least recently seen; topics and categories alternate. */
export function pickIds(catalog, { category = 'all', topic = null, count, history = {} }) {
  const categories = category === 'all' ? Object.keys(catalog) : [category]
  const perCategory = shuffle(categories).map((c) => {
    const ids = poolIds(catalog, c, topic)
    const unseen = shuffle(ids.filter((id) => !history[id]))
    // Law topics differ widely in size, so they keep their natural proportions.
    const fresh = c === 'law' ? unseen : interleave(groupBy(unseen, topicOf))
    const seen = ids.filter((id) => history[id]).sort((a, b) => history[a].at - history[b].at)
    return { fresh, seen }
  })
  const ordered = [...interleave(perCategory.map((c) => c.fresh)), ...interleave(perCategory.map((c) => c.seen))]
  return shuffle(ordered.slice(0, count))
}
