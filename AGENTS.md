<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Grow the Game project notes

- Read `README.md` and `CONTRIBUTING.md` first.
- Court data access goes through `src/lib/data.ts`; every function must also work in sample-data mode (no env vars).
- Player account data goes through `src/lib/players.ts`, which runs as the signed-in player so row level security applies. Account features are off unless `ACCOUNTS_ENABLED=true` (see `docs/player-accounts.md`).
- Court suggestions (edits and new courts from players) go through `src/lib/suggestions.ts` into a review queue, never straight into `facilities`. See `docs/court-suggestions.md`.
- Court reviews and photos go through `src/lib/court-content.ts` and `src/app/courts/community-actions.ts`. Photos are stripped of metadata on the server and wait for a reviewer. See `docs/court-reviews.md`.
- City and ZIP search uses `data/us-places.json` via `src/lib/places.ts`.
- Never commit secrets; only the Supabase publishable key is used, via env vars.
- Check changes with `npm run lint`, `npm run typecheck` and `npm run build`.
