import assert from 'node:assert/strict'
import { buildDailyLadder, dailyReplacement } from '../src/lib/select.ts'
import { arrange, dailyPositions } from '../server/order.mjs'
import { QUESTION_BANK as bank } from '../src/lib/bank.ts'
const last = new Map()
const shortfalls = Array(12).fill(0)
let repeats = 0,
  missing = 0
const strict = bank.questions.length === 6058 || bank.questions.some((q) => q.dailyPool)
if (strict) assert.ok(Array.isArray(bank.starterCategoryIds) && bank.starterCategoryIds.length >= 3)
if (strict)
  for (const q of bank.questions) {
    assert.ok(['starter', 'general', 'specialist'].includes(q.dailyPool), q.id)
    assert.ok(
      Number.isInteger(q.categoryDifficulty) && q.categoryDifficulty >= 1 && q.categoryDifficulty <= 12,
      q.id,
    )
    if (q.dailyPool === 'starter')
      assert.ok(q.difficulty <= 3 && bank.starterCategoryIds.includes(q.categoryId), q.id)
    if (q.dailyPool === 'general') assert.ok(q.difficulty > 3, q.id)
  }
for (let day = 0; day < 365; day++) {
  const date = new Date(Date.UTC(2027, 0, 1 + day)).toISOString().slice(0, 10)
  const list = buildDailyLadder(date, last)
  const domains = list.map((q) => q.categoryPath[0])
  assert.equal(new Set(list.map((q) => q.categoryId)).size, 12)
  assert.ok(new Set(domains).size >= 8)
  const positions = dailyPositions(date)
  for (let i = 0; i < 4; i++) assert.ok([2, 3, 4].includes(positions.filter((x) => x === i).length))
  for (const [i, q] of list.entries()) {
    assert.equal(q.difficulty, i + 1)
    assert.notEqual(domains[i], domains[i - 1])
    assert.ok(domains.filter((d) => d === domains[i]).length <= 2)
    if (strict) assert.equal(q.dailyPool, i < 3 ? 'starter' : 'general')
    if (day - last.get(q.id) < 180) {
      repeats++
      shortfalls[i]++
    }
    last.set(q.id, day)
    const a = arrange(q, date, i, positions[i])
    assert.equal(a.correctIndex, positions[i])
    assert.equal(a.choices[a.correctIndex], q.choices[q.correctIndex])
    assert.ok(i < 2 || positions[i] !== positions[i - 1] || positions[i] !== positions[i - 2])
    if (!dailyReplacement(date, list, i).length) missing++
  }
}
console.log({
  unique: last.size,
  shortfallsByTier: shortfalls,
  repeatsWithin180: repeats,
  missingSwaps: missing,
})
assert.equal(missing, 0)
