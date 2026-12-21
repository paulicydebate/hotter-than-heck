export type SoloEdgeId = 'corner' | 'double' | 'swap'

export type OneVsXEdgeId = 'crowd-call' | 'ninety-nine' | 'quick-draw'

export type EdgeDef<T extends string> = {
  id: T
  name: string
  description: string
}

export const SOLO_EDGES: EdgeDef<SoloEdgeId>[] = [
  {
    id: 'corner',
    name: 'Corner Cutter',
    description: 'Cuts the opposite diagonal, leaving the correct answer and the choice across from it.',
  },
  {
    id: 'double',
    name: 'Double Dip',
    description: 'Allows a second guess on the current question.',
  },
  {
    id: 'swap',
    name: 'Swap Question',
    description: 'Replaces the current question with another of the same tier.',
  },
]

export const ONE_VS_X_EDGES: EdgeDef<OneVsXEdgeId>[] = [
  {
    id: 'crowd-call',
    name: 'Crowd Call',
    description: 'Locks in the most common answer from the crowd.',
  },
  {
    id: 'ninety-nine',
    name: '99 Percenter',
    description: 'Locks in the answer of the current top scorer in the lobby.',
  },
  {
    id: 'quick-draw',
    name: 'Quick Draw',
    description: 'Submits the same answer as whoever answered fastest on that question, right or wrong.',
  },
]

/** A/D share one diagonal; B/C share the other. */
export function cornerCutterEliminations(correctIndex: number): [number, number] {
  return correctIndex === 0 || correctIndex === 3 ? [1, 2] : [0, 3]
}

export function cornerCutterSurvivors(correctIndex: number): [number, number] {
  return correctIndex === 0 || correctIndex === 3 ? [0, 3] : [1, 2]
}
