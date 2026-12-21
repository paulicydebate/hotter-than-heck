export type Category = {
  id: string
  name: string
  slug: string
  parentId: string | null
  description: string
  accentColor: string
}

export type Question = {
  id: string
  prompt: string
  choices: [string, string, string, string] | string[]
  correctIndex: number
  dailySpecialist?: boolean
  accessibility?: 'universal' | 'broad' | 'moderate' | 'specialist'
  categoryDifficulty?: number
  dailyPool?: 'starter' | 'general' | 'specialist'
  difficulty: number
  categoryId: string
  categoryPath: string[]
  explanation: string
  source: string
}

export type QuestionBank = {
  starterCategoryIds?: string[]
  version: string
  generatedAt: string
  categories: Category[]
  questions: Question[]
}

export type RunMode = 'daily' | 'endless' | 'category'

export type EdgeId = 'corner' | 'double' | 'swap'

export type Phase = 'answering' | 'locked' | 'reveal' | 'ended'

export type AnswerRecord = {
  choices?: string[]
  explanation?: string
  questionId: string
  prompt: string
  difficulty: number
  categoryId: string
  selectedIndex: number | null
  correctIndex: number
  correct: boolean
  timeMs: number
  points: number
  basePoints: number
  speedBonus: number
  tierMultiplier: number
  usedDoubleDip: boolean
  swapped: boolean
}

export type RunState = {
  session?: string
  mode: RunMode
  title: string
  dateKey: string
  categoryId: string | null
  questions: Question[]
  index: number
  phase: Phase
  selectedIndex: number | null
  eliminated: number[]
  edgesUsed: Record<EdgeId, boolean>
  cornerCutActive: boolean
  doubleDipArmed: boolean
  firstMissIndex: number | null
  remainingMs: number
  questionDurationMs: number
  responseMs: number | null
  lastBreakdown: {
    points: number
    base: number
    speedBonus: number
    tierMultiplier: number
    responseMs: number
    correct: boolean
  } | null
  answers: AnswerRecord[]
  score: number
  rungReached: number
  endedReason: null | 'complete' | 'wrong' | 'timeout'
  lastOutcome: null | 'correct' | 'wrong' | 'timeout' | 'dip'
  usedSwapThisQuestion: boolean
  usedDoubleThisQuestion: boolean
  questionStartedAt: number
}

export type DailyResult = {
  dateKey: string
  score: number
  rungReached: number
  completedAll: boolean
  shareText: string
  answers: AnswerRecord[]
  edgesUsed: Record<EdgeId, boolean>
  finishedAt: string
  eloBefore?: number
  eloAfter?: number
}

export type CategoryResult = {
  dateKey: string
  categoryId: string
  score: number
  correctCount: number
  total: number
  finishedAt: string
}

export type BadgeId =
  | 'first-ladder'
  | 'flawless-12'
  | 'no-edges'
  | 'speed-demon'
  | 'streak-3'
  | 'niche-specialist'
  | 'comeback-kid'
  | 'halfway'
  | 'final-boss'
  | 'category-perfect'
  | 'practice-50'
  | 'the-one'
  | 'all-edges'
  | 'centurion'
  | 'archivist'
  | 'daily-devotee'

export type Profile = {
  skin?: string
  version: 1
  displayName: string
  muted: boolean
  bgmMuted: boolean
  stats: {
    dailyStreak: number
    bestStreak: number
    lastDailyDate: string | null
    totalAnswered: number
    totalCorrect: number
    highestRung: number
    xp: number
    elo: number
    endlessAnswered: number
    categoryRunsCompleted: number
    uniqueCategoriesCompleted: string[]
    dailyRunsCompleted: number
  }
  badges: BadgeId[]
  dailyResults: Record<string, DailyResult>
  categoryResults: Record<string, Record<string, CategoryResult>>
  mastery: Record<string, { answered: number; correct: number }>
  activeRun: RunState | null
}

export type RankTier = {
  id: string
  name: string
  minElo: number
}
