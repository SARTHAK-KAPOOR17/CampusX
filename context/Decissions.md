# Decissions.md — Architecture decisions (short ADRs)

Format: **ID · Decision · Why · Status**. Add new ones at the bottom. Never edit an accepted one; supersede it instead.

| ID | Decision | Why | Status |
|---|---|---|---|
| D-01 | Modular monolith (Express), not microservices | 20-day solo build; simpler deploy; modules can be split later | Accepted |
| D-02 | PostgreSQL + Prisma instead of MongoDB/Mongoose | Relational data (users, listings, offers, reviews), FTS, transactions | Accepted (supersedes original doc) |
| D-03 | JWT access token 15m in memory + opaque refresh cookie (hashed, rotated, reuse detection) | Protects against XSS token theft; logs out everywhere on reuse | Accepted |
| D-04 | Verification only for `@chitkara.edu.in`, via 6-digit OTP (SHA-256 hashed) | Campus trust boundary | Accepted (Day 5B) |
| D-05 | Google Sign-In via ID token; a `@chitkara.edu.in` Google account auto-verifies | One-tap login; Google already proves the email | Accepted (Day 7B) |
| D-06 | Listing lifecycle state machine in `products.service.js` | One source of truth for status changes | Accepted |
| D-07 | Soft delete (`deletedAt`) for products | Audit and recovery | Accepted |
| D-08 | Storage abstraction: MinIO (dev) / S3 / R2 (prod) | Same code across environments; R2 fits the Cloudflare deploy | Accepted |
| D-09 | Images → sharp → 3 WebP variants + blur placeholder, EXIF/GPS stripped | Performance + privacy | Accepted |
| D-10 | Search on Postgres `tsvector` (weights A/B/C) + `pg_trgm` typo fallback, not Elasticsearch | No extra infra; good enough for campus scale | Accepted |
| D-11 | Redis cache **fails open**; versioned invalidation; stampede lock | Redis outage must not take the app down | Accepted |
| D-12 | Redis-backed rate limiting (`rate-limit-redis`) | Works across multiple server instances | Accepted |
| D-13 | Python only in `ai-service` (FastAPI) | Sarthak's rule: MERN + Python for AI only | Accepted |
| D-14 | Theme via Tailwind `darkMode: 'class'` + `cx-*` tokens | Light/dark/system switcher | Accepted, **not fully applied** (see B-05) |
| D-15 | Chat: Socket.IO pushes, REST sends. Socket authenticated with the access token in the handshake `auth` (never the URL); each user joins room `user:<id>` | Real-time; reuses the JWT; sending over REST keeps `express-validator` + `sanitize.js` + rate limits + supertest coverage. No redis adapter yet: it doesn't fail open and there is one instance | Accepted (Day 11) |
| D-16 | Kafka as the event bus: `listing.created` (= first published: create without draft, or publish a draft; not a relist, hold release or moderator restore), `offer.accepted`, `message.sent` | Audit log now. Built in Day 15 as an in-process producer and consumer behind `ENABLE_KAFKA` (default off, fails open). **Not built:** `user.registered`, a notifications consumer (notifications stay direct calls: a consumer would double them or make them depend on an optional broker), AI jobs, an audit read API (Day 16). One server process does not need a broker; this is the roadmap item, not a scaling fix. Risks: kafkajs 2.2.4 last released 2023-02-27; a publish during an outage is lost (no outbox). | Accepted |
| D-17 | AI features call an LLM API from FastAPI. Day 14 built it on the Anthropic API (`anthropic` SDK, default `claude-opus-5-5`, set with `LLM_MODEL`) for categorize only. Price range and the fair-price badge are plain statistics over our own listings, not an LLM (an LLM has no data on campus prices). Moderation still open (Day 16) | Fast to build; avoids training models. Browser → server → ai-service, never browser → ai-service for AI calls | Accepted for categorize; provider choice to be confirmed by Sarthak |
| D-18 | Payment gateway for the invoice feature | **Open:** Razorpay test mode suggested; Sarthak to confirm | Open |
| D-19 | WhatsApp messaging provider | **Open:** WhatsApp Cloud API vs Twilio; Sarthak to confirm | Open |
| D-20 | Deploy target | Cloudflare (Pages for client, R2 for media) + a container host for server/AI. **Open:** which host | Open |
