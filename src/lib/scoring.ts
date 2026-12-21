import type { AnswerRecord } from './types'

export { QUESTION_MS, scoreQuestion } from './score.ts'
export { RANK_TIERS, nextRank, rankForElo } from './ranks.ts'

export function ladderPercentile(rungReached: number, total = 12): number {
  const table = [6, 14, 24, 34, 44, 54, 64, 73, 81, 88, 93, 97, 99]
  const index = Math.max(0, Math.min(total, rungReached))
  return table[index] ?? 99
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

