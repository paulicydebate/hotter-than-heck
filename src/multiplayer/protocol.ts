/**
 * v2 multiplayer contracts. v1 does not open sockets or invent opponents.
 * Head-to-Head and 1 vs 100 Live will consume these shapes later.
 */

import { ONE_VS_X_EDGES, SOLO_EDGES } from '../lib/edges'

export type MultiplayerMode = 'h2h' | 'one-vs-hundred'

export type LobbyKind = 'scheduled-live'

export type PlayerSeat = {
  playerId: string
  displayName: string
  elo: number
}

export type LiveLobby = {
  id: string
  kind: LobbyKind
  mode: MultiplayerMode
  startsAt: string
  seats: PlayerSeat[]
  filledWithBots: false
}

export type MatchQuestionEvent = {
  matchId: string
  questionId: string
  deadlineAt: string
}

/** v2 matches must score with the same shared formula as solo play. */
export { scoreQuestion, formatPoints, formatResponseTime, maxPointsForTier, TIER_MAX_POINTS } from '../lib/score'
export { ONE_VS_X_EDGES, SOLO_EDGES, cornerCutterEliminations } from '../lib/edges'

export const MULTIPLAYER_V2 = {
  headToHead: {
    title: 'Head-to-Head',
    players: 2,
    bots: false,
    edges: SOLO_EDGES,
  },
  oneVsHundred: {
    title: '1 vs 100 Live',
    shortTitle: '1 vs X',
    players: 101,
    bots: false,
    scheduled: true,
    edges: ONE_VS_X_EDGES,
  },
} as const
