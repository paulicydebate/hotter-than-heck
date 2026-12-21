# Hotter Than Heck

A 32-bit dark-fantasy Daily Descent for the browser. Drop through 12 boss arenas, use three Edges, and share a spoiler-free result. Rank cards show Elo tiers from Bronze through 99 Percenter plus a 10,000-player standing such as `Top 18% · #1,840`. Toggle `BGM` for a procedural boss soundtrack.

## Play

```bash
npm install
npm run dev
```

Then open the local URL Vite prints.

## Modes in v1

- **Daily Descent**: 12 questions, same set for everyone, resets at midnight UTC. A miss scores 0 and the descent continues. Each level has its own named boss arena, from The Ashen Threshold down to the Heart of the 999° Abyss.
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

Head-to-Head and 1 vs 100 Live are previewed only. Those modes will use real players and will not fill lobbies with bots. 1 vs X will add Crowd Call, 99 Percenter, and Quick Draw.

Saved progress still lives under the existing `99percent-v1` localStorage key.

## Question bank

Questions load from [`src/data/question-bank.json`](src/data/question-bank.json). The current bank has 599 verified questions. Parent categories such as Film & TV draw from every question in their subcategories.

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
