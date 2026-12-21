/**
 * v2 multiplayer contracts. v1 does not open sockets or invent opponents.
 * Head-to-Head and 1 vs 100 Live will consume these shapes later.
 */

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
export { scoreQuestion, formatPoints, formatResponseTime } from '../lib/score'

export const MULTIPLAYER_V2 = {
  headToHead: {
    title: 'Head-to-Head',
    players: 2,
    bots: false,
  },
  oneVsHundred: {
    title: '1 vs 100 Live',
    players: 101,
    bots: false,
    scheduled: true,
  },
} as const
