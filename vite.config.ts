import { readFileSync } from 'node:fs'
import type { QuestionBank } from './src/lib/types.ts'
const bank: QuestionBank = JSON.parse(readFileSync('src/data/question-bank.json', 'utf8'))
const catalog = bank.categories.map((c) => {
  const ids = new Set([c.id])
  for (const parent of ids)
    for (const child of bank.categories) if (child.parentId === parent) ids.add(child.id)
  return { ...c, count: bank.questions.filter((q) => ids.has(q.categoryId)).length }
})
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  define: { __CATALOG__: JSON.stringify(catalog) },
  plugins: [react()],
})
