# DIFFS.md — What changed, by day

Read this instead of `git log` or scanning files. Add one entry per merged PR (newest at top).

## Entry template
```
### Day N — <title> (PR #NN, <date>)
- Server: <modules/files added or changed>
- Client: <pages/components/stores>
- DB: <migration name + what it adds>
- Env: <new vars>
- Tests: <files>
- Notes: <gotchas>
```

---

### Day 12 — Offers + hold (PR #79, 2026-12-18)
- Server: new `modules/offers` (`POST /api/offers`, `GET /api/offers?conversationId=`, `PATCH /:id/accept|decline|withdraw`, `POST /:id/counter`); verified students only, `messageLimiter` on create and counter. `products.service` calls `closeAcceptedOffer` when the seller moves a listing RESERVED → ACTIVE by hand. `jobs/expireListings.js` runs `releaseExpiredHolds` first in the hourly job.
- Rules: one open offer per buyer per listing (checked under a `FOR UPDATE` lock on the product row); no offer on your own listing, a non-negotiable one, or above the asking price; amount 0 < x <= 99999999.99 with at most 2 decimals. Seller answers a buyer offer (accept, counter, decline); the buyer answers a counter (accept, decline). One counter round. The proposer can withdraw.
- Accept: one transaction. Product ACTIVE → RESERVED is a conditional `updateMany` done first, then the offer PENDING → ACCEPTED with `holdUntil` = now + 48 h (constant `HOLD_HOURS`), then the other pending offers are declined. Of two simultaneous accepts exactly one wins, the other gets 409.
- Hold release: ACCEPTED offers past `holdUntil` on a still-RESERVED, not deleted listing → offer EXPIRED, listing ACTIVE. It never touches SOLD, UNDER_REVIEW or deleted listings. Leaving RESERVED by the seller or a moderator closes the accepted offer, so an old hold cannot free a later reservation. A SOLD listing keeps its ACCEPTED offer (it is the sale; Day 13 reviews need the buyer).
- DB: migration `20261218090000_add_offers` (`Offer` table, `OfferStatus`, `OfferProposer`; hand-trimmed per B-33, both search GIN indexes verified afterwards). `proposedBy` says who made the amount; `parentOfferId` links a counter to the offer it answers (plain column, no foreign key).
- Client: `components/OfferStrip.jsx` at the top of each chat thread (newest offer, the actions the user may take, amount form); `offersApi`; "Make an Offer" on the product page (desktop and mobile) now opens the thread; `OFFER` notifications link to the conversation. A new offer sets `lastMessageAt` so the seller's inbox lists the thread.
- Tests: `tests/offers.test.js` (13: access, rules, duplicate offer sent twice at once, visibility, counter flow, withdraw, accept + decline others, two simultaneous accepts, hold expiry, SOLD / manually released listings untouched, moderator review then re-reserve, deleted listing untouched). Server 13 suites, 123 tests.
- Not built on purpose: live push for offers (strip refreshes on open, after an action and on tab focus; the `OFFER` notification tells the other side), expiry of old pending offers, a separate offers page, offers inside the message list.
- Verified in the browser: buyer makes an offer from the product page, seller counters (script), buyer accepts, listing RESERVED with the hold date shown; listing put back to ACTIVE afterwards.

### Day 11 — Real-time chat, client (PR #77, 2026-12-17)
- Client: `services/chatSocket.js` (token in handshake `auth`, read fresh on every reconnect, at most one token refresh per rejected handshake), `store/chatStore.js` (inbox, threads, unread; duplicates dropped by id), `components/ChatPanel.jsx` (Dashboard Messages tab), Navbar Messages link with unread badge, "Chat with Seller" enabled on the product page (desktop and mobile bar), chat notifications link to the conversation (`notificationStore`). `App.jsx` connects only for verified students and disconnects on logout.
- Tests: `store/chatStore.test.js` (10: ordering, dedupe, mark-read with a stale count, no socket for unverified, in-place inbox updates, reconnect re-sync, mark-read echo). `npm test` added and run in CI.
- Rate limit: pushes update the inbox in place (no refetch per message): 0 requests while on another tab, 1 (mark-read) with the thread open. A refetch costs 2 requests and production allows 100 per 15 min per IP.
- Reconnect: every (re)connect re-syncs the inbox and the open thread's newest page (pushes are not replayed). Verified by restarting the server with the thread open.
- Verified in the browser as a real buyer against a seller driven by script: start chat from a listing, send, live push, unread badge, offline notification, bell click opens the conversation.
- Found and fixed while testing: `markRead` skipped the server when the local count was 0 (a pushed message is not counted yet), leaving open threads unread.
- Notes: message text is rendered as text (React), never as HTML; the `c` URL param is only used if it is one of my own conversations. New: B-34, B-35, B-36.

