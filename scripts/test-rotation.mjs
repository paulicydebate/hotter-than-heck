import assert from 'node:assert/strict'
import { rotateCategory } from '../src/lib/categoryRotation.ts'
import bank from '../src/data/question-bank.json' with { type: 'json' }

for (const c of bank.categories) {
  const ids = new Set([c.id])
  for (const parent of ids) for (const child of bank.categories) if (child.parentId === parent) ids.add(child.id)
  const pool = bank.questions.filter(q=>ids.has(q.categoryId))
  const seen = new Set()
  for(let i=0; i<Math.ceil(pool.length/5); i++) {
    const date = new Date(Date.UTC(2026,11,20+i)).toISOString().slice(0,10)
    const draw = rotateCategory(pool,c.id,date)
    assert.deepEqual(draw,rotateCategory([...pool].reverse(),c.id,date))
    assert.equal(new Set(draw).size,5)
    assert.ok(draw.every((q,j)=>!j || draw[j-1].difficulty<=q.difficulty))
    for (const q of draw) {
      if(i < Math.floor(pool.length/5)) assert.ok(!seen.has(q.id))
      seen.add(q.id)
    }
  }
  assert.equal(seen.size,pool.length)
}
console.log('Verified daily rotation in',bank.categories.length,'categories')
