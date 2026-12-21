import { hashString, mulberry32, shuffleInPlace } from './rng.ts'
import type { Question } from './types'

/** Five difficulty bands, each with a stable deck and a different draw each UTC day. */
export function rotateCategory(pool: Question[], categoryId: string, dateKey: string): Question[] {
  const sorted = [...pool].sort((a,b) => a.difficulty - b.difficulty || a.id.localeCompare(b.id))
  const count = Math.min(5, sorted.length)
  const day = Math.floor(Date.parse(dateKey + 'T00:00:00Z') / 86400000)
  return Array.from({length: count}, (_, i) => {
    const band = sorted.slice(Math.floor(i*sorted.length/count), Math.floor((i+1)*sorted.length/count))
    const rng = mulberry32(hashString('category-deck-v1-' + categoryId + '-' + i))
    shuffleInPlace(band, rng)
    return band[((day % band.length) + band.length) % band.length]
  })
}
