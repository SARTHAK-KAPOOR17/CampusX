# Bugs.md — Known bugs and gaps

Status: 🔴 open · 🟡 in progress · 🟢 fixed. Add the fix commit/PR when closed.
Note B-18: the same `on\w+=` pattern was also in `utils/sanitize.js`; fixed there with `\b` rather than removed.

| ID | Sev | Area | Bug | Where | Fix | Status |
|---|---|---|---|---|---|---|
| B-01 | High | Client | Notifications page calls `removeNotification`, which doesn't exist on `main`; the store has `deleteNotification`. The delete button throws. | `client/src/pages/NotificationsPage.jsx:25` | Uncommitted Day 7 branch renamed the store action to `removeNotification`; lands with that branch | 🟡 |
| B-02 | Med | Client | Unread filter uses `!n.read`, the store counts `n.unread`, but the API returns `readAt`. Neither field exists, so the Unread tab and unread count are wrong. | `NotificationsPage.jsx:29`, `store/notificationStore.js:30,90,108` | Use `!n.readAt` in page and store; set `readAt` on mark-read | 🟢 PR 2 |
| B-03 | High | Full stack | Wishlist only lives in localStorage on `main`. | `client/src/store/wishlistStore.js` | Backend (`WishlistItem`, `/api/wishlist`) exists on uncommitted branch `feature/day-7-wishlist-dashboard-notifications`, but the client never reaches it (B-12) | 🟢 PR 2 |
| B-04 | High | Full stack | Notifications are client-only on `main`; the page is always empty. | `client/src/store/notificationStore.js` | Backend (`Notification`, `/api/notifications`) exists on the same uncommitted branch, but nothing creates notifications (B-13) and the client never reaches the API (B-12) | 🟢 PR 2 |
| B-05 | High | Client | Light theme broken: hardcoded dark colours (`bg-slate-900` etc.) on 13 pages ignore the theme. Worst: Sell (21), Marketplace (20), Dashboard (20), ProductDetail (17). | `client/src/pages/*.jsx` | Replace with `cx-*` tokens / `dark:` variants | 🔴 |
| B-06 | Med | Client | "Coming soon" stubs: Chat with seller, Make Offer (ProductDetail ~568/579/682), Dashboard tabs (~750), one Profile item (~718). | pages listed | Hide or disable until Days 11–12 | 🔴 |
| B-07 | Med | Tooling | Client **and server** lint scripts are `node -e "console.log(...)"`, so CI lint checks nothing. | `client/package.json`, `server/package.json` | Add ESLint + react plugin; same for server | 🔴 |
| B-08 | Low | Docs | README drift: two "Day 8" rows, no Day 7, Day 13 Redis listed as planned (done in Day 6), copy says ".edu" but code is `@chitkara.edu.in` only. | `README.md` | Update the roadmap table | 🔴 |
| B-09 | Low | Data | `ratingAverage`/`ratingCount` exist but there's no Review model, so they're always 0. | `schema.prisma` User | Day 13: Reviews | 🔴 |
| B-10 | Low | Perf | Client bundle chunk > 500 kB warning. | `vite build` | `React.lazy` per route | 🔴 |
| B-11 | Info | AI | `ai-service` only has `/health`; none of the "AI-powered" features exist. | `ai-service/app/main.py` | Day 14 | 🔴 |

## From the 2026-12-16 code audit
Rows marked *(branch)* are in the uncommitted Day 7 work on `feature/day-7-wishlist-dashboard-notifications`, not on `main`.

