# Checklist.md — Definition of done

## Every task (before you say "done")
- [ ] Assumptions stated at the start (Karpathy rule 1)
- [ ] Only the files needed were touched; no unrelated reformatting
- [ ] Validators added for every new input (`<module>.validators.js`)
- [ ] Auth guard is correct (`authenticate` / `requireVerifiedStudent` / `requireRole`)
- [ ] Prisma migration created if the schema changed (`npx prisma migrate dev --name dayN_<slug>`)
- [ ] Redis cache invalidated if listing data changed
- [ ] Tests added or updated and passing (`cd server && npm test`)
- [ ] Client builds (`cd client && npm run build`)
- [ ] New UI uses `cx-*` theme tokens and works in both light and dark
- [ ] `.env.example` and `ENV.template.md` updated for new variables
- [ ] `DIFFS.md`, `Hangover.md`, `Bugs.md`, `MODELS.md` updated
- [ ] Issue(s) created, branch pushed, PR opened, squash-merged

## Day 9 — Fix pass (`fix/day-9-ui2-bugs`)
- [x] B-01 NotificationsPage uses the store's `removeNotification` (#72)
- [x] B-02 Unread filter: store normalizes `readAt` to `read`/`unread` (#72)
- [x] B-05 Replace hardcoded `slate-9xx` with tokens: Sell, Marketplace, Dashboard, ProductDetail first, then Profile, PublicProfile, Signup, Wishlist, Notifications, Login, Verification, Landing, MyListings
- [x] B-06 "Coming soon" buttons: hide or disable them clearly until the feature ships
- [x] B-07 Real ESLint for client and server (replace the `console.log` lint)
- [x] B-08 README: fix duplicate Day 8, add Day 7 note, mark Day 13 Redis as done in Day 6, replace ".edu" with `@chitkara.edu.in`
- [x] Bundle: vendor `manualChunks` removed the > 500 kB warning, so `React.lazy` was not needed

## Day 10 — Wishlist + Notifications backend
- [x] `WishlistItem` model + `/api/wishlist` (GET, POST `/:productId`, DELETE `/:productId`)
- [x] `wishlistStore` syncs with the server (localStorage migration skipped: the old store never reached users' servers, nothing to migrate)
- [x] `Notification` model + `/api/notifications` (GET, PATCH `/:id/read`, POST `/read-all`, DELETE `/:id`)
- [x] `notificationStore` loads from the API; unread count polls every 30 s (sockets come in Day 11)
- [x] Triggers: price drop (deduped 6 h), SOLD, moderator status, expiry, verification, welcome

## Day 11 — Real-time chat
- [x] `Conversation` + `Message` models and migration `add_chat`
- [x] `/api/chat`: start (per product + buyer), inbox, messages (cursor), send, mark read, unread count; verified students only
- [x] Socket.IO push (`message:new`, `conversation:read`), token in handshake, per-user rooms
- [x] Offline recipient gets one `MESSAGE` notification per conversation per 10 min
- [x] Server tests: 13 (REST + one real socket)
- [x] Client: chat store + socket, Messages tab on Dashboard, header unread badge (not on `MobileBottomNav`)
- [x] Client: enable "Chat with Seller" on the product page (2 places); chat notifications link to the conversation
- [x] Client tests: `chatStore.test.js` (10), run in CI

## Day 12 — Offers + hold
- [x] `Offer` model + migration `add_offers` (trimmed per B-33; GIN indexes checked)
- [x] `/api/offers`: make, list per conversation, accept, decline, withdraw, counter; verified students only
- [x] Accept is atomic: listing RESERVED + 48 h hold + other pending offers declined; two simultaneous accepts → one 409
- [x] Hold release in the hourly job; SOLD / UNDER_REVIEW / deleted / released-by-seller-or-moderator listings untouched
- [x] Client: offer strip in the chat thread, "Make an Offer" enabled on the product page, `OFFER` notifications open the thread
- [x] Server tests: `offers.test.js` (13)
- [ ] Not built: live offer push, expiry of old pending offers (see DIFFS)

## Day 13 — Reviews + reports
- [x] `Review`, `Report` models + migration `add_reviews_reports` (trimmed per B-33; GIN indexes checked)
- [x] `/api/reviews`: create (sale = SOLD + one ACCEPTED offer, reviewee derived on the server), sale status, public list per user
- [x] Rating average and count recalculated in the same transaction under a `FOR NO KEY UPDATE` row lock; tested, including both sides reviewing at once
- [x] `/api/reports`: listing or user, one per reporter per target; `GET /api/admin/reports` read-only for moderators
- [x] Client: review box in the chat thread, reviews on the public profile, Report dialog on product page and profile
- [x] Server tests: `reviews.test.js` (12), `reports.test.js` (4); test-mode rate limit cap lifted
- [ ] Not built: review edit/delete, review notifications, report resolve flow (Day 16), reviewing sales made without an offer (B-38)

## Day 15 — Kafka events + audit log
- [x] `services/events` adapter: off by default, never blocks or throws, drops events for 30 s after a failed send
- [x] `listing.created` (public only), `offer.accepted` (after commit), `message.sent` (ids only) emitted
- [x] `AuditEvent` table + in-process consumer, idempotent by `eventId`, bad messages skipped
- [x] Kafka (KRaft) in compose, two listeners, no `depends_on`
- [x] Tests: `events.test.js` (11), no broker needed; server 17 suites, 160 tests
- [x] Live check: real broker + real server wrote an audit row; broker stopped: request still 201 in 46 ms, health 200
- [x] Container listener `kafka:19092` reached from a throwaway container on the compose network
- [ ] Not verified live: the offline-recipient chat notification during a broker outage. My script could not clear the 10-minute Redis dedupe key (its Redis client was disconnected), so the delta was 0 with Kafka on and off. The accept notification during a client failure is covered by a test.
- [ ] Not verified: consumer recovery after a broker restart; events published while the broker is down are lost (no outbox)

## Day 14 — AI v1
- [x] ai-service `POST /categorize`: token-protected, schema-constrained answer, fails to null, no key = off
- [x] Server `POST /api/ai/categorize` proxy (login, verified, limiter, validators), fails open, production token check
- [x] `GET /api/products/price-stats` (median, p25, p75; null under 5 listings)
- [x] Client: Suggest category chip, price range hint on Sell, Fair price badge on the product page
- [x] Tests: ai-service pytest (18) added to CI; server `ai.test.js` (10); no test uses the network or demo data
- [x] Browser-checked with AI off: Suggest category shows "No suggestion", price hint and badge render
- [ ] Not run: the real provider call (needs `ANTHROPIC_API_KEY` in `ai-service/.env`, set by Sarthak)
- [ ] Not built: moderation (Day 16), badge on listing cards

## Pre-deploy
- [ ] All env vars set; secrets are not the example values
- [ ] `prisma migrate deploy` run
- [ ] Health checks green for server, AI service, Postgres, Redis, storage
- [ ] Rollback steps known (`Rollback.md`)
