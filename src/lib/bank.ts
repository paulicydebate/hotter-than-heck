import originals from '../data/question-bank-authored.json' with { type: 'json' }
import rawBank from '../data/question-bank.json' with { type: 'json' }
import type { Category, Question, QuestionBank } from './types'

export const QUESTION_BANK = rawBank as QuestionBank

export function getCategory(id: string): Category | undefined {
  return QUESTION_BANK.categories.find((category) => category.id === id)
}

export function childCategories(parentId: string | null): Category[] {
  return QUESTION_BANK.categories.filter((category) => category.parentId === parentId)
}

export function descendantIds(categoryId: string): Set<string> {
  const ids = new Set<string>([categoryId])
  const queue = [categoryId]
  while (queue.length > 0) {
    const current = queue.shift()
    if (!current) break
    for (const child of childCategories(current)) {
      if (!ids.has(child.id)) {
        ids.add(child.id)
        queue.push(child.id)
      }
    }
  }
  return ids
}

export function questionsForCategory(categoryId: string): Question[] {
  const ids = descendantIds(categoryId)
  return QUESTION_BANK.questions
    .filter((question) => ids.has(question.categoryId))
    .map((q) => ({ ...q, difficulty: q.categoryDifficulty ?? q.difficulty }))
}

export function categoryLabel(question: Question): string {
  return question.categoryPath[question.categoryPath.length - 1] ?? question.categoryPath[0] ?? 'Trivia'
}

// Only Daily Descent uses the private originals. Topic decks keep their original scope.
export const authored: Question[] = (originals as unknown as Question[]).map((q) => {
  const categoryPath: string[] = []
  let category = getCategory(q.categoryId)
  if (!category) throw Error('Unknown authored category for ' + q.id)
  while (category) {
    categoryPath.unshift(category.name)
    category = category.parentId ? getCategory(category.parentId) : undefined
  }
  return { ...q, categoryPath }
})
export const dailyQuestions = [...authored, ...QUESTION_BANK.questions]
