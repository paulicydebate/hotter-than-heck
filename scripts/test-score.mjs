import { maxPointsForTier, scoreQuestion } from '../src/lib/score.ts'

const instant = scoreQuestion({ correct: true, tier: 1, responseMs: 0 })
const sample = scoreQuestion({ correct: true, tier: 1, responseMs: 1800 })
const late = scoreQuestion({ correct: true, tier: 1, responseMs: 25000 })
const miss = scoreQuestion({ correct: false, tier: 8, responseMs: 900 })
const tier4 = scoreQuestion({ correct: true, tier: 4, responseMs: 0 })
const tier6 = scoreQuestion({ correct: true, tier: 6, responseMs: 0 })
const tier9 = scoreQuestion({ correct: true, tier: 9, responseMs: 0 })
const boss = scoreQuestion({ correct: true, tier: 12, responseMs: 0 })

const errors = []
if (instant.points !== 1000) errors.push(`instant tier 1 expected 1000, got ${instant.points}`)
if (sample.points !== 964) errors.push(`1.8s tier 1 expected 964, got ${sample.points}`)
if (late.points !== 500) errors.push(`buzzer tier 1 expected 500, got ${late.points}`)
if (miss.points !== 0) errors.push(`wrong answer expected 0, got ${miss.points}`)
if (tier4.points !== 2000) errors.push(`instant tier 4 expected 2000, got ${tier4.points}`)
if (tier6.points !== 3200) errors.push(`instant tier 6 expected 3200, got ${tier6.points}`)
if (tier9.points !== 6000) errors.push(`instant tier 9 expected 6000, got ${tier9.points}`)
if (boss.points !== 10000) errors.push(`instant tier 12 expected 10000, got ${boss.points}`)
if (maxPointsForTier(12) !== 10000) errors.push('tier 12 max should be 10000')
if (!(boss.points > instant.points * 5)) errors.push('tier 12 should be dramatically higher than tier 1')

if (errors.length) {
  console.error(errors.join('\n'))
  process.exit(1)
}

console.log('OK scoring', {
  instant: instant.points,
  sample: sample.points,
  late: late.points,
  miss: miss.points,
  tier4: tier4.points,
  tier6: tier6.points,
  tier9: tier9.points,
  boss: boss.points,
})
