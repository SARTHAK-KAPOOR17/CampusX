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

## ⏳ Pending (in order)
| Day | Focus | Main deliverables |
|---|---|---|
| 9 | **Fix pass** | Bugs B-01 … B-08, B-10 (see `Bugs.md`) |
| 10 | Wishlist + Notifications backend | `WishlistItem`, `Notification` models + APIs; stores synced |
| 11 | Real-time chat | Socket.IO, `Conversation`/`Message`, unread counts, chat UI on ProductDetail + Dashboard |
| 12 | Offers + hold | `Offer` model (make/counter/accept/decline), RESERVED hold timer, offer UI |
| 13 | Reviews + reports | `Review` (one per side per sale), rating recalculation, `Report` for listings/users |
| 14 | AI v1 | FastAPI `/categorize` + `/price` via LLM API; Sell stepper suggestions; "fair price" badge |
| 15 | Kafka events | Producer/consumer service; `listing.created`, `offer.accepted`, `message.sent`; notifications consumer; audit log |
| 16 | Moderation + admin | AI moderation before publish (prohibited items, profanity), admin moderation dashboard |
| 17 | Payments + invoice | Gateway (D-18) test mode, webhook, `Payment`/`Invoice`, PDF invoice + email |
| 18 | Observability | `prom-client` `/metrics`, Prometheus + Grafana in compose, pino trace IDs |
| 19 | WhatsApp + visual search (optional) | WhatsApp notifications (D-19); Qdrant CLIP "similar items" if time allows |
| 20 | Launch | Playwright e2e, k6 load test, OWASP pass, Swagger docs, Cloudflare deploy, demo seed data |

## Not planned unless Sarthak asks
Kubernetes (on the 44-feature list but last priority), mobile app.
