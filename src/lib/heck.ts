export type HellLevel = {
  level: number
  name: string
  shortName: string
  boss: string
}

export const HELL_LEVELS: HellLevel[] = [
  { level: 1, name: 'Brimstone Orchard', shortName: 'BRIMSTONE ORCHARD', boss: 'Pip' },
  { level: 2, name: 'Styx Ferry', shortName: 'STYX FERRY', boss: 'Cap’n Claw' },
  { level: 3, name: 'Candle Crypt', shortName: 'CANDLE CRYPT', boss: 'Wick' },
  { level: 4, name: 'The Last Chime', shortName: 'THE LAST CHIME', boss: 'Dingbat' },
  { level: 5, name: 'Magma Baths', shortName: 'MAGMA BATHS', boss: 'Bubbles' },
  { level: 6, name: 'Rose Cathedral', shortName: 'ROSE CATHEDRAL', boss: 'Sister Moth' },
  { level: 7, name: 'Hexcap Bog', shortName: 'HEXCAP BOG', boss: 'Morel' },
  { level: 8, name: 'Bone Bowl', shortName: 'BONE BOWL', boss: 'Cerberus' },
  { level: 9, name: 'Devil’s Bakery', shortName: 'DEVIL’S BAKERY', boss: 'Kiln' },
  { level: 10, name: 'Eclipse Peak', shortName: 'ECLIPSE PEAK', boss: 'Luna' },
  { level: 11, name: 'The Gilt Vault', shortName: 'THE GILT VAULT', boss: 'Taxman' },
  { level: 12, name: 'Heart of Heck', shortName: 'HEART OF HECK', boss: 'Beelzebun' },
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

/** Named descent temperatures from Brimstone Orchard through the Heart of Heck. */
export function temperatureForLevel(level: number): number {
  return LEVEL_TEMPS[clampLevel(level) - 1]
}

export function formatTemperature(level: number): string {
  return `${temperatureForLevel(level).toLocaleString()}°F`
}
