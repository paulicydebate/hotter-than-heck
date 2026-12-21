/**
 * Shared speed-weighted scoring for every 99Percent mode.
 *
 * Daily Ladder, Endless, Category Dailies, and the future 1v1 / 1 vs 100
 * modes must all call `scoreQuestion`. Do not fork this formula in UI code.
 *
 * Wrong answers and timeouts score 0.
 *
 * Correct answers:
 *   tierMultiplier = 1 + (tier - 1) * 0.12
 *   base           = round(500 * tierMultiplier)
 *   speedRatio     = remainingMs / durationMs
 *                  = 1 - (responseMs / durationMs)
 *   speedBonus     = round(500 * speedRatio * tierMultiplier)
 *   points         = base + speedBonus
 *
 * Instant tier-1 answers score 1,000. A 1.8s tier-1 answer on a 25s clock
 * scores about 964. Later ladder rungs scale both base and speed bonus.
 */

export const QUESTION_MS = 25_000
export const SCORE_BASE = 500
export const SCORE_SPEED_MAX = 500
export const TIER_STEP = 0.12

export type ScoreInput = {
  correct: boolean
  tier: number
  responseMs: number
  durationMs?: number
}

export type ScoreBreakdown = {
  points: number
  base: number
  speedBonus: number
  tier: number
  tierMultiplier: number
  responseMs: number
  remainingMs: number
  durationMs: number
  speedRatio: number
  correct: boolean
}

export function clampTier(tier: number): number {
  if (!Number.isFinite(tier)) return 1
  return Math.min(12, Math.max(1, Math.round(tier)))
}

export function tierMultiplier(tier: number): number {
  return Math.round((1 + (clampTier(tier) - 1) * TIER_STEP) * 100) / 100
}

export function scoreQuestion(input: ScoreInput): ScoreBreakdown {
  const durationMs = Math.max(1, input.durationMs ?? QUESTION_MS)
  const responseMs = Math.min(durationMs, Math.max(0, input.responseMs))
  const remainingMs = durationMs - responseMs
  const tier = clampTier(input.tier)
  const multiplier = tierMultiplier(tier)
  const speedRatio = remainingMs / durationMs

  if (!input.correct) {
    return {
      points: 0,
      base: 0,
      speedBonus: 0,
      tier,
      tierMultiplier: multiplier,
      responseMs,
      remainingMs,
      durationMs,
      speedRatio,
      correct: false,
    }
  }

  const base = Math.round(SCORE_BASE * multiplier)
  const speedBonus = Math.round(SCORE_SPEED_MAX * speedRatio * multiplier)

  return {
    points: base + speedBonus,
    base,
    speedBonus,
    tier,
    tierMultiplier: multiplier,
    responseMs,
    remainingMs,
    durationMs,
    speedRatio,
    correct: true,
  }
}

export function formatResponseTime(responseMs: number): string {
  const seconds = Math.max(0, responseMs) / 1000
  return `${seconds.toFixed(1)}s`
}

export function formatPoints(points: number, signed = false): string {
  const rounded = Math.round(points)
  const body = Math.abs(rounded).toLocaleString()
  if (!signed) return `${rounded.toLocaleString()} pts`
  if (rounded > 0) return `+${body} pts`
  if (rounded < 0) return `-${body} pts`
  return `+0 pts`
}

export function formatScoreBreakdown(breakdown: ScoreBreakdown): string {
  if (!breakdown.correct) {
    return `${formatResponseTime(breakdown.responseMs)} · ${formatPoints(0, true)}`
  }
  return `${formatResponseTime(breakdown.responseMs)} · ${formatPoints(breakdown.points, true)}`
}
