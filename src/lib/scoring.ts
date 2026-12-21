import type { AnswerRecord, RankTier } from './types'

export { QUESTION_MS, scoreQuestion } from './score'

export const RANK_TIERS: RankTier[] = [
  { id: 'bronze', name: 'Bronze', minXp: 0 },
  { id: 'silver', name: 'Silver', minXp: 4000 },
  { id: 'gold', name: 'Gold', minXp: 12000 },
  { id: 'platinum', name: 'Platinum', minXp: 28000 },
  { id: 'top1', name: 'Top 1%', minXp: 55000 },
  { id: 'the-one', name: 'The One', minXp: 100000 },
]

export function ladderPercentile(rungReached: number, total = 12): number {
  const table = [6, 14, 24, 34, 44, 54, 64, 73, 81, 88, 93, 97, 99]
  const index = Math.max(0, Math.min(total, rungReached))
  return table[index] ?? 99
}

export function rankForXp(xp: number): RankTier {
  let current = RANK_TIERS[0]
  for (const tier of RANK_TIERS) {
    if (xp >= tier.minXp) current = tier
  }
  return current
}

export function nextRank(xp: number): RankTier | null {
  return RANK_TIERS.find((tier) => tier.minXp > xp) ?? null
}

export function updateElo(elo: number, difficulty: number, correct: boolean): number {
  const opponent = 800 + difficulty * 70
  const expected = 1 / (1 + 10 ** ((opponent - elo) / 400))
  const actual = correct ? 1 : 0
  return Math.round(elo + 18 * (actual - expected))
}

export function accuracyPercent(correct: number, answered: number): number {
  if (answered === 0) return 0
  return Math.round((correct / answered) * 100)
}

export function averageAnswerMs(answers: AnswerRecord[]): number {
  if (answers.length === 0) return 0
  return answers.reduce((sum, answer) => sum + answer.timeMs, 0) / answers.length
}
