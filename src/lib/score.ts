/**
 * Shared speed-weighted scoring for every Hotter Than Heck mode.
 *
 * Daily Descent, Endless, Category Dailies, and the future group / 1 vs 99
 * modes must all call `scoreQuestion`. Do not fork this formula in UI code.
 *
 * Wrong answers and timeouts score 0.
 *
 * Correct answers keep the Kahoot / 1 vs 100 structure:
 *   maxPoints      = TIER_MAX_POINTS[tier]
 *   base           = maxPoints / 2
 *   speedBonus     = round((maxPoints / 2) * remainingMs / durationMs)
 *   points         = base + speedBonus
 *
 * Instant answers score the full tier value: 1,000 at Tier 1 up to 10,000
 * at Tier 12. Later rungs are worth dramatically more than early ones.
 */

export const QUESTION_MS = 25_000

/** Instant-correct value for tiers 1–12. Base and speed bonus each take half. */
export const TIER_MAX_POINTS = [
  1000, 1300, 1600, 2000, 2500, 3200, 4000, 5000, 6000, 7200, 8500, 10000,
] as const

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
  maxPoints: number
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

export function maxPointsForTier(tier: number): number {
  return TIER_MAX_POINTS[clampTier(tier) - 1]
}

export function tierMultiplier(tier: number): number {
  return maxPointsForTier(tier) / TIER_MAX_POINTS[0]
}

export function scoreQuestion(input: ScoreInput): ScoreBreakdown {
  const durationMs = Math.max(1, input.durationMs ?? QUESTION_MS)
  const responseMs = Math.min(durationMs, Math.max(0, input.responseMs))
  const remainingMs = durationMs - responseMs
  const tier = clampTier(input.tier)
  const maxPoints = maxPointsForTier(tier)
  const multiplier = tierMultiplier(tier)
  const speedRatio = remainingMs / durationMs
  const half = maxPoints / 2

  if (!input.correct) {
    return {
      points: 0,
      base: 0,
      speedBonus: 0,
      tier,
      tierMultiplier: multiplier,
      maxPoints,
      responseMs,
      remainingMs,
      durationMs,
      speedRatio,
      correct: false,
    }
  }

  const base = Math.round(half)
  const speedBonus = Math.round(half * speedRatio)

  return {
    points: base + speedBonus,
    base,
    speedBonus,
    tier,
    tierMultiplier: multiplier,
    maxPoints,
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

