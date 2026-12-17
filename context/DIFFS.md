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

### Day 15 — Kafka events + audit log (PR PR_NUM, 2026-12-17)
- Server: new `services/events` adapter. `publish(type, {actorId, entityId, data})` returns at once, is not awaited at the call sites, never throws, and does nothing (kafkajs is not even loaded) unless `ENABLE_KAFKA=true`. After a failed send it drops events for 30 s instead of retrying on every request, and logs the failure once.
- Events (topic = type): `listing.created` (means "first published": `createProduct` without `saveAsDraft`, and `publishProduct`; never a draft, and not a relist from EXPIRED, a released hold or a moderator restore, because those listings were already public), `offer.accepted` (emitted after the `$transaction` commits; a 409 emits nothing), `message.sent` (ids only, never the text). Payload `{eventId, type, occurredAt, actorId, entityId, data}`, message key = `entityId`, `data` holds ids only.
- Audit: new `AuditEvent` model (`audit_events`; id = the producer's `eventId`, so a redelivered message cannot insert twice; no foreign keys, so rows outlive a deleted user or listing). Consumer `services/events/consumer.js` runs inside the server process (started from `index.js`, never `app.js`, so supertest never starts it), group id `campusx-audit`, creates the 3 topics itself, retries every 30 s if the broker is down, stops on SIGTERM. Bad JSON or a wrong shape is logged and skipped.
- DB: migration `20261220090000_add_audit_events` (hand-trimmed per B-33; both search GIN indexes verified afterwards).
- Compose: `kafka` service (`apache/kafka:3.9.0`, KRaft, one node, 512 MB heap, two listeners: `localhost:9092` for a server on the host, `kafka:19092` for containers, host port bound to 127.0.0.1). The server has no `depends_on: kafka` on purpose.
- Env: `ENABLE_KAFKA` (default false), `KAFKA_BROKERS`, `KAFKA_CLIENT_ID`, `KAFKA_GROUP_ID`.
- Tests: `tests/events.test.js` (11; kafkajs mocked, no network): off = no client built, payload shape, a dead broker or a synchronous client error never fails a request (an accept still returns 200 and still sends its notification), each call site, a draft emits nothing, a repeated accept emits nothing, no message text in the event, duplicate eventId stored once, bad input skipped. Mutation-checked: removing the draft guard fails one test, and the old `publish()` (client built outside the promise chain) fails the two sync-throw tests. Server 17 suites, 160 tests.
- Pushed back on and not built: a notifications consumer (notifications are already created directly, so a consumer would send each one twice or make notifications depend on an optional broker); `user.registered`; any endpoint or UI to read the audit log (Day 16).
- Known limits: delivery is at least once on the consume side but a publish while the broker is down is lost (no outbox), so the audit log can miss events; consumer recovery after a broker restart was not tested; kafkajs 2.2.4 was last released in 2023 (see D-16).

### B-40 — prices showed ₹0 (PR #82, 2026-12-19)
- Client: `Price` read `value` but every page passed `amount`, so all prices showed ₹0 since #65; it now accepts both. New `components/ui/Price.test.jsx` (2). Client 12 tests.

### Day 14 — AI v1 (PR #81, 2026-12-19)
- ai-service: `POST /categorize` (`app/categorize.py`). Input: title (≤120), description (≤2000) and the category list `[{id,name}]` from the server, so the service needs no database. The model answers with one id through a JSON schema whose enum is that list plus "none"; the service checks the id again and answers `{categoryId: null}` for anything else. Provider: Anthropic API through the official `anthropic` SDK (D-17), model `LLM_MODEL` (default `claude-opus-5-5`), effort low, 5 s timeout, 1 retry (so up to about 11 s; the server waits 12 s). Opus 5.5 latency at low effort has not been measured: if every call returns "No suggestion" once a key is set, suspect the timeouts first. Auth: `X-Internal-Token` compared with `hmac.compare_digest`; an empty `AI_SERVICE_TOKEN` is accepted only while there is no provider key (then it answers null for free); with a key the token is always required, whatever `ENV` says, because port 8000 is published on every interface. No key = answers null without calling out.
- Server: `modules/ai` (`POST /api/ai/categorize`: login + verified student + a 10 per minute limiter + validators) calls the ai-service with the token. Only the listing text and the category list leave the server, nothing about the user. Fails open: `ENABLE_AI` off, ai-service down, timeout (12 s), non-200, bad JSON or an unknown id all give 200 `{suggestion: null}`. The category id is checked against the database again. Production refuses to start with `ENABLE_AI=true` and an empty `AI_SERVICE_TOKEN`. Compose passes the token and key with no default value.
- Price statistics, not AI: `GET /api/products/price-stats?categoryId=&excludeId=` (public, `searchLimiter`, registered before `/:id`). Median, p25 and p75 of the asking prices of the newest 200 public (ACTIVE or RESERVED, not deleted, priced) listings in the category, excluding the listing being viewed. Fewer than 5 comparable listings gives `stats: null`, so on thin data there is simply no badge.
- Client: Sell, Details step: "Suggest category" button (on request, never per keystroke); the answer is a chip "Use Electronics" that only sets the category when clicked, so it never overwrites a choice. Sell, Price step: "Similar items: ₹p25 to ₹p75 (n listings)". Product page: green "Fair price" badge when the asking price is at or below the median (positive only, product page only, nothing on listing cards to avoid one query per card). `aiApi`, `productsApi.priceStats`.
- Env: server `ENABLE_AI`, `AI_SERVICE_URL`, `AI_SERVICE_TOKEN`, `AI_TIMEOUT_MS`; ai-service `AI_SERVICE_TOKEN`, `ANTHROPIC_API_KEY`, `LLM_MODEL`, `LLM_TIMEOUT_SECONDS`. The key lives in `ai-service/.env` only, never a `VITE_*` variable. Removed the stale `OFFER_HOLD_HOURS` row (it became a constant).
- Tests: ai-service `tests/test_categorize.py` (18, pytest, provider call replaced, no network), now run in CI; server `tests/ai.test.js` (10: 401/403, 422, AI off, mocked ai-service call shape, unknown id, down/401/bad JSON, price stats on a test-only category). Server 16 suites, 149 tests.
- Pushed back on and not built: `/price` through an LLM (it would invent campus prices), a keyword fallback when AI is off, calling the ai-service from the browser (`aiClient` stays for health checks only), a badge on listing cards.
- Known limits: price stats use asking prices (a sold item's real price is its accepted offer); the live provider call has not been run (no key), see Hangover; the refusal fallback option of the Anthropic API is not used (a refusal just gives null); `aiLimiter` is keyed by IP like the others (B-24).

### Day 13 — Reviews + reports (PR #80, 2026-12-19)
- Server: new `modules/reviews` (`POST /api/reviews`, `GET /api/reviews/sale?productId=` for the chat strip, public `GET /api/reviews?userId=&page=&limit=`) and `modules/reports` (`POST /api/reports`; read-only `GET /api/admin/reports` for MODERATOR/ADMIN in the admin router). Verified students only (reviews and reports); `messageLimiter` on both POSTs.
- Who can review: the listing is SOLD and has exactly one ACCEPTED offer (the only sale record; `Product` has no buyer column). Only that buyer and the seller may review; the reviewee is derived on the server (the other party), never taken from the client. A listing sold without an offer, or two ACCEPTED offers, gives 409. A sold listing deleted afterwards can still be reviewed (the sale happened).
- Ratings: one review per person per sale (`@@unique([productId, reviewerId])`, a concurrent duplicate gives one 201 and one 409). The reviewee's `ratingAverage` (1 decimal) and `ratingCount` are recalculated in the same transaction, after `SELECT … FOR NO KEY UPDATE` on the reviewee's row, so concurrent reviews of one person cannot overwrite each other. It is NO KEY UPDATE on purpose: the review insert takes a key-share lock on both users, so a plain `FOR UPDATE` deadlocks when buyer and seller review each other at the same time (tested). Rating 1 to 5 (integer), comment up to 500 characters through `sanitizePlainText`. Reviews cannot be edited or deleted.
- Public list exposes only the reviewer's id, name and picture, plus the listing title; no email.
- Reports: target LISTING or USER (enums, `targetId` has no foreign key), reason SPAM / PROHIBITED_ITEM / SCAM / HARASSMENT / OTHER, optional details (500, sanitized), status OPEN / RESOLVED / DISMISSED. One report per reporter per target (409 on repeat). The target must exist and not be yours. No resolve flow, no auto-hide: that is Day 16.
- DB: migration `20261219090000_add_reviews_reports` (3 enums, `reviews`, `reports`; hand-trimmed per B-33, both search GIN indexes verified afterwards).
- Client: `ReviewBox` (in the chat strip of a sold, accepted sale), `ReviewsPanel` (public profile Reviews tab, replaces the "not available yet" text), `ReportButton` (dialog; on the product page when logged in and on another user's profile), `reviewsApi`, `reportsApi`.
- Tests: `tests/reviews.test.js` (12), `tests/reports.test.js` (4). The rating recalculation test holds a weaker lock on the reviewee, lets a second review commit while the first is queued, and expects both in the result; checked to fail when the lock is removed (a plain "two at once" test passed without the lock, so it was not enough). A second test has buyer and seller review each other while both rows are held, and fails with `FOR UPDATE`. Server 15 suites, 139 tests.
- Test infrastructure: the test-mode rate limit cap was 1000 requests per IP per 15 minutes; one full run now exceeds that (this explains the 429 failures seen when runs were repeated within 15 minutes; the one-off `images.test.js` failure after Day 12 is NOT explained by it, see B-39). The cap is now 100000 in `createRateLimiter`. Limiter tests that set `skipInTest: false` are unaffected.
- Not built on purpose: editing or deleting reviews, replies, a review time window, notifications for reviews (no `REVIEW` notification type), the report resolve flow and moderator UI (Day 16), choosing a buyer for a sale made without an offer (B-38).
- Verified in the browser: buyer rates a finished sale from the chat thread (4 stars, comment), the seller's profile shows 4.0 (1 review) and the review, "Report user" sends a report.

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
