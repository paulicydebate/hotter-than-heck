import {
  createRun,
  tickRun,
  applyDouble,
  applyCornerCutter,
  applySwap,
  selectChoice,
  revealLocked,
  advanceAfterReveal,
} from '../src/game/engine.ts'
import {
  buildCategoryDaily,
  buildDailyLadder,
  buildEndlessLadder,
  categorySwapReserve,
  dailySwapReserve,
} from '../src/lib/select.ts'
import { getCategory, QUESTION_BANK } from '../src/lib/bank.ts'
import { updateElo } from '../src/lib/scoring.ts'
import { utcDateKey } from '../src/lib/rng.ts'
import { check } from './match.mjs'

const byId = new Map(QUESTION_BANK.questions.map((q) => [q.id, q]))
export function solo(db, id, b, now) {
  const day = utcDateKey(new Date(now))
  let run
  const stored = db.row('SELECT data FROM solo WHERE id=?', id)
  if (stored) {
    run = JSON.parse(stored.data)
    run.questions = run.questions.map((q) => byId.get(q))
  }
  if (b.move === 'start') {
    const { mode, categoryId } = b
    check(['daily', 'category', 'endless'].includes(mode), 'Invalid mode')
    const title =
      mode === 'daily'
        ? 'Daily Descent'
        : mode === 'endless'
          ? 'Sudden Death Endless'
          : getCategory(categoryId)?.name
    check(title, 'Category unavailable')
    const questions =
      mode === 'daily'
        ? buildDailyLadder(day)
        : mode === 'category'
          ? buildCategoryDaily(categoryId, day)
          : buildEndlessLadder().questions
    check(questions.length, 'No questions')
    run = createRun({
      mode,
      title,
      dateKey: day,
      categoryId: mode === 'category' ? categoryId : null,
      questions,
      reserve: [],
    }).run
    db.sql.exec('DELETE FROM credits WHERE id=? AND day<>?', id, day)
    run.session = crypto.randomUUID()
  } else {
    check(run && run.session === b.session, 'Run unavailable. Leave to start a new game.')
    const before = run.answers.length
    const initial = run.phase
    const expired = initial === 'answering' && now >= run.questionStartedAt + run.questionDurationMs
    run = tickRun(run, now)
    if (
      !expired &&
      b.index === run.index &&
      initial === run.phase &&
      run.questions[run.index].id === b.question &&
      run.lastOutcome !== 'timeout'
    ) {
      if (b.move === 'choice' && run.phase === 'answering') {
        check(Number.isInteger(b.choice) && b.choice >= 0 && b.choice <= 3, 'Invalid answer')
        run = revealLocked(selectChoice(run, b.choice))
      } else if (b.move === 'corner') run = applyCornerCutter(run)
      else if (b.move === 'double') run = applyDouble(run)
      else if (b.move === 'swap' && !run.edgesUsed.swap) {
        const reserve =
          run.mode === 'category'
            ? categorySwapReserve(run.categoryId, run.dateKey, run.questions)
            : dailySwapReserve(run.dateKey, run.questions)
        run = applySwap(run, reserve).run
      }
    }
    if (b.move === 'next' && initial === 'reveal' && b.index === run.index) run = advanceAfterReveal(run)
    if (run.answers.length > before) {
      const last = run.answers.at(-1)
      if (!db.row('SELECT qid FROM credits WHERE id=? AND day=? AND qid=?', id, day, last.questionId)) {
        db.sql.exec('INSERT INTO credits VALUES(?,?,?)', id, day, last.questionId)
        const prev = db.row('SELECT soloElo FROM ladders WHERE id=?', id).soloElo
        db.sql.exec(
          'UPDATE ladders SET soloElo=?,soloCount=soloCount+1 WHERE id=?',
          updateElo(prev, last.difficulty, last.correct),
          id,
        )
      }
    }
  }
  db.sql.exec(
    'INSERT OR REPLACE INTO solo VALUES(?,?)',
    id,
    JSON.stringify({ ...run, questions: run.questions.map((q) => q.id) }),
  )
  return {
    ...run,
    questions: run.questions.map((q, i) => {
      if (i !== run.index) return { id: String(i) }
      if (run.phase === 'reveal' || run.phase === 'ended') return q
      const { prompt, choices, categoryPath, difficulty, categoryId, id } = q
      return { id, prompt, choices, categoryPath, difficulty, categoryId }
    }),
  }
}
