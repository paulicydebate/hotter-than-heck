export type HellLevel = {
  level: number
  name: string
  shortName: string
}

export const HELL_LEVELS: HellLevel[] = [
  { level: 1, name: 'The Waiting Room', shortName: 'WAITING ROOM' },
  { level: 2, name: 'Lukewarm Limbo', shortName: 'LUKEWARM LIMBO' },
  { level: 3, name: 'The Paperwork Pit', shortName: 'PAPERWORK PIT' },
  { level: 4, name: 'Ashwood Hollow', shortName: 'ASHWOOD HOLLOW' },
  { level: 5, name: 'Cinder Mines', shortName: 'CINDER MINES' },
  { level: 6, name: 'Ember Caverns', shortName: 'EMBER CAVERNS' },
  { level: 7, name: 'The Sulfur Sauna', shortName: 'SULFUR SAUNA' },
  { level: 8, name: 'Brimstone Falls', shortName: 'BRIMSTONE FALLS' },
  { level: 9, name: 'The Boiler Room', shortName: 'BOILER ROOM' },
  { level: 10, name: 'Obsidian Spire', shortName: 'OBSIDIAN SPIRE' },
  { level: 11, name: 'The Molten Foundry', shortName: 'MOLTEN FOUNDRY' },
  { level: 12, name: 'The 999° Core', shortName: '999° CORE' },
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

const LEVEL_TEMPS = [120, 220, 310, 400, 490, 666, 720, 780, 840, 900, 950, 999]

/** Named descent temperatures from The Waiting Room through The 999° Core. */
export function temperatureForLevel(level: number): number {
  return LEVEL_TEMPS[clampLevel(level) - 1]
}

export function formatTemperature(level: number): string {
  return `${temperatureForLevel(level).toLocaleString()}°F`
}
