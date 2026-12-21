import { QUESTION_BANK, questionsForCategory } from './bank'
import { hashString, mulberry32, pickOne, shuffleInPlace } from './rng'
import type { Question } from './types'

function unusedPool(used: Set<string>, difficulty?: number): Question[] {
  return QUESTION_BANK.questions.filter((question) => {
    if (used.has(question.id)) return false
    if (difficulty !== undefined && question.difficulty !== difficulty) return false
    return true
  })
}

export function buildDailyLadder(dateKey: string): Question[] {
  const rng = mulberry32(hashString(`99percent-daily-v1-${dateKey}`))
  const used = new Set<string>()
  const ladder: Question[] = []

  for (let tier = 1; tier <= 12; tier += 1) {
    let pool = unusedPool(used, tier)
    if (pool.length === 0) pool = unusedPool(used)
    const pick = pickOne(pool, rng)
    used.add(pick.id)
    ladder.push(pick)
  }

  return ladder
}

export function dailySwapReserve(dateKey: string, ladder: Question[]): Question[] {
  const used = new Set(ladder.map((question) => question.id))
  const rng = mulberry32(hashString(`99percent-daily-swap-v1-${dateKey}`))
  return shuffleInPlace(
    QUESTION_BANK.questions.filter((question) => !used.has(question.id)),
    rng,
  )
}

export function buildCategoryDaily(categoryId: string, dateKey: string): Question[] {
  const pool = questionsForCategory(categoryId)
  const rng = mulberry32(hashString(`99percent-category-v1-${categoryId}-${dateKey}`))
  const shuffled = shuffleInPlace([...pool], rng)
  const sorted = [...shuffled].sort((a, b) => a.difficulty - b.difficulty || a.id.localeCompare(b.id))

  if (sorted.length <= 5) return sorted

  const picks: Question[] = []
  const used = new Set<string>()
  const targets = [0.1, 0.3, 0.5, 0.7, 0.9]

  for (const target of targets) {
    const index = Math.min(sorted.length - 1, Math.floor(target * (sorted.length - 1)))
    let chosen = sorted[index]
    if (used.has(chosen.id)) {
      const fallback = sorted.find((question) => !used.has(question.id))
      if (!fallback) break
      chosen = fallback
    }
    used.add(chosen.id)
    picks.push(chosen)
  }

  return picks.sort((a, b) => a.difficulty - b.difficulty || a.id.localeCompare(b.id))
}

export function categorySwapReserve(categoryId: string, dateKey: string, run: Question[]): Question[] {
  const used = new Set(run.map((question) => question.id))
  const rng = mulberry32(hashString(`99percent-category-swap-v1-${categoryId}-${dateKey}`))
  return shuffleInPlace(
    questionsForCategory(categoryId).filter((question) => !used.has(question.id)),
    rng,
  )
}

export function buildEndlessLadder(seed = Date.now()): { questions: Question[]; reserve: Question[] } {
  const rng = mulberry32(hashString(`99percent-endless-${seed}`))
  const shuffled = shuffleInPlace([...QUESTION_BANK.questions], rng)
  const byDifficulty = new Map<number, Question[]>()
  for (const question of shuffled) {
    const list = byDifficulty.get(question.difficulty) ?? []
    list.push(question)
    byDifficulty.set(question.difficulty, list)
  }

  const questions: Question[] = []
  const used = new Set<string>()
  for (let i = 0; i < 24; i += 1) {
    const tier = Math.min(12, 1 + Math.floor(i / 2))
    const pool = (byDifficulty.get(tier) ?? []).filter((question) => !used.has(question.id))
    const fallback = shuffled.filter((question) => !used.has(question.id))
    const pick = pool[0] ?? fallback[0]
    if (!pick) break
    used.add(pick.id)
    questions.push(pick)
  }

  return {
    questions,
    reserve: shuffled.filter((question) => !used.has(question.id)),
  }
}

export function takeSwapQuestion(
  reserve: Question[],
  current: Question,
  usedIds: Set<string>,
): { next: Question | null; reserve: Question[] } {
  const sameTier = reserve.filter(
    (question) => question.difficulty === current.difficulty && !usedIds.has(question.id),
  )
  const fallback = reserve.filter((question) => !usedIds.has(question.id))
  const next = sameTier[0] ?? fallback[0] ?? null
  if (!next) return { next: null, reserve }
  return {
    next,
    reserve: reserve.filter((question) => question.id !== next.id),
  }
}
