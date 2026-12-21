import { cornerCutterEliminations } from '../lib/edges.ts'
import { QUESTION_MS, scoreQuestion } from '../lib/score.ts'
import { takeSwapQuestion } from '../lib/select.ts'
import type { EdgeId, Question, RunMode, RunState } from '../lib/types'

export function createRun(options: {
  mode: RunMode
  title: string
  dateKey: string
  categoryId?: string | null
  questions: Question[]
  reserve: Question[]
}): { run: RunState; reserve: Question[] } {
  return {
    run: {
      mode: options.mode,
      title: options.title,
      dateKey: options.dateKey,
      categoryId: options.categoryId ?? null,
      questions: options.questions,
      index: 0,
      phase: 'answering',
      selectedIndex: null,
      eliminated: [],
      edgesUsed: { corner: false, double: false, swap: false },
      cornerCutActive: false,
      doubleDipArmed: false,
      firstMissIndex: null,
      remainingMs: QUESTION_MS,
      questionDurationMs: QUESTION_MS,
      responseMs: null,
      lastBreakdown: null,
      answers: [],
      score: 0,
      rungReached: 0,
      endedReason: null,
      lastOutcome: null,
      usedSwapThisQuestion: false,
      usedDoubleThisQuestion: false,
      questionStartedAt: Date.now(),
    },
    reserve: options.reserve,
  }
}

export function currentQuestion(run: RunState): Question {
  return run.questions[run.index]
}

export function tickRun(run: RunState, now = Date.now()): RunState {
  if (run.phase !== 'answering') return run
  const elapsed = now - run.questionStartedAt
  const remainingMs = Math.max(0, run.questionDurationMs - elapsed)
  if (remainingMs > 0) return { ...run, remainingMs }
  return resolveTimeout({ ...run, remainingMs: 0 })
}

export function selectChoice(run: RunState, choiceIndex: number): RunState {
  if (run.phase !== 'answering') return run
  if (run.eliminated.includes(choiceIndex)) return run
  if (run.firstMissIndex === choiceIndex) return run
  const responseMs = Math.min(run.questionDurationMs, Math.max(0, Date.now() - run.questionStartedAt))
  return {
    ...run,
    selectedIndex: choiceIndex,
    phase: 'locked',
    responseMs,
    remainingMs: Math.max(0, run.questionDurationMs - responseMs),
  }
}

export function revealLocked(run: RunState): RunState {
  if (run.phase !== 'locked' || run.selectedIndex === null) return run
  const question = currentQuestion(run)
  const correct = run.selectedIndex === question.correctIndex

  if (!correct && run.doubleDipArmed) {
    return {
      ...run,
      phase: 'answering',
      lastOutcome: 'dip',
      firstMissIndex: run.selectedIndex,
      selectedIndex: null,
      doubleDipArmed: false,
      usedDoubleThisQuestion: true,
      responseMs: null,
      questionStartedAt: Date.now() - (run.questionDurationMs - run.remainingMs),
    }
  }

  return finishQuestion(run, correct, run.selectedIndex, correct ? 'correct' : 'wrong')
}

export function applyCornerCutter(run: RunState): RunState {
  if (run.phase !== 'answering' || run.edgesUsed.corner) return run
  const question = currentQuestion(run)
  return {
    ...run,
    eliminated: cornerCutterEliminations(question.correctIndex),
    cornerCutActive: true,
    edgesUsed: { ...run.edgesUsed, corner: true },
  }
}

export function applyDouble(run: RunState): RunState {
  if (run.phase !== 'answering' || run.edgesUsed.double) return run
  return {
    ...run,
    doubleDipArmed: true,
    edgesUsed: { ...run.edgesUsed, double: true },
  }
}

