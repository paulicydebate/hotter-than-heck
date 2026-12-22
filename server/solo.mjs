import { arrange, dailyPositions } from './order.mjs'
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
  dailyReplacement,
} from '../src/lib/select.ts'
import { getCategory, dailyQuestions } from '../src/lib/bank.ts'
import { updateElo } from '../src/lib/scoring.ts'
import { utcDateKey } from '../src/lib/rng.ts'
import { check } from './match.mjs'

const byId = new Map(dailyQuestions.map((q) => [q.id, q]))
function deck(db, day) {
  const existing = db.row('SELECT * FROM dailyDeck WHERE day=?', day)
  if (existing) {
    const cached = JSON.parse(existing.ids).map((id) => byId.get(id))
    if (cached.length === 12 && cached.every(Boolean)) return { seed: existing.seed, questions: cached }
  }
  const last = new Map(
    db.sql
      .exec('SELECT qid,stamp FROM lastDaily')
      .toArray()
      .map((r) => [r.qid, r.stamp]),
  )
  const questions = buildDailyLadder(day, last)
  const seed = crypto.randomUUID()
  db.sql.exec('INSERT OR REPLACE INTO dailyDeck VALUES(?,?,?)', day, JSON.stringify(questions.map((q) => q.id)), seed)
  for (const q of questions)
    db.sql.exec('INSERT OR REPLACE INTO lastDaily VALUES(?,?)', q.id, Math.floor(Date.parse(day) / 86400000))
  return { questions, seed }
}
function ordered(list, mode, seed) {
  const positions = mode === 'daily' && seed ? dailyPositions(seed) : []
  return list.map((q, i) => {
    if (!q) throw new RangeError('Question unavailable. Please restart.')
    const item = mode === 'category' && seed ? { ...q, difficulty: q.categoryDifficulty ?? q.difficulty } : q
    return arrange(item, seed, i, positions[i])
  })
}
export function solo(db, id, b, now) {
  const day = utcDateKey(new Date(now))
  let seed
  let run
  const stored = db.row('SELECT data FROM solo WHERE id=?', id)
  if (stored && b.move !== 'start') {
    run = JSON.parse(stored.data)
    seed = run.orderSeed
    delete run.orderSeed
    run.questions = ordered(
      run.questions.map((q) => byId.get(q)),
      run.mode,
      seed,
    )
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
    const daily = mode === 'daily' ? deck(db, day) : null
    seed = daily?.seed ?? crypto.randomUUID()
    const questions =
      mode === 'daily'
        ? daily.questions
        : mode === 'category'
          ? buildCategoryDaily(categoryId, day)
          : buildEndlessLadder().questions
    check(questions.length, 'No questions')
    run = createRun({
      mode,
      title,
      dateKey: day,
      categoryId: mode === 'category' ? categoryId : null,
      questions: ordered(questions, mode, seed),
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
            : run.mode === 'daily' && seed
              ? dailyReplacement(run.dateKey, run.questions, run.index)
              : dailySwapReserve(run.dateKey, run.questions)
        check(reserve.length, 'No eligible replacement')
        run = applySwap(run, reserve).run
        run.questions = ordered(
          run.questions.map((q) => byId.get(q.id)),
          run.mode,
          seed,
        )
      }
    }
    if (b.move === 'next' && initial === 'reveal' && b.index === run.index) run = advanceAfterReveal(run)
    if (run.answers.length > before) {
      if (run.mode === 'daily' && run.answers.length === 12) {
        // One sample per guest. Include Edges and exclude returning daily players.
        if (!db.row('SELECT 1 FROM dailyScores WHERE id=? LIMIT 1', id)) {
          db.sql.exec(
            'INSERT OR IGNORE INTO dailyCalibration VALUES(?,?,?,?,?)',
            id,
            run.dateKey,
            run.answers.filter((a) => a.correct).length,
            Object.values(run.edgesUsed).filter(Boolean).length,
            run.answers.slice(0, 6).filter((a) => a.correct).length,
          )
        }
        db.sql.exec(
          'INSERT OR IGNORE INTO dailyScores VALUES(?,?,?)',
          id,
          run.dateKey,
          run.answers.filter((a) => a.correct).length,
        )
      }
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
    JSON.stringify({ ...run, orderSeed: seed, questions: run.questions.map((q) => q.id) }),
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
