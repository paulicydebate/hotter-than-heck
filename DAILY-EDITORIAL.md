# Daily Descent editorial guide

Use the private calibrated bank at src/data/question-bank.json and the private array at src/data/question-bank-authored.json. Both names match the existing ignore rule. Never put either in Git, public assets, or CI logs. Keep stable IDs, option order and answer keys for active runs. Make a private backup before editing. Stage a new edition at a UTC day boundary. Previously stored decks and sessions are reused.

The first-completion goal is 7–8 correct out of 12 with Edges available. A perfect run about once in 30 plays is a secondary target for regular players. Neither target controls the outcome of an individual game.

Rate accessibility separately from difficulty. Evaluate the information needed to distinguish these four answers.

* universal — ordinary everyday experience. Levels 1–3 require this, starter status and an approved category.
* broad — commonplace school, media or everyday knowledge. Levels 4–7 allow broad and universal general questions. Avoid requiring a particular religious upbringing, fandom or professional training.
* moderate — less common details about familiar subjects. Eligible for general questions from level 8.
* specialist — knowledge specific to a community. Only specialist items explicitly marked dailySpecialist true at levels 10–12 may appear. A seeded one-in-three opportunity allows a single slot to draw from this pool. A swap always draws a non-specialist replacement.

The accessibility field is required on all base questions. Keep categoryDifficulty separate. Use dailyPool specialist without dailySpecialist for category-only material. Never lower the editorial bar to fill a quota. Prefer questions where reasoning can eliminate distractors.

Originals use unique original- IDs, a valid categoryId, difficulty, dailyPool, accessibility, prompt, four distinct choices, zero-based correctIndex, explanation and source. The server derives categoryPath. Review duplicates across both banks and verify all facts before release. Originals only enter Daily Descent and its swaps.

Build with Node 24, run every scripts/*.mjs suite and review the 365-day simulation. Test completed runs, cold resumes, old sessions and all Edges on staging. Staging and production data must stay separate.

For aggregate review inside the Arena SQLite object, exclude QA traffic and group by release window. First completion per guest is a proxy for a newcomer. Cleared browser storage can create a second guest. dailyScores includes one completed score per guest per day.

```sql
SELECT day, COUNT(*) AS guests, AVG(correct), AVG(firstHalf), AVG(edges)
FROM dailyCalibration GROUP BY day;

SELECT day, COUNT(*) AS plays, AVG(correct = 12) AS perfect_rate
FROM dailyScores GROUP BY day;
```
