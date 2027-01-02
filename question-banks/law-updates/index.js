// Corrections to the 2019-2020 official law items, checked against the law in force on 2027-01-03.
import * as basic from './basic.js'
import * as staff from './staff.js'
import * as personnel from './personnel.js'

const updates = { ...basic.updates, ...staff.updates, ...personnel.updates }
const PREFIX = '430-law-official-'

export function applyLawUpdates(list) {
  const known = new Set(list.map((q) => q.id.slice(PREFIX.length)))
  for (const key of Object.keys(updates)) if (!known.has(key)) throw new Error(`law update for unknown item ${key}`)
  return list.flatMap((q) => {
    const u = updates[q.id.slice(PREFIX.length)]
    if (!u) return [q]
    if (u.retire) return []
    return [{
      ...q,
      question: u.question ?? q.question,
      options: u.options ? u.options.map((text, i) => ({ key: 'ABCD'[i], text })) : q.options,
      correctKey: u.correctKey ?? q.correctKey,
      explanation: u.explanation ?? q.explanation,
    }]
  })
}