| ID | Sev | Area | Bug | Where | Fix | Status |
|---|---|---|---|---|---|---|
| B-12 | High | Client *(branch)* | Wishlist and notification stores use raw `fetch('/api/...')`: requests go to the Vite origin (5173), not the API (5000), with no Bearer token. `fetch` doesn't throw on 404, so the heart stays filled but nothing is saved. | `store/wishlistStore.js:42-90`, `store/notificationStore.js:24-128` | Use `wishlistApi` / `notificationsApi` from `services/api.js` | 🟢 PR 2 |
| B-13 | High | Server *(branch)* | No notification is ever created: none of the `trigger*` functions has a caller. `triggerPriceDrop` and `triggerItemSold` pass both `select` and `include` to Prisma, which throws. | `modules/notifications/notifications.service.js:247-385` | Move `wishlistItems` into `select`; call triggers (with `.catch`) from `updateProduct`, `updateSellerStatus`, `updateModeratorStatus`, `expireOverdueListings`, `confirmOtp`, signup/Google create | 🟢 PR 2 |
| B-14 | High | Tests *(branch)* | `notifications.test.js` doesn't parse (duplicate `attachTestImageRecord`/`productId`, 14 uses of undefined `pubRes`, broken bracket ~L605). CI would go red. Trigger (b) test expects `data.status`, which the code doesn't store. | `server/tests/notifications.test.js` | Fix declarations and brackets; align endpoints and expectations with real code | 🟢 PR 2 |
| B-15 | High | Security | If `JWT_ACCESS_SECRET` is unset, code and compose fall back to a public string from the repo. Anyone could sign an ADMIN token. | `server/src/config/index.js` (`jwt.accessSecret`), `docker-compose.yml:98` | Fail at boot in production when the secret is empty; drop the compose default | 🟢 PR #71 |
| B-16 | High | Security | `POST /api/auth/set-password` changes the password with only a 15-minute access token: no current password check, other sessions stay logged in. | `modules/auth/auth.service.js` `setPassword` | Require `currentPassword` when `passwordHash` exists; call `logoutAll` after | 🟢 PR #71 |
| B-17 | Med | Auth | Two tabs refreshing at the same moment (e.g. browser restores tabs): the second sends the just-rotated cookie, reuse detection fires and revokes every session. | `modules/auth/auth.service.js` `refresh` | Treat a token revoked < ~10 s ago as a plain 401, not reuse | 🟢 PR #71 |
| B-18 | Med | Server | Global XSS middleware rewrites all strings with `/on\w+\s*=/`: `Condition=good` is saved as `Cgood`, password `Moonlight=1` becomes `Mo1`. React escapes output and services already call `sanitize.js`. | `middleware/security.js` `sanitizeXss` | Delete the middleware; keep `sanitizePlainText` calls | 🟢 PR #71 |
| B-19 | Med | Client | Wishlist toast always says "Saved": `toggle()` is async, so `wasAdded` is a Promise (always truthy). | `pages/MarketplacePage.jsx:94`, `pages/ProductDetailPage.jsx:143` | `await` the toggle | 🟢 PR 2 |
| B-20 | Med | Server *(branch)* | Soft-deleted listings (status stays ACTIVE, `deletedAt` set) can still be wishlisted. Double-click add returns 409 instead of "already saved". | `modules/wishlist/wishlist.service.js` `addToWishlist` | `findFirst` with `deletedAt: null`; map `P2002` to `alreadyExists` | 🟢 PR 2 |
| B-21 | Low | Server *(branch)* | Dashboard controller wraps `asyncHandler` in its own try/catch + `console.error`, bypassing `errorHandler`/pino. `invalidateDashboardCache`, `DASHBOARD_CACHE_KEY`, `DASHBOARD_TTL` unused. | `modules/dashboard/dashboard.controller.js`, `dashboard.service.js` | Delete the try/catch and unused names | 🟢 PR 2 |
| B-22 | Low | Cleanup *(branch)* | Leftovers: `server/fix_seed.js`, `server/test_babel.js`, `server/babel.config.js` + `@babel/preset-env` (code is CommonJS), orphan `shouldRecordPopularTerm` (`products.service.js:799`), debug `console.log` on every search (`search.service.js` `recordExecutedSearch`), no-op wrapper (`wishlist.routes.js:12-16`), unused localStorage code in `wishlistStore.js`. | listed | Delete | 🟢 PR 2 |
| B-23 | Low | Tooling | `vitest`, `@testing-library/*`, `jsdom` installed but the client has zero tests. | `client/package.json` | Remove, or write the first test (wishlist store) | 🔴 |
| B-24 | Low | Server | `trust proxy` not set. Behind a reverse proxy every user shares one IP, so 20 logins per 15 min would lock out the whole campus. Not an issue in the current setup. | `server/src/app.js` | `app.set('trust proxy', 1)` when deploying behind a proxy | 🔴 |
| B-25 | Med | Security | `window.__authStore/__wishlistStore/__notificationStore/__navigate` debug hooks on `main` (AGENTS.md forbids them). | `client/src/App.jsx:33-36` | Removed on the Day 7 branch (uncommitted); pages now use `useAuthStore` | 🟡 |

## How to add a bug
`| B-NN | Sev | Area | What is wrong (one line) | file:line | planned fix | 🔴 |`
