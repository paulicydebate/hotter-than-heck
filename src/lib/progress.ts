import { evaluateBadges } from './badges'
import { updateElo } from './scoring'
import { applyDailyStreak } from './storage'
import { buildShareText } from './share'
import type { BadgeId, Profile, RunState } from './types'

export function commitFinishedRun(profile: Profile, run: RunState): { profile: Profile; newBadges: BadgeId[] } {
  let next: Profile = {
    ...profile,
    stats: { ...profile.stats },
    mastery: { ...profile.mastery },
    dailyResults: { ...profile.dailyResults },
    categoryResults: { ...profile.categoryResults },
    badges: [...profile.badges],
    activeRun: null,
  }

  for (const answer of run.answers) {
    next.stats.totalAnswered += 1
    if (answer.correct) next.stats.totalCorrect += 1
    next.stats.elo = updateElo(next.stats.elo, answer.difficulty, answer.correct)
    const mastery = next.mastery[answer.categoryId] ?? { answered: 0, correct: 0 }
    next.mastery[answer.categoryId] = {
      answered: mastery.answered + 1,
      correct: mastery.correct + (answer.correct ? 1 : 0),
    }
  }

  next.stats.xp += run.score
  next.stats.highestRung = Math.max(next.stats.highestRung, run.mode === 'daily' ? run.rungReached : next.stats.highestRung)

  if (run.mode === 'endless') {
    next.stats.endlessAnswered += run.answers.length
    next.stats.highestRung = Math.max(next.stats.highestRung, run.rungReached)
  }

  if (run.mode === 'daily' && !next.dailyResults[run.dateKey]) {
    next = applyDailyStreak(next, run.dateKey)
    next.stats.dailyRunsCompleted += 1
    next.dailyResults[run.dateKey] = {
      dateKey: run.dateKey,
      score: run.score,
      rungReached: run.rungReached,
      completedAll: run.answers.length >= run.questions.length,
      shareText: buildShareText({
        mode: 'daily',
        dateKey: run.dateKey,
        title: run.title,
        rungReached: run.rungReached,
        total: run.questions.length,
        score: run.score,
        answers: run.answers,
      }),
      answers: run.answers,
      edgesUsed: run.edgesUsed,
      finishedAt: new Date().toISOString(),
      eloBefore: profile.stats.elo,
      eloAfter: next.stats.elo,
    }
  }

  if (run.mode === 'category' && run.categoryId) {
    const day = next.categoryResults[run.dateKey] ?? {}
    if (!day[run.categoryId]) {
      next.categoryResults[run.dateKey] = {
        ...day,
        [run.categoryId]: {
          dateKey: run.dateKey,
          categoryId: run.categoryId,
          score: run.score,
          correctCount: run.rungReached,
          total: run.questions.length,
          finishedAt: new Date().toISOString(),
        },
      }
      next.stats.categoryRunsCompleted += 1
      if (!next.stats.uniqueCategoriesCompleted.includes(run.categoryId)) {
        next.stats.uniqueCategoriesCompleted = [...next.stats.uniqueCategoriesCompleted, run.categoryId]
      }
    }
  }

  const newBadges = evaluateBadges(next, run)
  next.badges = [...next.badges, ...newBadges]
  return { profile: next, newBadges }
}
