// Stops a deploy when the D1 question bank is out of step with question-banks/.
// Usage: node scripts/check-remote-bank.mjs [--local]
import { execFileSync } from 'node:child_process'
import { getAllQuestionsForSeed } from '../question-banks/index.js'

const target = process.argv.includes('--local') ? '--local' : '--remote'
const questions = getAllQuestionsForSeed()
const size = questions.reduce((n, q) => n + [...q.question].length + [...q.explanation].length, 0)
const sql = 'SELECT COUNT(*) AS total, SUM(length(question) + length(explanation)) AS size FROM questions'
const out = execFileSync('npx', ['wrangler', 'd1', 'execute', 'macau-exam-practice', target, '--json', '--command', sql], { encoding: 'utf8' })
const row = JSON.parse(out)[0].results[0]
if (row.total !== questions.length || row.size !== size) {
  console.error(`D1 (${row.total} questions) does not match question-banks/ (${questions.length}). Run npm run db:seed:${target.slice(2)} first.`)
  process.exit(1)
}
console.log(`OK: D1 holds all ${row.total} questions`)
