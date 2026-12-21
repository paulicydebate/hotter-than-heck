import { rotateCategory } from './categoryRotation.ts'
import { dailyQuestions, QUESTION_BANK, questionsForCategory } from './bank.ts'
import { hashString, mulberry32, shuffleInPlace } from './rng.ts'
import type { Question } from './types'

export function dailyEligible(q: Question) {
  const level = q.difficulty
  if (level <= 3)
    return (
      q.dailyPool === 'starter' &&
      q.accessibility === 'universal' &&
      !!QUESTION_BANK.starterCategoryIds?.includes(q.categoryId)
    )
  if (q.dailyPool === 'specialist')
    return level >= 10 && q.dailySpecialist === true && q.accessibility === 'specialist'
  return (
    q.dailyPool === 'general' &&
    (q.accessibility === 'universal' ||
      q.accessibility === 'broad' ||
      (level >= 8 && q.accessibility === 'moderate'))
  )
}

function compatible(q: Question, ladder: Question[], slot: number) {
  const domain = q.categoryPath[0]
  const others = ladder.filter((_, i) => i !== slot)
  const domains = others.map((x) => x.categoryPath[0])
  return (
    !(q.dailyPool === 'specialist' && others.some((x) => x.dailyPool === 'specialist')) &&
    !others.some((x) => x.categoryId === q.categoryId) &&
    domains.filter((x) => x === domain).length < 2 &&
    ladder[slot - 1]?.categoryPath[0] !== domain &&
    ladder[slot + 1]?.categoryPath[0] !== domain &&
    new Set([...domains, domain]).size + 11 - others.length >= 8
  )
}

export function buildDailyLadder(dateKey: string, last = new Map<string, number>()): Question[] {
  const rng = mulberry32(hashString('daily-v2-' + dateKey))
  const today = Math.floor(Date.parse(dateKey) / 86400000)
  const pools = Array.from({ length: 12 }, () => [] as Question[])
  // Only one slot may invite a specialist, and only on a third of dates.
  const special = rng() < 1 / 3 ? 10 + Math.floor(rng() * 3) : 0
  for (const q of dailyQuestions)
    if (dailyEligible(q) && (q.dailyPool !== 'specialist' || special === q.difficulty))
      pools[q.difficulty - 1].push(q)
  const age = (q: Question) => today - (last.get(q.id) ?? -Infinity)
  for (const pool of pools) shuffleInPlace(pool, rng).sort((a, b) => age(b) - age(a))
  // Try a strict cooldown first, then prefer the least recently used eligible item.
  for (const cooldown of [180, 0]) {
    const ladder: Question[] = []
    let budget = 2500
    function fill(): boolean {
      const slot = ladder.length
      if (slot === 12) return true
      if (--budget < 0) return false
      const tried = new Set<string>()
      for (const q of pools[slot]) {
        if (budget < 0 || age(q) < cooldown) break
        if (tried.has(q.categoryId + ':' + q.dailyPool) || !compatible(q, ladder, slot)) continue
        tried.add(q.categoryId + ':' + q.dailyPool)
        ladder.push(q)
        if (fill()) return true
        ladder.pop()
      }
      return false
    }
    if (fill()) return ladder
  }
  throw new RangeError('Daily pool needs more eligible topics')
}

export function dailyReplacement(date: string, ladder: Question[], slot: number) {
  // A swap can always get the player out of a specialist topic.
  const pool = dailyQuestions.filter(
    (q) =>
      q.difficulty === slot + 1 &&
      q.dailyPool !== 'specialist' &&
      q.id !== ladder[slot].id &&
      dailyEligible(q) &&
      compatible(q, ladder, slot),
  )
  return shuffleInPlace(pool, mulberry32(hashString('daily-swap-v3-' + date + '-' + slot)))
}

export function dailySwapReserve(dateKey: string, ladder: Question[]): Question[] {
  const used = new Set(ladder.map((question) => question.id))
  const rng = mulberry32(hashString(`99percent-daily-swap-v1-${dateKey}`))
  return shuffleInPlace(
    QUESTION_BANK.questions.filter(
      (question) => !used.has(question.id) && question.dailyPool !== 'specialist',
    ),
    rng,
  )
}

export function buildCategoryDaily(categoryId: string, dateKey: string): Question[] {
  return rotateCategory(questionsForCategory(categoryId), categoryId, dateKey)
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
  const shuffled = shuffleInPlace(
    QUESTION_BANK.questions.filter((q) => q.dailyPool !== 'specialist'),
    rng,
  )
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
