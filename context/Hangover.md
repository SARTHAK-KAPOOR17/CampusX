# Hangover.md — Session handover (read this first)

> Update this file at the **end of every session**: where you stopped and what's next.

## Current state (2026-12-16)
- `main` is at commit `1004a95` — **UI-2: Marketplace, product page, account pages (#65)**.
- Done and merged: Day 1, 2, 3, 4, 5, 5B, 6, 7B, 8 (UI-2). See `DIFFS.md`.
- Client `npm run build` passed on `main`; not re-run on the current branch. The server tests need Postgres + Redis running locally (`docker compose up postgres redis minio`). **Docker Desktop was not running this session, so no tests were run.**
- Working branch: `feature/day-7-wishlist-dashboard-notifications`, **all uncommitted**. It holds the Day 10 backend early: `WishlistItem` + `Notification` models and migration `20261130070000_add_wishlist_notification_dashboard`, modules `wishlist`, `notifications`, `dashboard`, tests `wishlist.test.js` / `notifications.test.js`, client stores and design-token overhaul, UI-2 screenshots.
- Also uncommitted this session: `window.__` debug hooks removed (B-25); `scripts/capture-screenshots.mjs` deleted, `.cjs` fixed (path, creds from env); `CLAUDE.md` + `context/` folder added.
- The original 20-day deadline (from 2026-11-26) has passed. The remaining work is in `Roadmap.md`.

## Known problems right now
See `Bugs.md`. Top ones:
- The Day 7 branch can't land yet: the client stores never reach the API (B-12), no notification is ever created (B-13), and `notifications.test.js` doesn't parse (B-14).
- Security: public JWT secret fallback (B-15); `set-password` needs no current password (B-16).
- The Unread filter is wrong on page and store (B-02).
- Light theme is broken on 13 pages because of hardcoded dark colours (B-05).
- The client and server lint scripts are fake `console.log`s (B-07).

## Next action
1. Start Docker Desktop.
2. Finish the Day 7 branch: fix B-12, B-13, B-14, B-02, B-20, B-22; run server tests + client build; PR; merge only if CI is green.
3. Then the Day 9 fix pass (B-05 … B-08, B-15 … B-19) on `fix/day-9-ui2-bugs`. Checklist in `Checklist.md`.
Order of 2 and 3 depends on open question 5.

## Open questions for Sarthak
1. Was Day 7 skipped, or merged into 7B? (The README has no Day 7.)
2. Payment gateway for invoices: Razorpay test mode? (D-18)
3. WhatsApp provider: Cloud API or Twilio? (D-19)
4. Deploy host for server + AI service (D-20).
5. The uncommitted Day 7 branch already contains the Day 10 backend. Land it first, or set it aside and do the Day 9 fix pass first?
6. `notifications.test.js` trigger section: rewrite it to match the real routes, or drop those tests and keep the API tests?

## Session log
| Date | Who | What | Branch/PR |
|---|---|---|---|
| 2026-12-16 | Claude (chat) | Audited repo, wrote context files, listed bugs | — |
| 2026-12-16 | Claude Code | Read-through + audit; removed `window.__` hooks; fixed screenshot script; added `CLAUDE.md` + `context/`; added B-12…B-25 to `Bugs.md`. Stopped: Docker down, broken notifications tests. Nothing committed. | `feature/day-7-wishlist-dashboard-notifications` (uncommitted) |
