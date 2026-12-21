import assert from 'node:assert/strict'
import { buildDailyLadder, dailyReplacement, dailyEligible } from '../src/lib/select.ts'
import { arrange, dailyPositions } from '../server/order.mjs'
import { QUESTION_BANK as bank, authored, dailyQuestions } from '../src/lib/bank.ts'
assert.equal(new Set(dailyQuestions.map((q) => q.id)).size, dailyQuestions.length)
const prompts = new Set(bank.questions.map((q) => q.prompt.trim().toLowerCase()))
for (const q of authored) {
  assert.ok(q.id.startsWith('original-') && dailyEligible(q) && q.dailyPool !== 'specialist', q.id)
  assert.ok(Number.isInteger(q.difficulty) && q.difficulty >= 1 && q.difficulty <= 12, q.id)
  assert.ok(
    q.choices.length === 4 &&
      new Set(q.choices.map((x) => x.trim().toLowerCase())).size === 4 &&
      q.choices.every((x) => x.trim()),
    q.id,
  )
  assert.ok(Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex <= 3, q.id)
  const key = q.prompt.trim().toLowerCase()
  assert.ok(key && !prompts.has(key) && q.explanation.trim(), q.id)
  prompts.add(key)
}
let specialistDays = 0,
  originalDraws = 0
const last = new Map()
const shortfalls = Array(12).fill(0)
let repeats = 0,
  missing = 0
const strict = bank.questions.length === 6058 || bank.questions.some((q) => q.dailyPool)
if (strict) assert.ok(Array.isArray(bank.starterCategoryIds) && bank.starterCategoryIds.length >= 3)
if (strict)
  for (const q of bank.questions) {
    assert.ok(['universal', 'broad', 'moderate', 'specialist'].includes(q.accessibility), q.id)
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
    assert.ok(dailyEligible(q))
    if (i === 0) assert.ok(list.filter((x) => x.dailyPool === 'specialist').length <= 1)
    if (q.dailyPool === 'specialist') {
      assert.ok(i >= 9)
      specialistDays++
    }
    if (q.id.startsWith('original-')) originalDraws++
    if (day - last.get(q.id) < 180) {
      repeats++
      shortfalls[i]++
    }
    last.set(q.id, day)
    const a = arrange(q, date, i, positions[i])
    assert.equal(a.correctIndex, positions[i])
    assert.equal(a.choices[a.correctIndex], q.choices[q.correctIndex])
    assert.ok(i < 2 || positions[i] !== positions[i - 1] || positions[i] !== positions[i - 2])
    const swap = dailyReplacement(date, list, i)[0]
    if (!swap) missing++
    else assert.ok(dailyEligible(swap) && swap.dailyPool !== 'specialist' && swap.difficulty === i + 1)
  }
}
console.log({
  specialistDays,
  originalDraws,
  unique: last.size,
  shortfallsByTier: shortfalls,
  repeatsWithin180: repeats,
  missingSwaps: missing,
})
assert.equal(missing, 0)
