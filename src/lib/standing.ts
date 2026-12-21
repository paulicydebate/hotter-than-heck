export const PLAYER_BASE = 10_000
export const ELO_MEAN = 1200
export const ELO_SD = 220

export type PlayerStanding = {
  elo: number
  rank: number
  topPercent: number
  label: string
}

function erf(x: number): number {
  const sign = x < 0 ? -1 : 1
  const ax = Math.abs(x)
  const t = 1 / (1 + 0.3275911 * ax)
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-ax * ax)
  return sign * y
}

function normalCdf(z: number): number {
  return 0.5 * (1 + erf(z / Math.SQRT2))
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function formatTopPercent(topPercent: number): string {
  if (topPercent < 10) return topPercent.toFixed(1).replace(/\.0$/, '')
  return String(Math.round(topPercent))
}

export function standingForElo(elo: number): PlayerStanding {
  const safeElo = Number.isFinite(elo) ? elo : ELO_MEAN
  const cdf = normalCdf((safeElo - ELO_MEAN) / ELO_SD)
  const rank = clamp(Math.round((1 - cdf) * (PLAYER_BASE - 1)) + 1, 1, PLAYER_BASE)
  const topPercent = clamp((rank / PLAYER_BASE) * 100, 0.1, 99)
  return {
    elo: Math.round(safeElo),
    rank,
    topPercent,
    label: `Top ${formatTopPercent(topPercent)}% · #${rank.toLocaleString()}`,
  }
}

export function standingDelta(beforeElo: number, afterElo: number) {
  const before = standingForElo(beforeElo)
  const after = standingForElo(afterElo)
  return {
    before,
    after,
    rankDelta: before.rank - after.rank,
    percentDelta: before.topPercent - after.topPercent,
  }
}

export function formatStandingMove(beforeElo: number, afterElo: number): string {
  const { before, after, rankDelta } = standingDelta(beforeElo, afterElo)
  if (rankDelta === 0 && before.topPercent === after.topPercent) {
    return `Held ${after.label} of ${PLAYER_BASE.toLocaleString()}`
  }
  const places = Math.abs(rankDelta).toLocaleString()
  const direction = rankDelta > 0 ? 'Climbed' : 'Dropped'
  return `${direction} ${places} · ${before.label} → ${after.label}`
}
