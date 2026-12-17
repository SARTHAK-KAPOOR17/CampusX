# Flow.md — How requests and features flow

## 1. Request pipeline (server)
`helmet → cors → body limit → cookieParser → pino-http → rate limit (Redis) → route → validate() → authenticate? → requireRole / requireVerifiedStudent? → controller → service → Prisma / cache → response util → errorHandler`

## 2. Auth
- **Signup/Login** → bcrypt check → issue access JWT (15m, returned in body) + refresh token (random, SHA-256 hash stored in `refresh_tokens`, sent as httpOnly cookie, 7d).
- **Refresh** → `/api/auth/refresh` with the cookie → old token revoked, new pair issued. If a revoked token is reused, revoke **all** of that user's tokens.
- **Client** → token held in Zustand memory. On a 401 the axios interceptor calls `/refresh` once and retries. `App.jsx` runs a silent refresh on boot.
- **Google** → client gets an ID token from Google Identity Services → `POST /api/auth/google` → server verifies it with `google-auth-library` → links or creates the user → auto-verifies `@chitkara.edu.in`.

## 3. Student verification
`POST /verification/request {collegeEmail}` → domain must be `chitkara.edu.in` → 6-digit OTP hashed into `email_otps` (10 min, attempt limit) → email via Nodemailer (console in dev) → `POST /verification/confirm {otp}` → `isVerifiedStudent = true`, `verifiedAt` set.

## 4. Listing lifecycle
```
DRAFT --publish--> ACTIVE <--> RESERVED --> SOLD
                     |  (cron, LISTING_EXPIRY_DAYS) --> EXPIRED
ACTIVE/RESERVED --moderator--> UNDER_REVIEW
```
Owner transitions: DRAFT→ACTIVE (publish), ACTIVE→RESERVED/SOLD, RESERVED→ACTIVE/SOLD. Moderator: →UNDER_REVIEW. Cron `jobs/expireListings.js` runs hourly. Delete is a soft delete (`deletedAt`).

## 5. Image upload
multer (memory) → magic-byte check → sharp: strip EXIF/GPS → 3 WebP sizes + ~20px blur → `services/storage` put → `product_images` row (position, isPrimary) → client gets presigned or CDN URLs.

## 6. Search
`GET /api/products?q&filters&sort` → tsvector match (title A, tags B, description C) → if few results, pg_trgm similarity fallback → filters (category, price, condition, status) → sort with `id` as tie-breaker → cached in Redis (versioned key). `/search/suggest` gives autocomplete; `/search/popular` is backed by Redis `search:popular`.

## 7. Cache invalidation
Product create/update/status/delete → bump version key → old list keys become unreachable. Auth cache (60s) is invalidated right away on role or status change.

## 8. Planned flows (not built)
- **Chat:** client connects Socket.IO with the JWT in `auth.token` (verified students only) → joins room `user:<id>`. Send = `POST /api/chat/conversations/:id/messages` (validated, sanitized, rate limited) → saved with `lastMessageAt` in one transaction → `message:new` emitted to both users' rooms (the client drops duplicates by message id) → if the recipient has no live socket, one `MESSAGE` notification per conversation per 10 min. Reading = `PATCH .../read` → `conversation:read` to the reader's other tabs.
- **Offer (built, Day 12):** buyer `POST /api/offers` (also opens the chat thread) → seller accept/counter/decline → buyer accepts/declines a counter → on accept, listing → RESERVED with a 48 h hold → SOLD, or back to ACTIVE when the seller releases it or the hourly job ends the hold.
- **Review (built, Day 13):** after SOLD, the buyer and seller of an offer-agreed sale can each review once (`POST /api/reviews`); the server picks the reviewee and recalculates `ratingAverage`/`ratingCount` in the same transaction under a row lock. Reports (`POST /api/reports`) wait for the Day 16 moderation UI; moderators can read them at `GET /api/admin/reports`.
- **Events:** after the database commit a service calls `events.publish` (not awaited, off unless `ENABLE_KAFKA=true`) → topic `listing.created` / `offer.accepted` / `message.sent` → the in-process consumer writes one `AuditEvent` row (idempotent by `eventId`). Notifications stay direct calls.
- **AI (built, Day 14):** on request ("Suggest category" in the Sell stepper) → browser `POST /api/ai/categorize` → server (login, verified, limiter) → `ai-service /categorize` with `X-Internal-Token` → LLM → id checked in the ai-service and again on the server → chip "Use <category>". Any failure is `null`, never an error. Price range and the Fair price badge come from `GET /api/products/price-stats` (statistics, no LLM). Moderation before publish is Day 16.
- **Payment + invoice:** checkout → gateway (D-18) → webhook → `payments` row → PDF invoice → email.
