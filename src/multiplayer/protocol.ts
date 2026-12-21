/**
 * v2 multiplayer contracts. v1 does not open sockets or invent opponents.
 * Group Head-to-Head and 1 vs 99 Live will consume these shapes later.
 */

import { ONE_VS_X_EDGES, SOLO_EDGES } from '../lib/edges.ts'

export type MultiplayerMode = 'h2h' | 'one-vs-x'

export type LobbyKind = 'scheduled-live' | 'group'

export type PlayerSeat = {
  playerId: string
  displayName: string
  elo: number
}

export type LiveLobby = {
  id: string
  seats: PlayerSeat[]
  filledWithBots: false
} & (
  | { mode: 'h2h'; kind: 'group'; startsAt?: string }
  | { mode: 'one-vs-x'; kind: 'scheduled-live'; startsAt: string; featuredPlayerId: string }
)

export type MatchQuestionEvent = {
  matchId: string
  questionId: string
  deadlineAt: string
}

/** v2 matches must score with the same shared formula as solo play. */
export { scoreQuestion, formatPoints, formatResponseTime, maxPointsForTier, TIER_MAX_POINTS } from '../lib/score.ts'
export { ONE_VS_X_EDGES, SOLO_EDGES, cornerCutterEliminations } from '../lib/edges.ts'

export const MULTIPLAYER_V2 = {
  headToHead: {
    title: 'Group Head-to-Head',
    sharedQuestions: true,
    winner: 'highest-total-score',
    bots: false,
    edges: SOLO_EDGES,
  },
  oneVsX: {
    title: '1 vs 99 Live',
    shortTitle: '1 vs X',
    players: 100,
    featuredPlayers: 1,
    opponents: 99,
    initialSelection: 'random',
    featuredMiss: 'eliminate',
    successor: 'highest-scoring-crowd-member',
    roundCut: 'lowest-scoring-crowd-members',
    winner: 'last-player-standing',
    bots: false,
    scheduled: true,
    edges: ONE_VS_X_EDGES,
  },
} as const

