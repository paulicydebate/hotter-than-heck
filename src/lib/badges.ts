import type { BadgeId, Profile, RunState } from './types'
import { averageAnswerMs } from './scoring'

export type BadgeDef = {
  id: BadgeId
  name: string
  description: string
  icon: string
}

export const BADGES: BadgeDef[] = [
  { id: 'centurion', name: 'Centurion', description: 'Answer 100 questions correctly. Unlocks Void.', icon: 'C' },
  { id: 'archivist', name: 'Archivist', description: 'Complete 10 different category dailies.', icon: 'X' },
  { id: 'first-ladder', name: 'First Descent', description: 'Finish your first Daily Descent. Unlocks Frost.', icon: '1' },
  { id: 'flawless-12', name: 'Flawless 12', description: 'Clear all 12 levels of a Daily Descent.', icon: '12' },
  { id: 'no-edges', name: 'No Edges Used', description: 'Finish a Daily Descent without using an Edge.', icon: '0' },
  { id: 'speed-demon', name: 'Speed Demon', description: 'Average under 8 seconds on a finished Daily Descent.', icon: '>>' },
  { id: 'streak-3', name: '3-Day Streak', description: 'Play the Daily Descent three days in a row.', icon: '3' },
  { id: 'niche-specialist', name: 'Niche Specialist', description: 'Complete five different category dailies.', icon: '◈' },
  { id: 'comeback-kid', name: 'Comeback Kid', description: 'Miss, then recover with Double Dip.', icon: '↺' },
  { id: 'halfway', name: 'Halfway Down', description: 'Reach level 6 on any descent.', icon: '6' },
  { id: 'final-boss', name: 'Magma Core', description: 'Reach the 12th level of a Daily Descent.', icon: 'C' },
  { id: 'category-perfect', name: 'Perfect Five', description: 'Go 5/5 on a category daily. Unlocks Venom.', icon: '★' },
  { id: 'practice-50', name: 'Practice 50', description: 'Answer 50 questions in Sudden Death Endless.', icon: '∞' },
  { id: 'the-one', name: 'The One', description: 'Reach the 99 Percenter rank tier.', icon: '99' },
  { id: 'all-edges', name: 'Full Kit', description: 'Use all three Edges in a single run.', icon: '3×' },
  { id: 'daily-devotee', name: 'Daily Devotee', description: 'Finish seven Daily Descents.', icon: '7' },
]

export function evaluateBadges(profile: Profile, run?: RunState): BadgeId[] {
  const unlocked = new Set(profile.badges)
  const newly: BadgeId[] = []

  const grant = (id: BadgeId, condition: boolean) => {
    if (condition && !unlocked.has(id)) {
      unlocked.add(id)
      newly.push(id)
    }
  }

  grant('centurion', profile.stats.totalCorrect >= 100)
  grant('archivist', profile.stats.uniqueCategoriesCompleted.length >= 10)
  grant('first-ladder', profile.stats.dailyRunsCompleted >= 1)
  grant('streak-3', profile.stats.dailyStreak >= 3 || profile.stats.bestStreak >= 3)
  grant('niche-specialist', profile.stats.uniqueCategoriesCompleted.length >= 5)
  grant('practice-50', profile.stats.endlessAnswered >= 50)
  grant('the-one', profile.stats.elo >= 1650)
  grant('daily-devotee', profile.stats.dailyRunsCompleted >= 7)
  grant('halfway', profile.stats.highestRung >= 6)

  if (run && run.phase === 'ended') {
    grant('halfway', run.answers.length >= 6 || run.rungReached >= 6 || run.index >= 5)
    grant(
      'comeback-kid',
      run.answers.some((answer) => answer.usedDoubleDip && answer.correct),
    )
    grant(
      'all-edges',
      run.edgesUsed.corner && run.edgesUsed.double && run.edgesUsed.swap,
    )

    if (run.mode === 'daily') {
      grant('flawless-12', run.rungReached >= 12 && run.answers.length >= 12)
      grant('final-boss', run.answers.length >= 12 || run.index >= 11)
      grant(
        'no-edges',
        run.answers.length >= 12 && !run.edgesUsed.corner && !run.edgesUsed.double && !run.edgesUsed.swap,
      )
      grant('speed-demon', run.answers.length >= 12 && averageAnswerMs(run.answers) < 8000)
    }

    if (run.mode === 'category') {
      grant(
        'category-perfect',
        run.rungReached >= run.questions.length && run.answers.length >= run.questions.length,
      )
    }
  }

  return newly
}

export function badgeById(id: BadgeId): BadgeDef {
  return BADGES.find((badge) => badge.id === id) ?? BADGES[0]
}

