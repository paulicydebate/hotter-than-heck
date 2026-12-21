import { utcDateKey } from './rng'
import type { BadgeId, DailyResult, Profile, RunState } from './types'

const STORAGE_KEY = '99percent-v1'

export function emptyProfile(): Profile {
  return {
    version: 1,
    displayName: '',
    muted: false,
    bgmMuted: false,
    stats: {
      dailyStreak: 0,
      bestStreak: 0,
      lastDailyDate: null,
      totalAnswered: 0,
      totalCorrect: 0,
      highestRung: 0,
      xp: 0,
      elo: 1000,
      endlessAnswered: 0,
      categoryRunsCompleted: 0,
      uniqueCategoriesCompleted: [],
      dailyRunsCompleted: 0,
    },
    badges: [],
    dailyResults: {},
    categoryResults: {},
    mastery: {},
    activeRun: null,
  }
}

function migrateBadge(id: string): BadgeId | null {
  if (id === 'no-lifelines') return 'no-edges'
  if (id === 'all-lifelines') return 'all-edges'
  return id as BadgeId
}

type LegacyEdges = {
  fifty?: boolean
  double?: boolean
  swap?: boolean
  corner?: boolean
}

function migrateEdgesUsed(
  current: RunState['edgesUsed'] | DailyResult['edgesUsed'] | undefined,
  legacy?: LegacyEdges,
): RunState['edgesUsed'] {
  if (current) {
    return {
      corner: Boolean(current.corner),
      double: Boolean(current.double),
      swap: Boolean(current.swap),
    }
  }
  return {
    corner: Boolean(legacy?.fifty || legacy?.corner),
    double: Boolean(legacy?.double),
    swap: Boolean(legacy?.swap),
  }
}

function migrateRun(run: RunState | null | undefined): RunState | null {
  if (!run) return null
  const legacy = run as RunState & { lifelinesUsed?: LegacyEdges }
  return {
    ...run,
    edgesUsed: migrateEdgesUsed(run.edgesUsed, legacy.lifelinesUsed),
    cornerCutActive: Boolean(run.cornerCutActive),
  }
}

function migrateDailyResult(result: DailyResult): DailyResult {
  const legacy = result as DailyResult & { lifelinesUsed?: LegacyEdges }
  return {
    ...result,
    edgesUsed: migrateEdgesUsed(result.edgesUsed, legacy.lifelinesUsed),
  }
}

export function loadProfile(): Profile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyProfile()
    const parsed = JSON.parse(raw) as Profile
    if (parsed.version !== 1) return emptyProfile()
    return {
      ...emptyProfile(),
      ...parsed,
      muted: Boolean(parsed.muted),
      bgmMuted: Boolean(parsed.bgmMuted),
      stats: { ...emptyProfile().stats, ...parsed.stats },
      badges: (parsed.badges ?? []).map(migrateBadge).filter((id): id is BadgeId => Boolean(id)),
      dailyResults: Object.fromEntries(
        Object.entries(parsed.dailyResults ?? {}).map(([key, result]) => [key, migrateDailyResult(result)]),
      ),
      activeRun: migrateRun(parsed.activeRun),
    }
  } catch {
    return emptyProfile()
  }
}

export function saveProfile(profile: Profile): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(profile))
}

export function previousUtcDateKey(dateKey: string): string {
  const date = new Date(`${dateKey}T00:00:00.000Z`)
  date.setUTCDate(date.getUTCDate() - 1)
  return date.toISOString().slice(0, 10)
}

export function applyDailyStreak(profile: Profile, dateKey = utcDateKey()): Profile {
  const last = profile.stats.lastDailyDate
  if (last === dateKey) return profile

  const nextStreak = last === previousUtcDateKey(dateKey) ? profile.stats.dailyStreak + 1 : 1
  return {
    ...profile,
    stats: {
      ...profile.stats,
      dailyStreak: nextStreak,
      bestStreak: Math.max(profile.stats.bestStreak, nextStreak),
      lastDailyDate: dateKey,
    },
  }
}
