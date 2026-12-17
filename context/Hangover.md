# Hangover.md — Session handover (read this first)

> Update this file at the **end of every session**: where you stopped and what's next.

## Current state (2026-12-20, end of session)
- Merged to `main` this session: **#71** auth security (B-15…B-18), **#72** Day 10 wishlist + notifications backend (B-01…B-04, B-12…B-14, B-19…B-22, B-25), **#73** Day 9 fix pass (B-05…B-08, B-10, B-26, B-27).
- Also merged: **#74** light-theme accents, dev rate limits, demo images (B-28…B-31).
- Merged: **#76**, **#77** Day 11 chat, **#78** handover, **#79** Day 12 offers + hold, **#80** Day 13 reviews + reports.
- Merged: **#81** Day 14 AI v1 (ai-service `/categorize`, `/api/ai/categorize`, `/api/products/price-stats`, Sell suggestions, Fair price badge) and **#82** (B-40: prices showed ₹0).
- Day 15 (PR PR_NUM): Kafka events + audit log. `services/events` (off by default, `ENABLE_KAFKA`), 3 events, `AuditEvent` table, in-process consumer, `kafka` service in compose. Live-verified against a real broker.
- Tests: server 17/17 suites, 160/160 tests; ai-service 18 pytest tests (in CI) (local Postgres + Redis via `docker compose up -d postgres redis minio`). Client: `npm run build`, `npm run lint` and `npm test` (10 chat store tests, run in CI) clean. Server: `npm run lint` clean.
- Light theme verified by eye on Marketplace, Dashboard (overview + listings) and Login. Product page, Sell, Profile and the other pages were not checked by eye (the product lightbox overlay is theme-based, so it is fine by code reading).
- The old Day 7 stash and `backup/day7-wip` branch were deleted after #73 merged (everything useful had landed; its UI-2 screenshots were login-redirect captures).
- `.claude/launch.json` (local, uncommitted) starts server + client for the in-app browser.

## Known problems right now
See `Bugs.md`. Open ones worth knowing:
- **B-33 (you, not me):** do NOT run a plain `npx prisma migrate dev --name x`. The search GIN indexes are hand-written SQL, not in `schema.prisma`, so Prisma generates a migration that drops them and applies it straight away. Use `migrate dev --create-only`, delete the GIN/drift statements from the SQL, then `migrate deploy`, then check both `products_*_gin_idx` still exist.
- B-28…B-31 fixed in #74 (light accents, dev rate limits, demo images, safe `--clean`). After pulling, run `npm run seed:demo -- --clean; npm run seed:demo` in `server/` to rebuild demo images, and set `RATE_LIMIT_MAX=1000` / `AUTH_RATE_LIMIT_MAX=200` in your local `server/.env` (compose still defaults to 100 / 20: see B-29).
- B-23, B-24: deliberately left (see plan); B-24 must be fixed before deploy.

## Next action
1. Day 15 is built; start Day 16 (moderation + admin) only when asked. Day 16 is where an audit-log read screen would go.
2. To try the live AI: put `ANTHROPIC_API_KEY=...` and a long random `AI_SERVICE_TOKEN=...` in `ai-service/.env`, the same `AI_SERVICE_TOKEN` and `ENABLE_AI=true` in `server/.env`, run the ai-service (`uvicorn app.main:app --port 8000` in `ai-service/`), restart the server, then use Sell > Details > Suggest category. I could not run this (no key), so the live provider call is untested.
3. To try Kafka locally: `docker compose up -d kafka`, set `ENABLE_KAFKA=true` in `server/.env`, restart the server; publish a listing and look for a row in `audit_events`. Not verified: the offline-recipient chat notification during a broker outage (see `Checklist.md`).
4. Worth doing soon: B-36 (client logs the user out on the "just rotated, retry" refresh 401: retry once). Small items: B-35 (Messages item in `MobileBottomNav`), B-34.

## Open questions for Sarthak
1. Was Day 7 skipped, or merged into 7B? (The README still has no Day 7 row.)
2. Payment gateway for invoices: Razorpay test mode? (D-18)
3. WhatsApp provider: Cloud API or Twilio? (D-19)
4. Deploy host for server + AI service (D-20).
5. Confirm the LLM provider (D-17). Day 14 is built on the Anthropic API, default model `claude-opus-5-5`; `claude-haiku-5-5` is far cheaper for one small classification, so say if you want it as the default.

## Session log
| Date | Who | What | Branch/PR |
|---|---|---|---|
| 2026-12-16 | Claude (chat) | Audited repo, wrote context files, listed bugs | — |
| 2026-12-16 | Claude Code | Read-through + audit; removed `window.__` hooks; fixed screenshot script; added `CLAUDE.md` + `context/`; added B-12…B-25 to `Bugs.md`. | `feature/day-7-wishlist-dashboard-notifications` (uncommitted, later stashed) |
| 2026-12-17 | Claude Code | Day 11 chat, server side: models + migration, `/api/chat`, Socket.IO push, offline notification, 13 tests (110 total). Found B-32, B-33. | #76 |
| 2026-12-17 | Claude Code | Day 11 chat client: store, socket service, Messages tab, header badge, Chat with Seller, 4 client tests (now in CI); browser-verified end to end. Found B-34, B-35, B-36. | #77 |
| 2026-12-16 | Claude Code | Auth security fixes; Day 10 backend + client stores + triggers; unread-count cache bug; Day 9 fix pass (tokens, ESLint, README); found and fixed B-26…B-31. | #71, #72, #73, #74 |
