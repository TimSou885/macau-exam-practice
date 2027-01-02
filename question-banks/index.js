import { applyLawUpdates } from './law-updates/index.js'
import { questions430LawOfficial } from './questions-430-law-official.js'
import { questions430Past } from './questions-430-past.js'
import { questions260Past } from './questions-260-past.js'
import { questionsBasicLawExtra430 } from './questions-basic-law-extra.js'
import { questionsConstitutionExtra430 } from './questions-constitution-extra.js'
import { questionsSecurityExtra } from './questions-security-extra.js'
import { questionsGovExtra430 } from './questions-gov-extra.js'
import { questionsDeptExtra430 } from './questions-dept-extra.js'
import { questionsProcExtra430 } from './questions-proc-extra.js'
import { questionsEstatutoExtra430 } from './questions-estatuto-extra.js'
import { questionsCareerExtra430 } from './questions-career-extra.js'
import { questionsContractExtra430 } from './questions-contract-extra.js'
import { questionsPerfExtra430 } from './questions-perf-extra.js'
import * as math from './generated/math.js'
import * as chart from './generated/chart.js'
import * as logic from './generated/logic.js'
import * as reading from './generated/reading.js'
import { fixedBank } from './lib/build.js'
import lawMore from './generated/law-more.js'
import adminMore from './generated/admin-more.js'
import logic430 from './generated/logic-more-430.js'
import logic260 from './generated/logic-more-260.js'

const extraLaw = (topic, start) =>
  fixedBank({ examType: '430', category: 'law', topics: { [topic]: lawMore[topic] } }).map((q, i) => ({
    ...q,
    id: `law-${topic}-extra-${start + i}`,
  }))

const generated = [math, chart, logic, reading]

const groups = [
  [['260', '430'], [
    ...applyLawUpdates(questions430LawOfficial),
    ...questionsBasicLawExtra430,
    ...questionsConstitutionExtra430,
    ...questionsGovExtra430,
    ...questionsDeptExtra430,
    ...questionsProcExtra430,
    ...questionsEstatutoExtra430,
    ...questionsCareerExtra430,
    ...questionsContractExtra430,
    ...questionsPerfExtra430,
    ...extraLaw('constitution', 101),
  ]],
  [['430'], [...questionsSecurityExtra, ...extraLaw('security', 101), ...questions430Past, ...generated.flatMap((b) => b.questions430), ...fixedBank({ examType: '430', category: 'logic', topics: logic430 })]],
  [['260'], [...questions260Past, ...generated.flatMap((b) => b.questions260), ...fixedBank({ examType: '260', category: 'chart', topics: adminMore }), ...fixedBank({ examType: '260', category: 'logic', topics: logic260 })]],
]

export function getAllQuestionsForSeed() {
  return groups.flatMap(([examTypes, list]) => list.map((q) => ({ ...q, examTypes })))
}
