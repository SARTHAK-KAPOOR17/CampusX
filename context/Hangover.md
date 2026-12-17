# Hangover.md — Session handover (read this first)

> Update this file at the **end of every session**: where you stopped and what's next.

## Current state (2026-12-17, end of session)
- Merged to `main` this session: **#71** auth security (B-15…B-18), **#72** Day 10 wishlist + notifications backend (B-01…B-04, B-12…B-14, B-19…B-22, B-25), **#73** Day 9 fix pass (B-05…B-08, B-10, B-26, B-27).
- Also merged: **#74** light-theme accents, dev rate limits, demo images (B-28…B-31).
- Open: **#76** Day 11 chat, server side (`feature/day-11-chat`). Merge it when CI is green. The client (PR 2) is not started.
- Tests: server 12/12 suites, 110/110 tests (local Postgres + Redis via `docker compose up -d postgres redis minio`). Client: `npm run build` and `npm run lint` clean. Server: `npm run lint` clean.
- Light theme verified by eye on Marketplace, Dashboard (overview + listings) and Login. Product page, Sell, Profile and the other pages were not checked by eye (the product lightbox overlay is theme-based, so it is fine by code reading).
- The old Day 7 stash and `backup/day7-wip` branch were deleted after #73 merged (everything useful had landed; its UI-2 screenshots were login-redirect captures).
- `.claude/launch.json` (local, uncommitted) starts server + client for the in-app browser.

## Known problems right now
See `Bugs.md`. Open ones worth knowing:
- **B-33 (you, not me):** do NOT run a plain `npx prisma migrate dev --name x`. The search GIN indexes are hand-written SQL, not in `schema.prisma`, so Prisma generates a migration that drops them and applies it straight away. Use `migrate dev --create-only`, delete the GIN/drift statements from the SQL, then `migrate deploy`, then check both `products_*_gin_idx` still exist.
- B-28…B-31 fixed in #74 (light accents, dev rate limits, demo images, safe `--clean`). After pulling, run `npm run seed:demo -- --clean; npm run seed:demo` in `server/` to rebuild demo images, and set `RATE_LIMIT_MAX=1000` / `AUTH_RATE_LIMIT_MAX=200` in your local `server/.env` (compose still defaults to 100 / 20: see B-29).
- B-23, B-24: deliberately left (see plan); B-24 must be fixed before deploy.

## Next action
1. Merge #76 (Day 11 server) when CI is green, then `git checkout main; git pull`.
2. Day 11 PR 2 (client): chat store + socket service, Messages tab on the Dashboard, header unread badge, enable "Chat with Seller" (ProductDetailPage, 2 places). Notes:
   - Re-read `accessToken` on every reconnect (`auth` as a function); drop duplicate messages by id (the sender gets the REST reply and the push).
   - Only connect the socket and call `/api/chat/*` when `user.isVerifiedStudent`; otherwise unverified users get endless failed handshakes and a 403 on every unread-count call.
   - The handshake reports every failure (including a DB/Redis error in `loadAuthUser`) as "Invalid or expired access token". On `connect_error`, refresh the token at most once through the existing auth flow, then reconnect. Never refresh in a loop: refresh counts against the auth limiter (20 per 15 min in production).
   - `MESSAGE` notifications carry `{conversationId, productId}`: check where the notification bell sends the user when they click one.
   - `socket.io-client` adds bundle size (B-10): add it to `manualChunks` if the >500 kB warning returns.

## Open questions for Sarthak
1. Was Day 7 skipped, or merged into 7B? (The README still has no Day 7 row.)
2. Payment gateway for invoices: Razorpay test mode? (D-18)
3. WhatsApp provider: Cloud API or Twilio? (D-19)
4. Deploy host for server + AI service (D-20).

## Session log
| Date | Who | What | Branch/PR |
|---|---|---|---|
| 2026-12-16 | Claude (chat) | Audited repo, wrote context files, listed bugs | — |
| 2026-12-16 | Claude Code | Read-through + audit; removed `window.__` hooks; fixed screenshot script; added `CLAUDE.md` + `context/`; added B-12…B-25 to `Bugs.md`. | `feature/day-7-wishlist-dashboard-notifications` (uncommitted, later stashed) |
| 2026-12-17 | Claude Code | Day 11 chat, server side: models + migration, `/api/chat`, Socket.IO push, offline notification, 13 tests (110 total). Found B-32, B-33. | #76 |
| 2026-12-16 | Claude Code | Auth security fixes; Day 10 backend + client stores + triggers; unread-count cache bug; Day 9 fix pass (tokens, ESLint, README); found and fixed B-26…B-31. | #71, #72, #73, #74 |