---

### Day 11 — Real-time chat, server (PR #76, 2026-12-17)
- Server: `modules/chat` (routes, validators, controller, service, `chat.socket.js`); `loadAuthUser` exported from `middleware/auth.js`; `messageLimiter` in `middleware/security.js`; `index.js` attaches Socket.IO and disconnects sockets on shutdown.
- DB: `20261217120000_add_chat` (Conversation, Message). Hand-trimmed: the generated SQL also tried to drop the search GIN indexes (B-33).
- Env: none new (sockets reuse `CORS_ORIGIN`).
- Tests: `chat.test.js` (13). Full server suite 110/110.
- Notes: sending is REST, Socket.IO only pushes (D-15). Sending stays allowed after a listing is SOLD (pickup arrangements); starting a conversation needs an ACTIVE/RESERVED listing that isn't yours. New bugs B-32, B-33.

---

### Fix — Light-theme accents, dev rate limits, demo images (PR #74, 2026-12-16)
- Client: 222 pastel accent text classes (`text-*-200/300/400`) now darker in light theme with the pastel kept as `dark:` (B-28).
- Server: `prisma/seedDemo.js` uploads demo images through the real image pipeline, valid blur placeholders, working `escapeXml`, no duplicate listings on re-run (B-30); `--clean` only removes the three demo sellers (B-31).
- Env: `server/.env.example` dev limits `RATE_LIMIT_MAX=1000`, `AUTH_RATE_LIMIT_MAX=200`; production defaults in code unchanged (B-29). Existing local `.env` files need the same two numbers.
- Notes: to repair an existing dev DB, run `npm run seed:demo -- --clean` then `npm run seed:demo`.

### Day 9 — Fix pass (PR #73, 2026-12-16)
- Client: design tokens (`tokens.css`, `tailwind.config.js`, Button/Avatar); 833 `slate-*` classes and 108 `text-white` on plain surfaces mapped to `cx-*` tokens (B-05); Sales/Purchases/Offers/History dashboard tabs hidden (B-06); missing imports that crashed Dashboard/Product/Profile added (B-26); `CategoryStrip` hook order (B-27); Dashboard listings loading/error state wired; dead code removed.
- Tooling: ESLint 9 (client, + react, react-hooks) and ESLint 10 (server) flat configs; `npm run lint` is real in both and clean (B-07). Vendor `manualChunks` in `vite.config.js` (B-10).
- Docs: README roadmap matches `Roadmap.md`, `@chitkara.edu.in` copy (B-08).
- Not included: the stashed `docs/screenshots/ui-2/*.png`. They were all captures of the login redirect (dashboard = profile byte-for-byte), so they are dropped, not committed.

---

### Day 10 — Wishlist + notifications backend (PR #72, 2026-12-16)
- Server: modules `wishlist`, `notifications`, `dashboard`; notification triggers called from `products.service` (price drop, SOLD, moderator status), `jobs/expireListings` (reads ids before update), `verification.service` (`confirmOtp`), `auth.service` (signup + new Google user). Trigger errors are logged, never fail the write. Unread count cache key now includes the version.
- Client: `wishlistStore` / `notificationStore` use `wishlistApi` / `notificationsApi`; `App.jsx` loads both on login, clears on logout, polls unread count; `WishlistPage` reads the store; Dashboard reads `/api/dashboard/summary`.
- DB: `20261130070000_add_wishlist_notification_dashboard` (WishlistItem, Notification, NotificationType).
- Tests: `wishlist.test.js` (13), `notifications.test.js` (26); `jest.setTimeout(30000)` in products/wishlist/notifications (bcrypt-12 setup exceeds 5 s).
- Notes: status route is `POST /api/products/:id/status` (docs said PATCH).

