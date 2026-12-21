# Hotter Than Heck game modes

The browser runs solo games. Arena needs the [Worker and Durable Object](ARENA.md). These multiplayer defaults are for staging and playtesting. No bot seats.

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

## Group Head-to-Head

All members of the group answer the same questions. Highest total score wins. A two-player game is one possible group size. The existing design carries the solo Edges into this mode.

The host shares a room code and starts with 2–100 players. The lobby expires after 30 minutes. Twelve rounds share one question per tier. Each Edge is available once. Swap replaces only the user's question at the same difficulty and keeps the common deadline. Double Dip allows a second submitted choice within the shared clock. Total response time breaks score ties. Equal scores and time share victory.

## Scheduled 1 vs 99 Live (1 v X)

One featured player faces 99 real opponents. That makes 100 seats total. Matches run only at scheduled times.

1. Open a scheduled queue. Choose one entrant at random to face the other 99.
2. Score the question. If the featured player answers incorrectly, eliminate them and promote the top-performing crowd member. A correct answer keeps the featured player in place.
3. Eliminate the lowest-scoring portion of the crowd every round. After promotion, cut 15% of the remaining crowd, rounded up. Promotion protects a final challenger when the featured player misses.
4. Continue until only one person remains. A promoted player can win.

The three Edges are fixed.

| Edge | Effect |
| --- | --- |
| Corner Cutter | Apply the solo diagonal rule without submitting an answer. |
| Crowd Call | Lock in the answer chosen by the most other players on this question. Exclude the user of the Edge. |
| Quick Draw | Lock in the first answer submitted by anyone in the lobby for this question, even if wrong. |

Example with submissions B, D, D, A and D in that order. Quick Draw takes B. Crowd Call takes D. Neither consults the correct answer or player rank. The 99 Percenter Elo rank remains separate from Edges.

Staging runs at 20:00 UTC each day with a 15-minute queue. A short lobby cancels without a rating change. Incorrect or missing answers score zero. Rank players by cumulative points, then lower cumulative response time, then player ID for deterministic promotion. Only the featured player has show Edges. Each is usable once per account per match. Copy Edges lock immediately and resolve at the deadline. Crowd Call breaks ties by earliest submission among the tied choices. No submissions means no answer. A copied answer uses the later of Edge activation and the first submission of the copied choice.

## Ratings and progress

Solo ratings remain local and compare with a modeled 10,000-player distribution. Online accounts have separate Elo beginning at 1,000. Each completed match compares each player against every other player using a 400-point logistic scale and K=32 averaged over opponents, rounded per player. Later elimination ranks higher. Points and then response time break same-round ties. The board shows up to 20 players who have finished matches. Manual solo backups cannot change competitive Elo.

Category dailies draw one question from each of five ascending difficulty bands. A band cycles through its shuffled deck before repeating. The deck is deterministic for a given category and bank. UTC midnight advances all decks by one.

## Verification

Run `node --experimental-strip-types scripts/test-modes.mjs` to check the preview contracts. These checks do not simulate a network match.
