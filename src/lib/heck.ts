export type HellLevel = {
  level: number
  name: string
  shortName: string
}

export const HELL_LEVELS: HellLevel[] = [
  { level: 1, name: 'The Ashen Threshold', shortName: 'ASHEN THRESHOLD' },
  { level: 2, name: 'Bridge of the Fallen', shortName: 'BRIDGE OF THE FALLEN' },
  { level: 3, name: 'Catacombs of the First Flame', shortName: 'FIRST FLAME CRYPT' },
  { level: 4, name: 'The Weeping Belltower', shortName: 'WEEPING BELLTOWER' },
  { level: 5, name: 'Caldera of the Iron Titan', shortName: 'IRON TITAN CALDERA' },
  { level: 6, name: 'The Crimson Basilica', shortName: 'CRIMSON BASILICA' },
  { level: 7, name: 'Mire of Cinder & Plague', shortName: 'CINDER MIRE' },
  { level: 8, name: 'The Sundered Colosseum', shortName: 'SUNDERED COLOSSEUM' },
  { level: 9, name: 'Forge of the Chained Colossus', shortName: 'CHAINED COLOSSUS' },
  { level: 10, name: 'Spire of the Eclipsed Sun', shortName: 'ECLIPSED SUN' },
  { level: 11, name: 'Throne of the Ashen Lord', shortName: 'ASHEN LORD THRONE' },
  { level: 12, name: 'Heart of the 999° Abyss', shortName: '999° ABYSS' },
]

export function clampLevel(level: number): number {
  if (!Number.isFinite(level)) return 1
  return Math.min(12, Math.max(1, Math.round(level)))
}

/** Daily Descent level, or a mapped depth for category / endless runs. */
export function descentLevel(mode: 'daily' | 'endless' | 'category', index: number, total: number): number {
  if (mode === 'daily') return clampLevel(index + 1)
  if (mode === 'category') {
    const mapped = Math.round(((index + 1) / Math.max(1, total)) * 12)
    return clampLevel(mapped)
  }
  return clampLevel(1 + Math.floor(index / 2))
}

export function hellLevelFor(level: number): HellLevel {
  return HELL_LEVELS[clampLevel(level) - 1]
}

const LEVEL_TEMPS = [150, 260, 360, 450, 540, 666, 730, 790, 850, 910, 960, 999]

/** Named descent temperatures from The Ashen Threshold through the 999° Abyss. */
export function temperatureForLevel(level: number): number {
  return LEVEL_TEMPS[clampLevel(level) - 1]
}

export function formatTemperature(level: number): string {
  return `${temperatureForLevel(level).toLocaleString()}°F`
}
