import { hashString, mulberry32, shuffleInPlace } from '../src/lib/rng.ts'

// Seed is stored server-side. A swap inherits the slot's answer position.
export function dailyPositions(seed) {
  const rng = mulberry32(hashString('positions-' + seed))
  for (;;) {
    const positions = [0, 0, 1, 1, 2, 2, 3, 3]
    while (positions.length < 12) {
      const next = Math.floor(rng() * 4)
      if (positions.filter((n) => n === next).length < 4) positions.push(next)
    }
    shuffleInPlace(positions, rng)
    if (!positions.some((x, i) => i > 1 && x === positions[i - 1] && x === positions[i - 2])) return positions
  }
}

export function arrange(q, seed, slot, target) {
  if (!seed || !q) return q
  const rng = mulberry32(hashString(JSON.stringify([seed, slot, q.id])))
  const order = shuffleInPlace([0, 1, 2, 3], rng)
  if (target !== undefined) {
    const i = order.indexOf(q.correctIndex)
    ;[order[i], order[target]] = [order[target], order[i]]
  }
  return { ...q, choices: order.map((i) => q.choices[i]), correctIndex: order.indexOf(q.correctIndex) }
}
