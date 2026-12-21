import bank from '../src/data/question-bank.json' with { type: 'json' }

export function showTime(now, hour = 20, days = '2,4,6') {
  const slot = new Date(now)
  slot.setUTCHours(Number(hour), 0, 0, 0)
  const allowed = days.split(',').map(Number)
  for (let i = 0; i < 8; i++) {
    if (+slot > now && allowed.includes(slot.getUTCDay())) return +slot
    slot.setUTCDate(slot.getUTCDate() + 1)
  }
  throw new RangeError('Invalid show schedule')
}

export function custom(m, options = {}) {
  const {
    rounds = 12,
    seconds = 25,
    category = '',
    low = 1,
    high = 12,
    edges = true,
    listed = false,
  } = options
  if (
    ![5, 10, 12, 20].includes(rounds) ||
    ![10, 15, 25, 40].includes(seconds) ||
    ![low, high].every(Number.isInteger) ||
    low < 1 ||
    high > 12 ||
    low > high ||
    typeof edges !== 'boolean' ||
    typeof listed !== 'boolean' ||
    typeof category !== 'string'
  )
    throw new RangeError('Invalid match settings')
  const categories = new Set([category])
  for (const id of categories) for (const c of bank.categories) if (c.parentId === id) categories.add(c.id)
  const source = category
    ? bank.questions.map((q) => ({ ...q, difficulty: q.categoryDifficulty ?? q.difficulty }))
    : bank.questions.filter((q) => q.dailyPool !== 'specialist')
  const pool = source.filter(
    (q) => (!category || categories.has(q.categoryId)) && q.difficulty >= low && q.difficulty <= high,
  )
  if (pool.length < rounds + (edges ? 1 : 0))
    throw new RangeError('Too few questions. Widen the tier range or shorten the match.')
  const deck = []
  for (let i = 0; i < rounds; i++) {
    const target = low + Math.round(((high - low) * i) / (rounds - 1))
    let closest = Infinity,
      choices = []
    for (const q of pool) {
      const d = Math.abs(q.difficulty - target)
      if (d < closest) {
        closest = d
        choices = []
      }
      if (d === closest) choices.push(q)
    }
    const picked = choices[Math.floor(Math.random() * choices.length)]
    pool.splice(pool.indexOf(picked), 1)
    deck.push(picked.id)
  }
  m.options = { rounds, seconds, category, low, high, edges, listed }
  m.deck = deck
  m.replacements = deck.map((id) => {
    const tier = source.find((q) => q.id === id).difficulty
    const sorted = pool.slice().sort((a, b) => Math.abs(a.difficulty - tier) - Math.abs(b.difficulty - tier))
    return sorted[0]?.id
  })
}
