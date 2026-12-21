import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(root, 'src/lib/edges.ts'), 'utf8')

function cornerCutterEliminations(correctIndex) {
  return correctIndex === 0 || correctIndex === 3 ? [1, 2] : [0, 3]
}

function cornerCutterSurvivors(correctIndex) {
  return correctIndex === 0 || correctIndex === 3 ? [0, 3] : [1, 2]
}

const errors = []

if (!source.includes("return correctIndex === 0 || correctIndex === 3 ? [1, 2] : [0, 3]")) {
  errors.push('edges.ts elimination rule drifted from the Corner Cutter spec')
}
if (!source.includes("return correctIndex === 0 || correctIndex === 3 ? [0, 3] : [1, 2]")) {
  errors.push('edges.ts survivor rule drifted from the Corner Cutter spec')
}

for (const correct of [0, 3]) {
  const eliminated = cornerCutterEliminations(correct)
  const survivors = cornerCutterSurvivors(correct)
  if (eliminated.join(',') !== '1,2') errors.push(`A/D correct ${correct} should eliminate B,C`)
  if (survivors.join(',') !== '0,3') errors.push(`A/D correct ${correct} should leave A,D`)
  if (!survivors.includes(correct)) errors.push(`correct ${correct} must survive`)
}

for (const correct of [1, 2]) {
  const eliminated = cornerCutterEliminations(correct)
  const survivors = cornerCutterSurvivors(correct)
  if (eliminated.join(',') !== '0,3') errors.push(`B/C correct ${correct} should eliminate A,D`)
  if (survivors.join(',') !== '1,2') errors.push(`B/C correct ${correct} should leave B,C`)
  if (!survivors.includes(correct)) errors.push(`correct ${correct} must survive`)
}

if (errors.length) {
  console.error(errors.join('\n'))
  process.exit(1)
}

console.log('Corner Cutter diagonal checks passed')
