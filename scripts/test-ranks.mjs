import { nextRank, rankForElo } from '../src/lib/ranks.ts'
import { standingForElo } from '../src/lib/standing.ts'

const cases = [
  [1000, 'Bronze'],
  [1049, 'Bronze'],
  [1050, 'Silver'],
  [1138, 'Silver'],
  [1199, 'Silver'],
  [1200, 'Gold'],
  [1349, 'Gold'],
  [1350, 'Platinum'],
  [1499, 'Platinum'],
  [1500, 'Brimstone'],
  [1649, 'Brimstone'],
  [1650, '99 Percenter'],
]

const errors = []
for (const [elo, name] of cases) {
  const rank = rankForElo(elo)
  if (rank.name !== name) errors.push(`Elo ${elo} should be ${name}, got ${rank.name}`)
}

const start = standingForElo(1000)
if (rankForElo(1000).name !== 'Bronze') errors.push('starting Elo should be Bronze')
if (start.topPercent < 75) errors.push(`starting standing should sit near the bottom quartile, got ${start.label}`)

const mid = standingForElo(1138)
if (rankForElo(1138).name === 'Platinum') errors.push('1138 Elo must not display as Platinum')
if (nextRank(1138)?.name !== 'Gold') errors.push('1138 Elo should be climbing toward Gold')

if (errors.length) {
  console.error(errors.join('\n'))
  process.exit(1)
}

console.log('OK ranks', cases.map(([elo]) => ({ elo, rank: rankForElo(elo).name, standing: standingForElo(elo).label })))
