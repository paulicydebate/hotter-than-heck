import { arrange } from './order.mjs'
import { scoreQuestion, QUESTION_MS } from '../src/lib/score.ts'
import { cornerCutterEliminations } from '../src/lib/edges.ts'
import bank from '../src/data/question-bank.json' with { type: 'json' }

export const GROUP_ROUNDS = 12
export const CAPACITY = 100
export const CUT = 0.15
const tiers = Array.from({ length: 12 }, (_, i) =>
  bank.questions.filter((q) => q.dailyPool !== 'specialist' && q.difficulty === i + 1),
)
const questions = new Map(bank.questions.map((q) => [q.id, q]))
const random = (n) => Math.floor((crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296) * n)
export function check(ok, message) {
  if (!ok) throw new RangeError(message)
}
export function room(code, scheduled, now) {
  return {
    orderSeed: crypto.randomUUID(),
    code,
    scheduled,
    kind: scheduled ? 'show' : 'custom',
    phase: 'lobby',
    round: 0,
    players: [],
    history: [],
    featured: null,
    deadline: scheduled || now + 30 * 60000,
  }
}
export function seat(m, person) {
  check(m.phase === 'lobby' && m.players.length < CAPACITY, 'Lobby closed')
  check(!m.players.some((p) => p.id === person.id), 'Already seated')
  m.players.push({ id: person.id, name: person.name, points: 0, time: 0, used: [], out: 0 })
}
function draw(m, tier) {
  let pool = tiers[tier - 1].filter((q) => !m.history.includes(q.id))
  if (!pool.length) pool = tiers[tier - 1].filter((q) => q.id !== m.question)
  const q = pool[random(pool.length)]
  m.history.push(q.id)
  return q.id
}
const question = (m, p) => arrange(questions.get(p.swap || m.question), m.orderSeed, m.round)
function nextRound(m, now) {
  m.round++
  m.phase = 'answer'
  m.start = now
  m.deadline = now + (m.options?.seconds * 1000 || QUESTION_MS)
  m.sequence = 0
  m.tier = Math.min(12, m.round)
  const planned = m.deck?.[m.round - 1]
  m.question = planned && questions.has(planned) ? planned : draw(m, m.tier)
  const base = questions.get(m.question)
  m.tier = m.options?.category ? (base.categoryDifficulty ?? base.difficulty) : base.difficulty
  for (const p of m.players)
    Object.assign(p, { answer: null, miss: null, armed: false, cut: [], swap: null, copy: null, earned: 0 })
}
export function start(m, now) {
  check(m.phase === 'lobby', 'Already started')
  if (m.scheduled) {
    check(now >= m.scheduled, 'Wait for the scheduled start')
    if (m.players.length < 10) {
      m.phase = 'cancelled'
      return
    }
    m.featured = m.players[random(m.players.length)].id
  } else check(m.players.length >= 2, 'Invite at least one other player')
  nextRound(m, now)
}
function submissions(m) {
  return m.players.filter((p) => p.answer && !p.copy).sort((a, b) => a.answer.order - b.answer.order)
}
export function submit(m, id, body, now) {
  const p = m.players.find((player) => player.id === id)
  check(p && !p.out && m.phase === 'answer' && body.round === m.round && now < m.deadline, 'Round closed')
  check(!p.answer && !p.copy, 'Answer already locked')
  const q = question(m, p)
  check(q, 'Question unavailable')
  if (body.edge !== undefined) {
    check(
      m.options?.edges !== false &&
        (!m.scheduled || (m.featured === id && m.players.filter((player) => !player.out).length > 2)),
      'Edges unavailable',
    )
    const e = body.edge
    check(!p.used.includes(e), 'Already used')
    if (e === 'corner') p.cut = cornerCutterEliminations(q.correctIndex)
    else if (!m.scheduled && e === 'double') p.armed = true
    else if (!m.scheduled && e === 'swap') {
      const planned = m.replacements?.[m.round - 1]
      p.swap = planned && questions.has(planned) ? planned : draw(m, m.tier)
      p.miss = null
      p.cut = []
    } else if (m.scheduled && m.featured === id && (e === 'crowd-call' || e === 'quick-draw')) {
      p.copy = e
      p.copyAt = now
    } else check(false, 'Unavailable Edge')
    p.used.push(e)
    return
  }
  const choice = body.choice
  check(
    body.question === q.id &&
      Number.isInteger(choice) &&
      choice >= 0 &&
      choice < 4 &&
      !p.cut.includes(choice) &&
      p.miss !== choice,
    'Invalid selection',
  )
  if (p.armed && choice !== q.correctIndex) {
    p.armed = false
    p.miss = choice
    return
  }
  p.answer = { choice, at: now, order: ++m.sequence }
}
function resolveCopies(m) {
  const votes = submissions(m)
  for (const p of m.players.filter((p) => p.copy)) {
    const others = votes.filter((v) => v.id !== p.id)
    if (!others.length) continue
    let first = others[0].answer
    if (p.copy === 'crowd-call') {
      const counts = [0, 0, 0, 0]
      for (const v of others) counts[v.answer.choice]++
      first = others.find((v) => counts[v.answer.choice] === Math.max(...counts)).answer
    }
    p.answer = { choice: first.choice, at: Math.max(first.at, p.copyAt) }
  }
}
const best = (a, b) => b.points - a.points || a.time - b.time || a.id.localeCompare(b.id)
export function standings(m) {
  return [...m.players].sort((a, b) => (b.out || Infinity) - (a.out || Infinity) || best(a, b))
}
function grade(m, now) {
  resolveCopies(m)
  const active = m.players.filter((p) => !p.out)
  for (const p of active) {
    const elapsed = (p.answer?.at ?? m.deadline) - m.start
    const q = question(m, p)
    const correct = q ? p.answer?.choice === q.correctIndex : false
    p.earned = scoreQuestion({
      tier: m.tier,
      correct,
      durationMs: m.deadline - m.start,
      responseMs: elapsed,
    }).points
    p.points += p.earned
    p.time += elapsed
  }
  if (m.scheduled) {
    const one = active.find((p) => p.id === m.featured)
    const crowd = active.filter((p) => p !== one).sort(best)
    if (active.length === 2) {
      m.idleFinals = active.every((p) => !p.answer) ? (m.idleFinals || 0) + 1 : 0
      if (m.idleFinals >= 3) {
        m.phase = 'cancelled'
        return
      }
      // Sudden death: only a single correct answer ends the duel.
      if (Boolean(one.earned) !== Boolean(crowd[0].earned)) {
        const loser = one.earned ? crowd[0] : one
        loser.out = m.round
        if (loser === one) m.featured = crowd[0].id
      }
    } else {
      if (!one.earned) {
        one.out = m.round
        const promoted = crowd.shift()
        m.featured = promoted.id
        promoted.used = []
      }
      const count = Math.min(crowd.length - 1, Math.ceil((m.cutRate ?? CUT) * crowd.length))
      for (let i = 0; i < count; i++) crowd.pop().out = m.round
    }
  }
  const done = m.scheduled
    ? active.filter((p) => !p.out).length === 1
    : m.round === (m.options?.rounds ?? GROUP_ROUNDS)
  m.phase = done ? 'finished' : 'reveal'
  m.deadline = now + 5000
}
// One transition at a time. A late alarm never shortens the next question.
export function advance(m, now) {
  if (now < m.deadline) return false
  if (m.phase === 'lobby') {
    if (m.scheduled) start(m, now)
    else m.phase = 'cancelled'
  } else if (m.phase === 'answer') grade(m, now)
  else if (m.phase === 'reveal') nextRound(m, now)
  else return false
  return true
}

