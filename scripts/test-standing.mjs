import { formatStandingMove, standingForElo } from '../src/lib/standing.ts'

const start = standingForElo(1000)
const mid = standingForElo(1200)
const strong = standingForElo(1600)
const elite = standingForElo(2200)
const low = standingForElo(400)
const errors = []

if (start.rank < 1 || start.rank > 10000) errors.push(`start rank out of range: ${start.rank}`)
if (mid.rank < 4800 || mid.rank > 5200) errors.push(`mean Elo should sit near #5,000, got #${mid.rank}`)
if (!(strong.rank < mid.rank && mid.rank < start.rank)) errors.push('higher Elo should produce a better rank')
if (elite.rank !== 1 && elite.topPercent !== 0.1) {
  if (elite.rank > 20) errors.push(`elite Elo should be near the top, got #${elite.rank}`)
}
if (low.rank < 9900) errors.push(`very low Elo should sit near the bottom, got #${low.rank}`)
if (elite.topPercent < 0.1 || low.topPercent > 99) errors.push('top percent clamp failed')
if (!start.label.includes('Top ') || !start.label.includes('#')) errors.push(`bad label ${start.label}`)

const move = formatStandingMove(1000, 1100)
if (!move.includes('Climbed') && !move.includes('Held')) errors.push(`unexpected move text ${move}`)

if (errors.length) {
  console.error(errors.join('\n'))
  process.exit(1)
}

console.log('OK standing', { start, mid, strong, elite, low, move })
