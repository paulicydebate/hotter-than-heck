import { dailyQuestions } from '../src/lib/bank.ts'
// Exercise the Worker request handler, SQL and alarm with an in-memory clock.
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { registerHooks } from 'node:module'
import bank from '../src/data/question-bank.json' with { type: 'json' }
registerHooks({
  resolve(spec, ctx, next) {
    if (spec === 'cloudflare:workers')
      return {
        shortCircuit: true,
        url:
          'data:text/javascript,' +
          encodeURIComponent('export class DurableObject {constructor(ctx,env){this.ctx=ctx;this.env=env}}'),
      }
    return next(spec, ctx)
  },
})
const { Arena } = await import('../server/worker.mjs')
const db = new DatabaseSync(':memory:')
let alarm = null,
  now = Date.UTC(2026, 11, 22, 19, 50)
Date.now = () => now
const storage = {
  sql: {
    exec(sql, ...args) {
      const rows = db.prepare(sql).all(...args)
      return { toArray: () => rows }
    },
  },
  transactionSync(fn) {
    db.exec('BEGIN')
    try {
      const result = fn()
      db.exec('COMMIT')
      return result
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
  },
  getAlarm() {
    return alarm
  },
  setAlarm(t) {
    alarm = t
  },
}
const service = new Arena({ storage }, { SHOW_HOUR_UTC: '20' })
async function call(key, action, data = {}, status = 200) {
  const response = await service.fetch(
    new Request('https://example.test/api/arena', {
      method: 'POST',
      headers: { authorization: 'Bearer ' + key },
      body: JSON.stringify({ action, ...data }),
    }),
  )
  const result = await response.json()
  assert.equal(response.status, status, JSON.stringify(result))
  return result
}
async function tick() {
  assert.ok(alarm > now)
  now = alarm
  alarm = null
  await service.alarm()
}
const a = await call(null, 'register', { name: 'First' })
const b = await call(null, 'register', { name: 'Second' })
await call(null, 'account', {}, 400)
await call(a.key, 'backup', { profile: { version: 1, stats: { elo: 99999 } }, revision: 0 })
await call(a.key, 'backup', { profile: { version: 1, stats: {} }, revision: 0 }, 400)
assert.equal((await call(a.key, 'restore')).profile.stats.elo, 99999)
assert.equal((await call(a.key, 'account')).me.elo, 1000)
const { code } = await call(a.key, 'ranked')
await call(b.key, 'ranked')
await call(b.key, 'start', { code }, 400)
await call(a.key, 'start', { code }, 400)
for (let i = 1; i <= 12; i++) {
  const q = await call(a.key, 'state', { code })
  assert.equal(q.round, i)
  assert.equal(q.question.correct, undefined)
  now += 1000
  await call(a.key, 'submit', {
    code,
    round: i,
    question: q.question.id,
    choice: ((raw) => q.question.choices.indexOf(raw.choices[raw.correctIndex]))(
      bank.questions.find((x) => x.id === q.question.id),
    ),
  })
  await tick()
  if (i < 12) await tick()
}
assert.equal((await call(a.key, 'state', { code })).phase, 'finished')
await service.alarm()
const result = await call(b.key, 'account')
assert.deepEqual(
  result.board.map((p) => p.elo),
  [1016, 984],
)
assert.equal(result.me.games, 1)
assert.equal(result.me.currentRoom, null)
console.log('SQLite settlement, alarm, account isolation and backup conflict checks passed')

const startSolo = () => call(a.key, 'solo', { move: 'start', mode: 'daily' })
const answerSolo = (r) => {
  const q = r.questions[r.index]
  return call(a.key, 'solo', {
    move: 'choice',
    session: r.session,
    index: r.index,
    question: q.id,
    choice: ((raw) => q.choices.indexOf(raw.choices[raw.correctIndex]))(
      dailyQuestions.find((x) => x.id === q.id),
    ),
  })
}
const run = await startSolo()
assert.equal(run.questions[0].correctIndex, undefined)
assert.equal(run.questions[0].explanation, undefined)
assert.deepEqual(run.questions[1], { id: '1' })
assert.equal((await answerSolo(run)).phase, 'reveal')
const after = (await call(a.key, 'account')).me
assert.ok(after.soloElo > 1000)
await answerSolo(await startSolo())
assert.equal((await call(a.key, 'account')).me.soloElo, after.soloElo)
assert.equal(run.orderSeed, undefined)
const peer = await call(b.key, 'solo', { move: 'start', mode: 'daily' })
assert.deepEqual(peer.questions, run.questions)
let play = await startSolo()
play = await call(a.key, 'solo', {
  move: 'swap',
  session: play.session,
  index: 0,
  question: play.questions[0].id,
})
assert.notEqual(play.questions[0].id, run.questions[0].id)
for (let index = 0; index < 12; index++) {
  play = await answerSolo(play)
  assert.equal(play.answers[index].correct, true)
  assert.equal(play.answers[index].choices.length, 4)
  if (index === 0) await call(a.key, 'report', { qid: play.questions[0].id, reason: 'Too hard' })
  play = await call(a.key, 'solo', { move: 'next', index, session: play.session })
}
assert.equal(db.prepare('SELECT correct FROM dailyScores').get().correct, 12)
const sample = db.prepare('SELECT * FROM dailyCalibration').get()
assert.equal(sample.correct, 12)
assert.equal(sample.edges, 1)
assert.equal(sample.firstHalf, 6)
const opts = { listed: true, rounds: 5, seconds: 10, edges: false, category: 'music', low: 1, high: 12 }
const g = await call(a.key, 'create', { options: opts, ranked: true })
assert.equal((await call(b.key, 'account')).rooms[0].code, g.code)
await call(b.key, 'join', { code: g.code })
await call(a.key, 'start', { code: g.code })
await call(b.key, 'submit', { round: 1, code: g.code, edge: 'corner' }, 400)
for (let i = 1; i <= 5; i++) {
  const q = await call(a.key, 'state', { code: g.code })
  assert.equal(q.remaining, 10000)
  assert.equal(bank.questions.find((x) => x.id === q.question.id).categoryPath[0], 'Music')
  await tick()
  if (i < 5) await tick()
}
assert.equal((await call(a.key, 'account')).me.elo, after.elo)
assert.equal((await call(a.key, 'account')).me.games, 1)
console.log('Guest solo redaction, repeat protection and custom match isolation passed')

// Compatibility checks for removed question IDs in cached dailyDeck, active solo runs, and saved multiplayer rooms
db.prepare("UPDATE dailyDeck SET ids=? WHERE day='2026-12-22'").run(
  JSON.stringify(['q-removed-compat', ...dailyQuestions.slice(0, 11).map((q) => q.id)]),
)
const rebuilt = await startSolo()
assert.equal(rebuilt.questions.length, 12)
assert.ok(dailyQuestions.some((q) => q.id === rebuilt.questions[0].id))

const savedSolo = db.prepare('SELECT data FROM solo WHERE id=?').get(a.me.id)
const brokenSolo = JSON.parse(savedSolo.data)
brokenSolo.questions[0] = 'q-removed-compat'
db.prepare('UPDATE solo SET data=? WHERE id=?').run(JSON.stringify(brokenSolo), a.me.id)
await call(a.key, 'solo', { move: 'corner', session: brokenSolo.session, index: 0, question: 'q-removed-compat' }, 400)

const compatRoom = await call(a.key, 'create', { options: { rounds: 5, seconds: 10, edges: true, low: 1, high: 12 } })
await call(b.key, 'join', { code: compatRoom.code })
const storedRoom = JSON.parse(db.prepare('SELECT data FROM rooms WHERE code=?').get(compatRoom.code).data)
storedRoom.deck = ['q-removed-compat', 'q-removed-compat-2', 'q-removed-compat-3', 'q-removed-compat-4', 'q-removed-compat-5']
storedRoom.replacements = ['q-removed-compat-swap', 'q-removed-compat-swap-2', 'q-removed-compat-swap-3', 'q-removed-compat-swap-4', 'q-removed-compat-swap-5']
db.prepare('UPDATE rooms SET data=? WHERE code=?').run(JSON.stringify(storedRoom), compatRoom.code)
const startedCompat = await call(a.key, 'start', { code: compatRoom.code })
assert.ok(bank.questions.some((x) => x.id === startedCompat.question.id))
const swappedCompat = await call(a.key, 'submit', { code: compatRoom.code, round: 1, edge: 'swap' })
assert.ok(bank.questions.some((x) => x.id === swappedCompat.question.id))
for (let i = 1; i <= 5; i++) {
  await tick()
  if (i < 5) await tick()
}
assert.equal((await call(a.key, 'state', { code: compatRoom.code })).phase, 'finished')
console.log('Removed question ID compatibility checks passed')
