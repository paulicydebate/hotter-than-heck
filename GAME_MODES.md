# Hotter Than Heck game modes

All modes use the Worker. Guests receive an anonymous browser key when starting play or opening Arena. Back up the key privately to reuse the identity elsewhere. Arena needs the [Worker and Durable Object](ARENA.md). These multiplayer defaults are for staging and playtesting. No bot seats.

## Question design

Each question needs one unambiguous correct answer and three plausible alternatives. Increase difficulty through the ladder. Allow broad categories and narrow subcategories. Check factual accuracy and clarity separately from the automated schema tests.

## Solo play

| Mode | Questions | On a miss |
| --- | --- | --- |
| Daily Descent | 12 shared daily questions, one per tier. Resets at midnight UTC. | Score zero and continue. |
| Category daily | Five questions from a category and its descendants. | Score zero and continue. |
| Sudden Death Endless | A shuffled ladder with increasing difficulty. | End the run after the first unresolved miss. |

The [score module](src/lib/score.ts) sets a 25-second clock. A correct answer earns half the tier maximum plus a bonus proportional to the remaining time. Wrong answers and expired questions earn zero. Multiplayer uses this module.

Each solo Edge is available once per run.

- **Corner Cutter** removes two wrong answers on the opposite diagonal. A and D survive together, or B and C survive together.
- **Double Dip** arms a second attempt for this question. A first wrong choice becomes unavailable. The clock continues. An armed timeout gives up to eight seconds for the second attempt.
- **Swap Question** replaces the current question and resets the clock. The reserve prefers the same tier, then any unused question. An empty reserve leaves the Edge unused.

## Custom group matches

The host chooses private code or public listing, category or subcategory, difficulty range, 5/10/12/20 rounds, 10/15/25/40 seconds, and whether Edges are enabled. Require enough questions to avoid repeats and reserve a replacement if Edges are on. Swaps change the user's prompt while retaining the shared tier value and clock. Highest total wins. Lower total response time breaks ties. Exact ties share victory. These rooms cannot change ratings.

## Ranked Duel

Server matchmaking pairs the next two entrants automatically. Twelve questions, 25 seconds per round, increasing difficulty, and the solo Edges. The host cannot choose rules or opponents.

## Scheduled 1 vs 99 Live (1 v X)

A 15-minute queue admits 10–100 real players. No fillers. Below 10 the event cancels. Defaults in wrangler.jsonc are Tuesday, Thursday and Saturday at 20:00 UTC. SHOW_DAYS_UTC uses Sunday 0 through Saturday 6. SHOW_HOUR_UTC sets the hour. SHOW_CUT_PERCENT defaults to 15 and is locked when the lobby opens.

1. Pick one entrant at random. Only this player has show Edges.
2. A miss or timeout eliminates the featured player and promotes the highest cumulative crowd scorer, with three fresh Edges. Lower total response time breaks score ties, then player ID.
3. Cut the lowest-scoring fraction of the remaining crowd, rounding up and preserving two finalists. Eliminated players can watch.
4. The final two play without Edges until exactly one answers correctly. Three consecutive rounds with no submissions cancel an abandoned duel.

The three Edges are fixed.

| Edge | Effect |
| --- | --- |
| Corner Cutter | Apply the solo diagonal rule without submitting an answer. |
| Crowd Call | Lock in the answer chosen by the most other players on this question. Exclude the user of the Edge. |
| Quick Draw | Lock in the first answer submitted by anyone in the lobby for this question, even if wrong. |

Example with submissions B, D, D, A and D in that order. Quick Draw takes B. Crowd Call takes D. Neither consults the correct answer or player rank. The 99 Percenter Elo rank remains separate from Edges.

Copy Edges lock immediately and resolve at the deadline. Crowd Call breaks ties by earliest submission among the tied choices. No submissions means no answer.

## Ratings

Arena shows the arithmetic mean of three ratings. Each begins at 1,000. Keep previous competitive Elo as Ranked Duel Elo on upgrade. The show and solo ratings start fresh. Solo counts each distinct question at most once per UTC day. Ranked and Show use their own match Elo with K=32 averaged across opponents. Existing device career statistics and badges are separate from the server leaderboard.

Category dailies draw one question from each of five ascending difficulty bands. A band cycles through its shuffled deck before repeating. The deck is deterministic for a given category and bank. UTC midnight advances all decks by one.

## Verification

Run `node --experimental-strip-types scripts/test-modes.mjs` to check the preview contracts. These checks do not simulate a network match.
