import type { RankTier } from './types'

/** Elo cutoffs aligned to the 10,000-player normal curve (mean 1200, SD 220). */
export const RANK_TIERS: RankTier[] = [
  { id: 'bronze', name: 'Bronze', minElo: 0 },
  { id: 'silver', name: 'Silver', minElo: 1050 },
  { id: 'gold', name: 'Gold', minElo: 1200 },
  { id: 'platinum', name: 'Platinum', minElo: 1350 },
  { id: 'brimstone', name: 'Brimstone', minElo: 1500 },
  { id: '99', name: '99 Percenter', minElo: 1650 },
]

export function rankForElo(elo: number): RankTier {
  let current = RANK_TIERS[0]
  for (const tier of RANK_TIERS) {
    if (elo >= tier.minElo) current = tier
  }
  return current
}

export function nextRank(elo: number): RankTier | null {
  return RANK_TIERS.find((tier) => tier.minElo > elo) ?? null
}
