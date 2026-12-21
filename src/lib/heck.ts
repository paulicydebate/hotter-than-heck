export type HellLevel = {
  level: number
  name: string
  shortName: string
  boss: string
}

export const HELL_LEVELS: HellLevel[] = [
  { level: 1, name: 'Gallows Wood', shortName: 'GALLOWS WOOD', boss: 'The Flayed Stag' },
  { level: 2, name: 'River Styx', shortName: 'RIVER STYX', boss: 'Charon' },
  { level: 3, name: 'Ossuary', shortName: 'OSSUARY', boss: 'Marrow' },
  { level: 4, name: 'Belfry', shortName: 'BELFRY', boss: 'Vesper' },
  { level: 5, name: 'Slag Pit', shortName: 'SLAG PIT', boss: 'Gorehorn' },
  { level: 6, name: 'Black Chapel', shortName: 'BLACK CHAPEL', boss: 'The Apostate' },
  { level: 7, name: 'Rotfen', shortName: 'ROTFEN', boss: 'Mire Wyrm' },
  { level: 8, name: 'Blood Pit', shortName: 'BLOOD PIT', boss: 'Cerberus' },
  { level: 9, name: 'Ironworks', shortName: 'IRONWORKS', boss: 'The Warden' },
  { level: 10, name: 'Dead Sun', shortName: 'DEAD SUN', boss: 'Azrael' },
  { level: 11, name: 'Vault of Greed', shortName: 'VAULT OF GREED', boss: 'Mammon' },
  { level: 12, name: 'Ninth Gate', shortName: 'NINTH GATE', boss: 'Lucifer' },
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

/** Named descent temperatures from Gallows Wood through the Ninth Gate. */
export function temperatureForLevel(level: number): number {
  return LEVEL_TEMPS[clampLevel(level) - 1]
}

export function formatTemperature(level: number): string {
  return `${temperatureForLevel(level).toLocaleString()}°F`
}
