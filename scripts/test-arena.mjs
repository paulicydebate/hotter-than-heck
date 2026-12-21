import assert from 'node:assert/strict'
import { room, seat, submit, view, start, advance, ratings, standings } from '../server/match.mjs'
import bank from '../src/data/question-bank.json' with { type: 'json' }
const make = (count, scheduled) => {
  const m = room('TEST', scheduled, 0)
  for (let i = 0; i < count; i++) seat(m, { id: String(i), name: 'P' + i })
  return m
}
const answer = (m) => {
  const q = bank.questions.find((x) => x.id === m.question)
  const player = m.players.find((p) => !p.swap)
  return view(m, player.id, m.start).question.choices.indexOf(q.choices[q.correctIndex])
}
const choose = (m, id, choice, ms = 800) =>
  submit(m, id, { choice, question: m.question, round: m.round }, m.start + ms)
const edge = (m, id, e) => submit(m, id, { edge: e, round: m.round }, m.start + 300)
const tick = (m) => advance(m, m.deadline)
const g = make(3, null)
start(g, 100)
assert.equal(view(g, '0', 101).question.correct, undefined)
assert.throws(() => choose(g, '0', 0, 25000))
edge(g, '0', 'double')
choose(g, '0', (answer(g) + 1) % 4)
assert.equal(g.players[0].answer, null)
edge(g, '1', 'corner')
assert.equal(g.players[1].cut.length, 2)
assert.throws(() => choose(g, '1', g.players[1].cut[0]))
edge(g, '2', 'swap')
assert.notEqual(view(g, '2', 101).question.id, g.question)
while (g.phase !== 'finished') {
  choose(g, '0', answer(g), 1000)
  assert.throws(() => choose(g, '0', answer(g)))
  choose(g, '1', answer(g), 2000)
  tick(g)
  if (g.phase === 'reveal') tick(g)
}
assert.equal(g.round, 12)
assert.equal(standings(g)[0].id, '0')
assert.deepEqual(
  ratings(g, new Map(g.players.map((p) => [p.id, 1000]))).map((p) => p.delta),
  [16, 0, -16],
)
const short = make(9, 1000)
tick(short)
assert.equal(short.phase, 'cancelled')
const m = make(100, 1000)
assert.throws(() => start(m, 999))
tick(m)
const initial = m.featured
const crowd = m.players.filter((p) => p.id !== initial)
assert.throws(() => edge(m, crowd[0].id, 'crowd-call'))
const wrong = (answer(m) + 1) % 4
choose(m, crowd[0].id, wrong, 50)
edge(m, initial, 'quick-draw')
choose(m, crowd[1].id, answer(m))
tick(m)
assert.equal(m.featured, crowd[1].id)
assert.equal(m.players.find((p) => p.id === initial).answer.choice, wrong)
assert.equal(m.players.filter((p) => !p.out).length, 84)
tick(m)
edge(m, m.featured, 'crowd-call')
const voters = m.players.filter((p) => !p.out && p.id !== m.featured)
choose(m, voters[0].id, (answer(m) + 1) % 4)
for (const p of voters.slice(1, 4)) choose(m, p.id, answer(m))
tick(m)
assert.equal(m.featured, crowd[1].id)
assert.ok(crowd[1].earned > 0)
while (m.phase !== 'finished') {
  tick(m)
  choose(m, m.featured, answer(m))
  tick(m)
}
assert.equal(m.players.filter((p) => !p.out).length, 1)
assert.equal(standings(m)[0].id, m.featured)
console.log('Group match and scheduled field passed.', m.round, 'show rounds')
const duel = make(10, 1000)
duel.cutRate = 1
tick(duel)
choose(duel, duel.featured, answer(duel))
tick(duel)
const finalists = duel.players.filter((p) => !p.out)
assert.equal(finalists.length, 2)
tick(duel)
assert.throws(() => edge(duel, duel.featured, 'corner'))
for (const p of finalists) choose(duel, p.id, answer(duel))
tick(duel)
assert.equal(duel.phase, 'reveal')
tick(duel)
choose(duel, finalists[1].id, answer(duel))
tick(duel)
assert.equal(duel.phase, 'finished')
assert.equal(standings(duel)[0].id, finalists[1].id)
