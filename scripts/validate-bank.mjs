import { readFileSync } from 'node:fs'

const bank = JSON.parse(readFileSync(new URL('../src/data/question-bank.json', import.meta.url), 'utf8'))
const categories = new Map(bank.categories.map((category) => [category.id, category]))
const errors = []
const diffs = {}
const byCat = {}

if (!bank.version || !Array.isArray(bank.categories) || !Array.isArray(bank.questions)) {
  errors.push('Bank is missing version, categories, or questions')
}

function descendantIds(categoryId) {
  const ids = new Set([categoryId])
  const queue = [categoryId]
  while (queue.length > 0) {
    const current = queue.shift()
    for (const child of bank.categories.filter((category) => category.parentId === current)) {
      if (!ids.has(child.id)) {
        ids.add(child.id)
        queue.push(child.id)
      }
    }
  }
  return ids
}

const ids = new Set()
for (const question of bank.questions) {
  if (ids.has(question.id)) errors.push(`Duplicate id ${question.id}`)
  ids.add(question.id)
  if (!Array.isArray(question.choices) || question.choices.length !== 4) errors.push(`${question.id} needs 4 choices`)
  if (new Set(question.choices).size !== 4) errors.push(`${question.id} has duplicate choices`)
  if (question.correctIndex < 0 || question.correctIndex > 3) errors.push(`${question.id} has invalid correctIndex`)
  if (question.difficulty < 1 || question.difficulty > 12) errors.push(`${question.id} has invalid difficulty`)
  if (!categories.has(question.categoryId)) errors.push(`${question.id} has unknown category`)
  diffs[question.difficulty] = (diffs[question.difficulty] ?? 0) + 1
  byCat[question.categoryId] = (byCat[question.categoryId] ?? 0) + 1
}

for (let tier = 1; tier <= 12; tier += 1) {
  if ((diffs[tier] ?? 0) < 2) errors.push(`Difficulty ${tier} needs at least 2 questions for swaps`)
}

for (const category of bank.categories) {
  const idsInBranch = descendantIds(category.id)
  const count = bank.questions.filter((question) => idsInBranch.has(question.categoryId)).length
  const direct = byCat[category.id] ?? 0
  if (count < 5) errors.push(`${category.id} has only ${count} questions after subcategory rollup`)
  if (direct === 0 && category.parentId === null && count === 0) {
    errors.push(`${category.id} is an empty parent category`)
  }
}

const film = bank.categories.find((category) => category.name === 'Film & TV')
if (!film) {
  errors.push('Missing Film & TV parent category')
} else {
  const filmCount = bank.questions.filter((question) => descendantIds(film.id).has(question.categoryId)).length
  const filmDirect = byCat[film.id] ?? 0
  if (filmDirect !== 0) {
    console.log(`Film & TV has ${filmDirect} direct questions`)
  }
  if (filmCount < 5) errors.push(`Film & TV rollup only found ${filmCount} questions`)
}

if (bank.questions.length < 48) errors.push('Question bank needs at least 48 questions')

if (errors.length) {
  console.error(errors.join('\n'))
  process.exit(1)
}

console.log(`OK: ${bank.questions.length} questions, ${bank.categories.length} categories`)
console.log('Difficulty counts', diffs)
if (film) {
  const filmCount = bank.questions.filter((question) => descendantIds(film.id).has(question.categoryId)).length
  console.log(`Film & TV rollup: ${filmCount} questions from child categories`)
}
