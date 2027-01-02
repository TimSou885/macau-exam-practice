export const OFFICIAL_URL = 'https://concurso-uni.safp.gov.mo/'
export const PASS_SCORE = 50
export const CHALLENGE_LIVES = 5
export const ROUND_SIZES = [10, 20, 30, 50]
export const MAX_ROUND = 200

const CATEGORY_INFO = {
  law: { name: '法例', hint: '憲法、基本法及公共行政法例' },
  reading: { name: '語文理解', hint: '主旨、推論、事實與意見' },
  logic: { name: '邏輯推理', hint: '數列、排列、條件推理、論證' },
  math: { name: '數理運算', hint: '比例、百分率、概率、應用題' },
  chart: { name: '圖表數據', hint: '增長率、比重、加權平均' },
}

export const EXAM_TYPES = {
  430: {
    id: '430',
    name: '430 統考',
    level: '學士學位程度',
    fullName: '學士學位學歷程度綜合能力評估開考',
    description: '對應高級技術員、翻譯員、文案等職程。閉卷選擇題，1 小時 30 分鐘，50 分合格。',
    categories: ['law', 'reading', 'logic', 'math', 'chart'].map((id) => ({ id, ...CATEGORY_INFO[id] })),
  },
  260: {
    id: '260',
    name: '260 統考',
    level: '高中畢業程度',
    fullName: '高中畢業學歷程度綜合能力評估開考',
    description: '對應技術輔導員、車輛查驗員、氣象技術員等職程。閉卷選擇題，1 小時 15 分鐘，50 分合格。',
    categories: [
      { id: 'law', ...CATEGORY_INFO.law },
      { id: 'reading', ...CATEGORY_INFO.reading },
      { id: 'logic', ...CATEGORY_INFO.logic },
      { id: 'math', name: '數學運算', hint: '算術、百分率、比例、應用題' },
      { id: 'chart', name: '行政技能', hint: '公文、文書處理、Excel 公式' },
    ],
  },
}

// Object key order would put 260 first.
export const EXAM_LIST = [EXAM_TYPES[430], EXAM_TYPES[260]]

export function categoryName(category, examType) {
  if (!category || category === 'all') return '全部科目'
  const exam = EXAM_TYPES[examType] ?? EXAM_TYPES[430]
  return exam.categories.find((c) => c.id === category)?.name ?? category
}

/** Label for a category that may mix questions from both exams. */
export function groupName(category, questions) {
  const names = [...new Set(questions.filter((q) => q.category === category).map((q) => categoryName(category, q.examType)))]
  return names.join('／') || categoryName(category)
}

export const LAW_TOPICS = {
  constitution: '憲法',
  basic: '基本法',
  security: '維護國家安全法',
  gov: '政府組織綱要法',
  dept: '政府部門及實體',
  proc: '行政程序法典',
  staff: '工作人員通則',
  career: '職程制度',
  contract: '勞動合同制度',
  perf: '工作表現評核',
}

export const STORAGE_KEYS = {
  wrongAnswers: 'macau-exam-wrong',
  stats: 'macau-exam-stats',
  settings: 'macau-exam-settings',
  reviewSchedule: 'macau-exam-review-schedule',
  sprintPackIntent: 'macau-exam-sprint-pack-intent',
  history: 'macau-exam-history',
  answers: 'macau-exam-answers',
  bookmarks: 'macau-exam-bookmarks',
  session: 'macau-exam-session',
  results: 'macau-exam-results',
  notes: 'macau-exam-notes',
  reported: 'macau-exam-reported',
}

export const REVIEW_INTERVAL_DAYS = [1, 3, 7, 15, 30]
