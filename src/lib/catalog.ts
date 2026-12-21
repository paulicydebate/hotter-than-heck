import type { Category } from './types'
declare const __CATALOG__: (Category & { count: number })[]
export const categories = __CATALOG__
export const getCategory = (id: string) => categories.find((c) => c.id === id)
export const childCategories = (parent: string | null) => categories.filter((c) => c.parentId === parent)
