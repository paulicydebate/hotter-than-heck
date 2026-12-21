# Hotter Than Heck

A 32-bit dark-fantasy Daily Descent for the browser. Drop through 12 boss arenas, use three Edges, and share a spoiler-free result. Rank cards show Elo tiers from Bronze through 99 Percenter plus a 10,000-player standing such as `Top 18% · #1,840`. Toggle `BGM` for a procedural boss soundtrack.

## Play

```bash
npm install
npm run build
npx --yes wrangler@4.176.0 dev --local
```

Then open the local URL Wrangler prints.

## Modes in v1

- **Daily Descent**: 12 questions, same set for everyone, resets at midnight UTC. A miss scores 0 and the descent continues. Each level has its own named boss arena, from Gallows Wood down to the Ninth Gate.
- **Sudden Death Endless**: practice mode that ends on the first miss.
- **Category dailies**: nested categories, 5 escalating questions per day. Misses score 0 and the set continues.
- **Edges**: Corner Cutter, Double Dip, and Swap Question, once per run. Corner Cutter cuts the opposite diagonal on the 2×2 answer grid.
- **Scoring**: correct answers earn a tier-scaled base plus a speed bonus from remaining milliseconds. The formula lives in [`src/lib/score.ts`](src/lib/score.ts) and is the same module v2 multiplayer will use.

## Scoring

```
maxPoints  = [1000, 1300, 1600, 2000, 2500, 3200, 4000, 5000, 6000, 7200, 8500, 10000][tier]
base       = maxPoints / 2
speedBonus = round((maxPoints / 2) * remainingMs / durationMs)
points     = correct ? base + speedBonus : 0
```

## Arena and game rules

**For all modes on the guest branch follow [Arena staging](ARENA.md).** The static Pages workflow alone cannot host the API. Ranked Duel is separate from customizable unranked rooms. 1 vs 99 Live runs only at scheduled times. See [Game modes](GAME_MODES.md) for Edge rules, implementation status and open decisions.

Saved progress still lives under the existing `99percent-v1` localStorage key.

## Question bank

The question bank is a private build input. Before running the app, building, or testing, copy the private JSON to `src/data/question-bank.json` locally. This file is ignored by Git. Keep it outside public assets. A fresh checkout or CI runner requires a separate private input. Use the server-backed guest build for competitive play. Legacy browser-only builds embed the questions in client JavaScript.

To hot-swap a larger bank, replace that file with the same schema and rebuild:

```json
{
  "version": "1.0.0",
  "generatedAt": "2026-12-20T00:00:00Z",
  "categories": [],
  "questions": []
}
```

Validate a bank with:

```bash
npm run validate-bank
```

## Scripts

- `npm run dev` — local play
- `npm run build` — production build
- `npm run preview` — preview the production build
- `npm run validate-bank` — schema and coverage checks

