# Hangover.md — Session handover (read this first)

> Update this file at the **end of every session**: where you stopped and what's next.

## Current state (2026-12-16, end of session)
- Merged to `main` this session: **#71** auth security (B-15…B-18), **#72** Day 10 wishlist + notifications backend (B-01…B-04, B-12…B-14, B-19…B-22, B-25).
- Open: the **Day 9 fix pass PR** on `fix/day-9-ui2-bugs` (B-05…B-08, B-10, B-26, B-27). If it isn't merged when you read this, check its CI first and merge only if green.
- Tests: server 11/11 suites, 97/97 tests (local Postgres + Redis via `docker compose up -d postgres redis minio`). Client: `npm run build` and `npm run lint` clean. Server: `npm run lint` clean.
- Light theme verified by eye on Marketplace, Dashboard (overview + listings) and Login. Product page, Sell, Profile and the other pages were not checked by eye.
- The old Day 7 work is still in `git stash` (`day7-wip`) and on branch `backup/day7-wip`. Everything useful from it has landed; the UI-2 screenshots in it were all login-redirect captures and were dropped. Delete both once you've confirmed nothing else is needed.
- `.claude/launch.json` (local, uncommitted) starts server + client for the in-app browser, with raised dev rate limits (see B-29).

## Known problems right now
See `Bugs.md`. Open ones worth knowing:
- B-28: coloured chips (`*-300` text) are faint in light theme.
- B-29: dev rate limits trip after many Vite reloads.
- B-30: demo listing images fail with `ERR_INVALID_URL` (not investigated).
- B-23, B-24: deliberately left (see plan); B-24 must be fixed before deploy.

## Next action
1. Make sure the Day 9 PR is merged (green CI), then `git checkout main; git pull`.
2. Day 11: real-time chat (`Roadmap.md`).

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
| 2026-12-16 | Claude Code | Auth security fixes; Day 10 backend + client stores + triggers; unread-count cache bug; Day 9 fix pass (tokens, ESLint, README); found B-26…B-30. | #71, #72, Day 9 PR |
