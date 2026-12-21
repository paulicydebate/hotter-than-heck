# 99Percent

A modern, minimalist daily trivia ladder for the browser. Climb 12 rungs, use three Edges, and share a spoiler-free result.

## Play

```bash
npm install
npm run dev
```

Then open the local URL Vite prints.

## Modes in v1

- **Daily Ladder**: 12 questions, same set for everyone, resets at midnight UTC.
- **Endless / Practice**: keep playing after the daily.
- **Category dailies**: nested categories, 5 escalating questions per day.
- **Edges**: Corner Cutter, Double Dip, and Swap Question, once per run. Corner Cutter cuts the opposite diagonal on the 2×2 answer grid.
- **Scoring**: correct answers earn a tier-scaled base plus a speed bonus from remaining milliseconds. The formula lives in [`src/lib/score.ts`](src/lib/score.ts) and is the same module v2 multiplayer will use.

## Scoring

```
tierMultiplier = 1 + (tier - 1) * 0.12
base           = round(500 * tierMultiplier)
speedBonus     = round(500 * (remainingMs / durationMs) * tierMultiplier)
points         = correct ? base + speedBonus : 0
```

Head-to-Head and 1 vs 100 Live are previewed only. Those modes will use real players and will not fill lobbies with bots. 1 vs X will add Crowd Call, 99 Percenter, and Quick Draw.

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
