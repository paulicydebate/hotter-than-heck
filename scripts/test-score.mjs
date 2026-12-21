const SCORE_BASE = 500
const SCORE_SPEED_MAX = 500
const TIER_STEP = 0.12
const QUESTION_MS = 25_000

function tierMultiplier(tier) {
  return 1 + (tier - 1) * TIER_STEP
}

function scoreQuestion({ correct, tier, responseMs, durationMs = QUESTION_MS }) {
  const remainingMs = durationMs - responseMs
  const multiplier = tierMultiplier(tier)
  if (!correct) return 0
  const base = Math.round(SCORE_BASE * multiplier)
  const speedBonus = Math.round(SCORE_SPEED_MAX * (remainingMs / durationMs) * multiplier)
  return base + speedBonus
}

const instant = scoreQuestion({ correct: true, tier: 1, responseMs: 0 })
const sample = scoreQuestion({ correct: true, tier: 1, responseMs: 1800 })
const late = scoreQuestion({ correct: true, tier: 1, responseMs: 25000 })
const miss = scoreQuestion({ correct: false, tier: 8, responseMs: 900 })
const boss = scoreQuestion({ correct: true, tier: 12, responseMs: 0 })

const errors = []
if (instant !== 1000) errors.push(`instant tier 1 expected 1000, got ${instant}`)
if (sample !== 964) errors.push(`1.8s tier 1 expected 964, got ${sample}`)
if (late !== 500) errors.push(`buzzer tier 1 expected 500, got ${late}`)
if (miss !== 0) errors.push(`wrong answer expected 0, got ${miss}`)
if (boss !== 2320) errors.push(`instant tier 12 expected 2320, got ${boss}`)

if (errors.length) {
  console.error(errors.join('\n'))
  process.exit(1)
}

console.log('OK scoring', { instant, sample, late, miss, boss })
