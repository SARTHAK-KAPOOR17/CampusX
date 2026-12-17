# Roadmap.md — Done and pending

## ✅ Done (merged to `main`)
| Day | Delivered | PR |
|---|---|---|
| 1 | Monorepo, Express modular monolith, Prisma, Vite/React/Tailwind, FastAPI skeleton, Docker, CI, `/health` | #1 |
| 2 | JWT access (15m, in-memory) + rotating hashed refresh cookie with reuse detection, bcrypt, RBAC | #14 |
| 3 | OTP email verification, `requireVerifiedStudent`, profile CRUD, avatar upload | #20 |
| 4 | Category/Product, lifecycle state machine, soft delete, hourly expiry cron | #26 |
| 5 / 5B | S3 abstraction (MinIO/S3/R2), sharp pipeline, strict `@chitkara.edu.in` | #33, #35 |
| 6 | tsvector + pg_trgm search, filters/sort, Redis fail-open cache, Redis rate limit, autocomplete, popular searches | #43 |
| 7B | Google Sign-In (ID token), Framer Motion animation system | #48 |
| 8 (UI-2) | Marketplace, product page, dashboard, profile, wishlist, notifications, sell stepper UI | #65 |
| 9 | Fix pass: light theme on tokens, real ESLint, README, bugs B-01…B-10 | #73, #74 |
| 10 | Wishlist + notifications backend (models, APIs, triggers, synced stores) | #72 |
| 11 | Real-time chat: Conversation/Message, `/api/chat`, Socket.IO push, Messages tab, header badge, Chat with Seller | #76, #77 |
| 12 | Offers + hold: `Offer`, `/api/offers`, atomic accept, 48 h hold, offer strip in chat | #79 |
| 13 | Reviews + reports: `Review`, `Report`, `/api/reviews`, `/api/reports`, atomic rating recalculation | #80 |
| 14 | AI v1: ai-service `POST /categorize` (Anthropic API), server proxy `POST /api/ai/categorize`, price range + fair-price badge from our own listings, Sell suggestions | #81 |
| 15 | Kafka events: `services/events` (fail-open, `ENABLE_KAFKA`), `listing.created` / `offer.accepted` / `message.sent`, in-process audit consumer, `AuditEvent` table, Kafka (KRaft) in compose | PR_NUM |

## ⏳ Pending (in order)
| Day | Focus | Main deliverables |
|---|---|---|
| 9 | **Fix pass** | Bugs B-01 … B-08, B-10 (see `Bugs.md`) |
| 10 | Wishlist + Notifications backend | `WishlistItem`, `Notification` models + APIs; stores synced |
| 11 | Real-time chat | Socket.IO, `Conversation`/`Message`, unread counts, chat UI on ProductDetail + Dashboard |
| 16 | Moderation + admin | AI moderation before publish (prohibited items, profanity), admin moderation dashboard |
| 17 | Payments + invoice | Gateway (D-18) test mode, webhook, `Payment`/`Invoice`, PDF invoice + email |

## Not planned unless Sarthak asks
Kubernetes (on the 44-feature list but last priority), mobile app.
