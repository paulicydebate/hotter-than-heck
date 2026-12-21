# Arena staging

Use the **multiplayer/arena-staging** branch on a separate Cloudflare Worker. Keep the existing 99percent Pages project, its GitHub workflow, custom domains and production traffic unchanged.

## Build and exercise locally

Use Node 24 and npm. Run these commands from the repository root.

```sh
npm ci
npm run build
for suite in scripts/*.mjs; do node "$suite" || exit 1; done
npx --yes wrangler@4.176.0 deploy --dry-run
npx --yes wrangler@4.176.0 dev --local
```

The dev server serves both the built app and POST /api/arena on one origin. Rebuild after changing the frontend. The settlement test uses Node's SQLite implementation and a simulated clock. The match test uses synthetic entrants in memory only.

## Staging deployment

Use the authorized Cloudflare account. Check that the Worker name is unused or already belongs to this staging project. Check capacity, billing and access policy before creating resources. Use a protected staging hostname or Cloudflare Access. If access cannot be restricted, stop before publishing and report what is needed. Never expose tokens, account keys, backups or real player data in logs or chat.

The root wrangler.jsonc config builds server/worker.mjs and serves the Worker asset copy. ARENA binds the SQLite-backed Arena Durable Object. Migration arena-v1 creates that class. Preserve the migration history. No separate D1, KV, cron or external database is required. The first queued entrant schedules the alarm. SHOW_HOUR_UTC defaults to 20 on Tuesday, Thursday and Saturday. See GAME_MODES.md. Keep staging data isolated from future production data.

```sh
npx --yes wrangler@4.176.0 deploy
```

Verify that unauthenticated external traffic is blocked by the staging access policy. With access, open two isolated sessions and create disposable accounts. Save the private account keys securely. Test backup and restore with dummy progress. Host and join a group by code. Confirm the shared prompt, independent Edge states, server deadline, reconnect, final standings, Elo and persistence after reload. Confirm the scheduled show time in local time. Use scripts/test-arena.mjs to exercise the full field instead of creating dummy seats on the deployed service.

## Before public launch

This is a playtest build. Account keys are bearer credentials stored on the device, without rotation or email recovery. Backups are manual and limited to 750 KB per request. Add account recovery, deletion, rate limiting and abuse controls before public use. Vite emits category metadata only. The original question bank is still in public Git history and older clients. Use fresh private content for competitive launch. Check real 100-client load and costs. All rooms currently share one coordinator and poll about once per second. Refresh the match after transient errors. Completed rooms expire after one hour. Ratings survive that expiry.

For rollback, revert only the staging Worker version if compatible with its storage. Preserve data and migrations. Do not replace the Pages deployment.

## Separate asset targets

Always run `npm run build` before Wrangler. The postbuild step recreates `.wrangler/arena-assets` without the Pages-only `_redirects` file. The Worker uses its own SPA fallback. Wrangler can consume redirect metadata independently of the asset ignore list. Pages keeps the original `dist` output. Do not override Wrangler's assets directory with `dist`.

The optional Deploy Arena staging action is manual. GitHub requires its workflow file on the default branch before dispatch. Select `multiplayer/arena-staging` when running it. It needs the Cloudflare account ID and a token with Worker deployment permissions. Until then use the commands above.

## Guest build

Test on a separate staging Worker or during an empty-lobby maintenance window. Old browser runs cannot resume on the new server. Preserve the existing Arena binding and migration when upgrading. The static Pages app cannot run this branch alone. Do not merge into Pages without an API plan.

The client receives the active prompt and choices only. Answers are returned at reveal. All modes require connectivity. Protect registration and solo endpoints before unrestricted traffic. Clearing browser storage without a saved key loses the guest identity. There is no Google integration or checkout in this build.

Operating target is USD 10–25 per month during testing. Monitor usage before raising limits. Potential revenue experiments include earned mystery cosmetics, guaranteed collection progress and direct purchases for optional visual sets. Never sell answer advantages, extra ranked Edges or Elo. Prioritize identity recovery before charging for unlocks.