export function ratings(m, accounts) {
  const order = standings(m)
  return order.map((p, i) => {
    let change = 0
    const rating = accounts.get(p.id)
    for (const [j, other] of order.entries()) {
      if (i === j) continue
      const expected = 1 / (1 + 10 ** ((accounts.get(other.id) - rating) / 400))
      const tie = p.out === other.out && p.points === other.points && p.time === other.time
      change += (tie ? 0.5 : i < j ? 1 : 0) - expected
    }
    return { id: p.id, delta: Math.round((32 * change) / (order.length - 1)) }
  })
}

export function view(m, id, now) {
  const p = m.players.find((player) => player.id === id)
  check(p, 'Not seated')
  const q = question(m, p)
  const reveal = m.phase === 'reveal' || m.phase === 'finished'
  const order = standings(m)
  const first = order[0]
  return {
    code: m.code,
    phase: m.phase,
    round: m.round,
    scheduled: m.scheduled,
    kind: m.kind,
    options: m.options,
    cutRate: m.cutRate,
    featured: m.featured,
    host: m.players[0]?.id === id,
    remaining: Math.max(0, m.deadline - now),
    players: order.map(({ id, name, points, out, delta, time }) => ({
      id,
      name,
      points,
      out,
      delta,
      winner: m.phase === 'finished' && !out && points === first.points && time === first.time,
    })),
    me: {
      out: p.out,
      cut: p.cut,
      armed: p.armed,
      used: p.used,
      miss: p.miss,
      choice: p.answer?.choice,
      copy: p.copy,
      earned: p.earned,
    },
    question:
      q && (!p.out || reveal || m.scheduled)
        ? { id: q.id, prompt: q.prompt, choices: q.choices, correct: reveal ? q.correctIndex : undefined }
        : undefined,
  }
}
