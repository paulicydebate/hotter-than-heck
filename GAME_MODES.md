# Hotter Than Heck game modes

The browser runs solo games. Arena displays the multiplayer design. There is no matchmaking, schedule service, live answer transport or result settlement yet. The [protocol](src/multiplayer/protocol.ts) describes planned lobbies. Never fill seats with bots.

## Question design

Each question needs one unambiguous correct answer and three plausible alternatives. Increase difficulty through the ladder. Allow broad categories and narrow subcategories. Check factual accuracy and clarity separately from the automated schema tests.

## Solo play

| Mode | Questions | On a miss |
| --- | --- | --- |
| Daily Descent | 12 shared daily questions, one per tier. Resets at midnight UTC. | Score zero and continue. |
| Category daily | Five questions from a category and its descendants. | Score zero and continue. |
| Sudden Death Endless | A shuffled ladder with increasing difficulty. | End the run after the first unresolved miss. |

The [score module](src/lib/score.ts) sets a 25-second clock. A correct answer earns half the tier maximum plus a bonus proportional to the remaining time. Wrong answers and expired questions earn zero. Multiplayer should reuse this module.

Each solo Edge is available once per run.

- **Corner Cutter** removes two wrong answers on the opposite diagonal. A and D survive together, or B and C survive together.
- **Double Dip** arms a second attempt for this question. A first wrong choice becomes unavailable. The clock continues. An armed timeout gives up to eight seconds for the second attempt.
- **Swap Question** replaces the current question and resets the clock. The reserve prefers the same tier, then any unused question. An empty reserve leaves the Edge unused.

## Group Head-to-Head

All members of the group answer the same questions. Highest total score wins. A two-player game is one possible group size. The existing design carries the solo Edges into this mode.

Decisions still needed include group limits, joining and starting a game, tie handling, question count, how swaps preserve fairness across the group, and Elo adjustments.

## Scheduled 1 vs 99 Live (1 v X)

One featured player faces 99 real opponents. That makes 100 seats total. Matches run only at scheduled times.

1. Open a scheduled queue. Choose one entrant at random to face the other 99.
2. Score the question. If the featured player answers incorrectly, eliminate them and promote the top-performing crowd member. A correct answer keeps the featured player in place.
3. Eliminate the lowest-scoring portion of the crowd every round. The design allows a single player or a percentage. The exact cut and its order relative to promotion remain open.
4. Continue until only one person remains. A promoted player can win.

The three Edges are fixed.

| Edge | Effect |
| --- | --- |
| Corner Cutter | Apply the solo diagonal rule without submitting an answer. |
| Crowd Call | Lock in the answer chosen by the most other players on this question. Exclude the user of the Edge. |
| Quick Draw | Lock in the first answer submitted by anyone in the lobby for this question, even if wrong. |

Example with submissions B, D, D, A and D in that order. Quick Draw takes B. Crowd Call takes D. Neither consults the correct answer or player rank. The 99 Percenter Elo rank remains separate from Edges.

Before launch, specify the schedule and time zone, unfilled seats, round versus cumulative scores for promotion and cuts, ties and final-two handling, timeouts, who can use each Edge and how often, the Crowd Call cutoff and ties, missing submissions, and speed scoring for copied answers. Define authoritative per-question submission order so a late Quick Draw still uses the first submission. Do not include answers from earlier questions.

## Progress and known limitations

The current app stores career Elo, rank badges, category mastery and achievements locally. The standing is a comparison against a modeled 10,000-player distribution. A live ranked ladder requires authoritative results and persistent player identities.

Daily category selection currently sorts the seeded shuffle by difficulty and unique ID. This cancels the date-dependent order and can repeat the same five questions. Preserve seeded variation within difficulty bands in a future question-selection change.

## Verification

Run `node --experimental-strip-types scripts/test-modes.mjs` to check the preview contracts. These checks do not simulate a network match.
