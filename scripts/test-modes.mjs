import assert from 'node:assert/strict'
import { MULTIPLAYER_V2 as modes } from '../src/multiplayer/protocol.ts'
import { SOLO_EDGES } from '../src/lib/edges.ts'

const solo = ['Corner Cutter', 'Double Dip', 'Swap Question']
assert.deepEqual(SOLO_EDGES.map(e => e.name), solo)
assert.deepEqual(modes.headToHead.edges.map(e => e.name), solo)
assert.equal(modes.headToHead.sharedQuestions, true)
assert.equal(modes.headToHead.winner, 'highest-total-score')
const live = modes.oneVsX
assert.deepEqual(live.edges.map(e => e.name), ['Corner Cutter', 'Crowd Call', 'Quick Draw'])
assert.deepEqual(live.edges[0], SOLO_EDGES[0])
assert.equal(live.scheduled, true)
assert.equal(live.initialSelection, 'random')
assert.equal(live.featuredMiss, 'eliminate')
assert.equal(live.successor, 'highest-scoring-crowd-member')
assert.equal(live.roundCut, 'lowest-scoring-crowd-members')
assert.equal(live.winner, 'last-player-standing')
assert.equal(live.featuredPlayers, 1)
assert.equal(live.opponents, 99)
assert.equal(live.players, live.featuredPlayers + live.opponents)
assert.equal(live.bots || modes.headToHead.bots, false)
console.log('Solo and Arena mode contracts passed')