---

### Fix — Auth security (PR #71, 2026-12-16)
- Server: `config/index.js` throws in production without `JWT_ACCESS_SECRET`; `auth.service.js` `setPassword` needs `currentPassword` when a password exists and revokes other sessions; `refresh` has a 10 s grace window for just-rotated tokens; removed global `xssProtectionMiddleware` from `middleware/security.js`; `utils/sanitize.js` regex now `\bon\w+=`; signup/Google names sanitized.
- Env: `docker-compose.yml` no longer defaults `JWT_ACCESS_SECRET`.
- Tests: `tests/sanitize.test.js` (new), multi-tab refresh test in `auth.test.js`, current-password checks in `googleAuth.test.js`. 59/59 passing.
- Notes: also added `AGENTS.md`, `CLAUDE.md`, `context/`. Fixes B-15…B-18.

### Day 8 — UI-2 (PR #65)
- Client: rebuilt Marketplace (hero, category tiles, Flipkart-style filter sidebar/drawer), ProductDetail (gallery + lightbox, sticky buy box, seller card, similar items), Dashboard (profile completeness, tabs), Profile, Wishlist, Notifications, MyListings (status tabs), Sell (stepper, live preview, drag-drop). Added `wishlistStore` (localStorage), `notificationStore` (client only), toasts, OG tags, a11y pass.
- Server: demo seed script `npm run seed:demo` (~24 `[DEMO]` listings, 3 verified sellers, dev-only; `-- --clean` removes them).
- Notes: introduced B-01, B-02, B-05, B-06.

### Day 7B — Google Sign-In + animations (PR #48)
- Server: `POST /api/auth/google`, `GET /api/auth/config`, `/set-password`; account linking; auto-verify Chitkara Google accounts.
- Client: `GoogleSignInButton`, `lib/motion.js`, route transitions, card hover, notification bell pop, `prefers-reduced-motion`.
- DB: `day7b_google_auth` (`googleId`, `authProvider`, nullable `passwordHash`).
- Env: `GOOGLE_CLIENT_ID`, `GOOGLE_AUTO_VERIFY_COLLEGE`, `VITE_GOOGLE_CLIENT_ID`.

### Day 6 — Search, filters, Redis (PR #43)
- Server: `modules/search`, `services/cache`, Redis rate limiting, 60s auth cache.
- DB: `day6_search_indexes` (`searchVector` tsvector, GIN indexes, pg_trgm).
- Env: `REDIS_URL`, `REDIS_PASSWORD`, `*_CACHE_TTL_SECONDS`.

### Day 5B — Chitkara-only verification (PR #35)
- Server: verification restricted to `chitkara.edu.in`; `fix:college-emails` script.
- Client: email hint on the verification page.

### Day 5 — Images + storage (PR #33)
- Server: `services/storage` (S3 abstraction), `services/images` (sharp), `modules/product-images`.
- DB: `day5_images_storage` (`ProductImage`, `User.avatarKey`).
- Env: `STORAGE_*`, `CDN_BASE_URL`, `SIGNED_URL_EXPIRY_SECONDS`.

### Day 4 — Marketplace core (PR #26)
- Server: `modules/products`, `modules/categories`, state machine, `jobs/expireListings.js`.
- DB: `day4_marketplace_core` (`Category`, `Product`, enums).
- Env: `LISTING_EXPIRY_DAYS`, `ENABLE_CRON`.

### Day 3 — Verification + profiles (PR #20)
- Server: `modules/verification`, `modules/users`, `utils/mailer.js`, `utils/sanitize.js`.
- DB: `day3_verification_profiles` (`EmailOtp`, profile fields).
- Env: `ALLOWED_COLLEGE_DOMAINS`, `OTP_EXPIRY_MINUTES`, `SMTP_*`.

### Day 2 — Auth + RBAC (PR #14)
- Server: `modules/auth`, `modules/admin`, `middleware/auth.js`.
- DB: `day2_auth_rbac` (`User`, `RefreshToken`, `Role`).
- Env: `JWT_*`, `BCRYPT_ROUNDS`, `ADMIN_*`.

### Day 1 — Foundation (PR #1)
- Monorepo, Express app, health module, Vite client, FastAPI skeleton, Dockerfiles, docker-compose, CI.