export function applySwap(
  run: RunState,
  reserve: Question[],
): { run: RunState; reserve: Question[] } {
  if (run.phase !== 'answering' || run.edgesUsed.swap) return { run, reserve }
  const used = new Set(run.questions.map((question) => question.id))
  const swapped = takeSwapQuestion(reserve, currentQuestion(run), used)
  if (!swapped.next) return { run, reserve }

  const questions = [...run.questions]
  questions[run.index] = swapped.next
  return {
    reserve: swapped.reserve,
    run: {
      ...run,
      questions,
      eliminated: [],
      selectedIndex: null,
      firstMissIndex: null,
      remainingMs: run.questionDurationMs,
      responseMs: null,
      lastBreakdown: null,
      cornerCutActive: false,
      questionStartedAt: Date.now(),
      usedSwapThisQuestion: true,
      edgesUsed: { ...run.edgesUsed, swap: true },
    },
  }
}

export function advanceAfterReveal(run: RunState): RunState {
  if (run.phase !== 'reveal') return run
  if (run.endedReason) return { ...run, phase: 'ended' }
  if (run.index >= run.questions.length - 1) {
    return { ...run, phase: 'ended', endedReason: 'complete' }
  }
  return {
    ...run,
    index: run.index + 1,
    phase: 'answering',
    selectedIndex: null,
    eliminated: [],
    firstMissIndex: null,
    doubleDipArmed: false,
    remainingMs: run.questionDurationMs,
    responseMs: null,
    lastBreakdown: null,
    cornerCutActive: false,
    lastOutcome: null,
    usedSwapThisQuestion: false,
    usedDoubleThisQuestion: false,
    questionStartedAt: Date.now(),
  }
}

function resolveTimeout(run: RunState): RunState {
  if (run.doubleDipArmed) {
    return {
      ...run,
      phase: 'answering',
      lastOutcome: 'dip',
      doubleDipArmed: false,
      usedDoubleThisQuestion: true,
      responseMs: null,
      remainingMs: Math.min(8000, run.questionDurationMs),
      questionStartedAt: Date.now() - (run.questionDurationMs - Math.min(8000, run.questionDurationMs)),
    }
  }
  return finishQuestion(run, false, null, 'timeout')
}

function finishQuestion(
  run: RunState,
  correct: boolean,
  selectedIndex: number | null,
  outcome: 'correct' | 'wrong' | 'timeout',
): RunState {
  const question = currentQuestion(run)
  const timeMs = run.responseMs ?? run.questionDurationMs - run.remainingMs
  const breakdown = scoreQuestion({
    correct,
    tier: question.difficulty,
    responseMs: timeMs,
    durationMs: run.questionDurationMs,
  })
  const answers = [
    ...run.answers,
    {
      questionId: question.id,
      ...(run.mode==="daily" ? {choices:question.choices, explanation:question.explanation} : {}),
      prompt: question.prompt,
      difficulty: question.difficulty,
      categoryId: question.categoryId,
      selectedIndex,
      correctIndex: question.correctIndex,
      correct,
      timeMs,
      points: breakdown.points,
      basePoints: breakdown.base,
      speedBonus: breakdown.speedBonus,
      tierMultiplier: breakdown.tierMultiplier,
      usedDoubleDip: run.usedDoubleThisQuestion,
      swapped: run.usedSwapThisQuestion,
    },
  ]

  const lastQuestion = run.index >= run.questions.length - 1
  const suddenDeath = run.mode === 'endless'
  let endedReason: RunState['endedReason'] = null
  if (!correct && suddenDeath) endedReason = outcome === 'timeout' ? 'timeout' : 'wrong'
  else if (lastQuestion) endedReason = 'complete'

  return {
    ...run,
    phase: 'reveal',
    selectedIndex,
    answers,
    responseMs: timeMs,
    lastBreakdown: {
      points: breakdown.points,
      base: breakdown.base,
      speedBonus: breakdown.speedBonus,
      tierMultiplier: breakdown.tierMultiplier,
      responseMs: breakdown.responseMs,
      correct: breakdown.correct,
    },
    score: run.score + breakdown.points,
    rungReached: correct ? run.rungReached + 1 : run.rungReached,
    endedReason,
    lastOutcome: outcome,
    doubleDipArmed: false,
  }
}

export function edgeAvailable(run: RunState, id: EdgeId): boolean {
  return run.phase === 'answering' && !run.edgesUsed[id]
}

