# Architechture.md — CampusX system map

## Services (docker-compose)
| Service | Tech | Port | Status |
|---|---|---|---|
| `client` | React 18 + Vite + Tailwind | 5173 | Live |
| `server` | Node 20 + Express + Prisma | 5000 | Live |
| `ai-service` | FastAPI (Python 3.11) | 8000 | `/health`, `POST /categorize` (token-protected, called by the server only) |
| `postgres` | PostgreSQL (tsvector + pg_trgm) | 5432 | Live |
| `redis` | Redis (cache, rate limit) | 6379 | Live |
| `minio` | S3-compatible storage | 9000 | Live |
| `kafka` | Kafka KRaft, apache/kafka:3.9.0 | 9092 (host, 127.0.0.1) / 19092 (containers) | Optional, `ENABLE_KAFKA` |
| qdrant, prometheus, grafana | — | — | **Not added yet** |

```
client ──HTTP/axios (+401 refresh interceptor)──> server ──Prisma──> postgres
                                                  ├─ ioredis ──> redis
                                                  ├─ S3 SDK ──> minio / S3 / R2
                                                  └─ (planned) HTTP ──> ai-service
```

## Server layout (`server/src`)
```
app.js           express app; mounts routes under /api/*
index.js         boots the server and cron
config/          index.js (env), db.js (Prisma client)
middleware/      auth.js (authenticate, requireRole, requireVerifiedStudent)
                 security.js (helmet, cors, rate limits) · validator.js · errorHandler.js
modules/<name>/  <name>.routes.js · .controller.js · .service.js · .validators.js
services/        cache/ (Redis fail-open) · images/ (sharp pipeline) · storage/ (S3 abstraction)
jobs/            expireListings.js (hourly cron)
utils/           AppError · asyncHandler · logger (pino) · mailer · response · sanitize · userFormatter
prisma/          schema.prisma + migrations (day2 … day7b)
tests/           Jest + Supertest (auth, googleAuth, health, images, products, search, users, verification)
```
Rule: routes → controller → service → Prisma. Business logic lives in the service only.

## API routes (mounted in `app.js`)
| Prefix | Module | Key endpoints |
|---|---|---|
| `/api/health` | health | GET `/` |
| `/api/auth` | auth | `/config` `/signup` `/login` `/google` `/refresh` `/logout` `/logout-all` `/set-password` `/me` |
| `/api/verification` | verification | POST `/request` · POST `/confirm` · GET `/status` |
| `/api/users` | users | GET+PATCH `/me/profile` · POST `/me/avatar` · GET `/:id` |
| `/api/categories` | categories | GET `/` |
| `/api/products` | products + product-images | GET `/` `/mine` `/:id` · POST `/` · PATCH `/:id` · POST `/:id/publish` · POST `/:id/status` · POST `/:id/images` · PATCH `/:id/images/order` · DELETE `/:id/images/:imageId` · DELETE `/:id` |
| `/api/search` | search | GET `/suggest` `/popular` |
| `/api/wishlist` | wishlist | GET `/` `/ids` · POST `/:productId` · DELETE `/:productId` |
| `/api/notifications` | notifications | GET `/` `/unread-count` · PATCH `/:id/read` · POST `/read-all` · DELETE `/:id` |
| `/api/dashboard` | dashboard | GET `/summary` |
| `/api/chat` | chat | POST `/conversations` (get or create for a product) · GET `/conversations` `/unread-count` `/conversations/:id/messages` · POST `/conversations/:id/messages` · PATCH `/conversations/:id/read` |

Sockets: Socket.IO on the same port (`modules/chat/chat.socket.js`), events `message:new`, `conversation:read`. Sockets reuse `CORS_ORIGIN`.
| `/api/admin` | admin | GET `/users` · PATCH `/users/:id/role` `/users/:id/status` `/products/:id/status` |

## Client layout (`client/src`)
```
App.jsx       routes + silent refresh on boot
pages/        Landing, Login, Signup, Verification, Dashboard, Profile, PublicProfile,
              Marketplace, ProductDetail, Sell (+/sell/:id/edit), MyListings,
              Wishlist, Notifications, About, Privacy, Safety, Terms
components/   Header, Navbar, Footer, MobileBottomNav, NotificationBell, ThemeToggle,
              SearchBarAutocomplete, ProductImageUploader, SmartImage, badges, ui/*
store/        authStore (in-memory token) · wishlistStore (API, loaded on login) · notificationStore (API, polls unread count every 30 s) · chatStore (inbox, threads, unread; socket started from `App.jsx` for verified students)
chat UI:      `components/ChatPanel.jsx` (Dashboard Messages tab) · `services/chatSocket.js` · Navbar Messages link with unread badge · ProductDetail "Chat with Seller"
services/api.js  axios instance + refresh interceptor + API wrappers
context/ThemeContext.jsx  light / dark / system
lib/motion.js  Framer Motion variants · styles/tokens.css  theme tokens
```

## Planned additions (see Roadmap.md)
- `modules/offers`, `modules/reviews`, `modules/reports`, `modules/payments` (+ invoice PDF)
- `ai-service` moderation (Day 16); categorize is built (`app/categorize.py`, server `modules/ai`)
- `/metrics` (prom-client) + Prometheus + Grafana in docker-compose
