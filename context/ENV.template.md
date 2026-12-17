# ENV.template.md — Environment variables

Real values go in `.env` (never committed). Keep `*.env.example` in sync with this file.
⚠️ Change every `change-me`, the admin password and the Redis password in production.

## Server (`server/.env`)
| Var | Example | Purpose |
|---|---|---|
| PORT | 5000 | API port |
| NODE_ENV | development | env |
| DATABASE_URL | postgresql://campusx_user:***@localhost:5432/campusx_db?schema=public | Postgres |
| CORS_ORIGIN | http://localhost:5173,http://localhost:3000 | allowed origins |
| RATE_LIMIT_WINDOW_MS / RATE_LIMIT_MAX | 900000 / 100 (dev example: 1000) | global limit |
| AUTH_RATE_LIMIT_WINDOW_MS / AUTH_RATE_LIMIT_MAX | 900000 / 20 (dev example: 200) | auth limit |
| BODY_LIMIT | 10mb | body size |
| LOG_LEVEL | info | pino |
| JWT_ACCESS_SECRET | 64+ random chars | access token signing |
| JWT_ACCESS_EXPIRES_IN | 15m | |
| JWT_REFRESH_EXPIRES_DAYS | 7 | |
| BCRYPT_ROUNDS | 12 | |
| ADMIN_NAME / ADMIN_EMAIL / ADMIN_PASSWORD | — | seed admin |
| ALLOWED_COLLEGE_DOMAINS | chitkara.edu.in | **must stay this** |
| OTP_EXPIRY_MINUTES | 10 | |
| SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASS | — / 587 | email (empty = console in dev) |
| EMAIL_FROM | CampusX <noreply@…> | |
| LISTING_EXPIRY_DAYS | 60 | cron |
| ENABLE_CRON | true | |
| STORAGE_ENDPOINT | http://localhost:9000 | MinIO/S3/R2 |
| STORAGE_PUBLIC_ENDPOINT | — | public URL base |
| STORAGE_REGION / STORAGE_BUCKET | us-east-1 / campusx-media | |
| STORAGE_ACCESS_KEY / STORAGE_SECRET_KEY | — | |
| STORAGE_FORCE_PATH_STYLE | true | MinIO needs true |
| CDN_BASE_URL | — | optional CDN |
| SIGNED_URL_EXPIRY_SECONDS | 900 | |
| REDIS_PASSWORD / REDIS_URL | — / redis://:***@127.0.0.1:6379 | |
| CACHE_DEFAULT_TTL_SECONDS | 60 | |
| AUTH_CACHE_TTL_SECONDS | 60 | |
| CATEGORIES_CACHE_TTL_SECONDS | 3600 | |
| POPULAR_CACHE_TTL_SECONDS | 300 | |
| SUGGEST_CACHE_TTL_SECONDS | 60 | |
| PRODUCT_DETAIL_CACHE_TTL_SECONDS | 30 | |
| GOOGLE_CLIENT_ID | — | Google ID token audience |
| GOOGLE_AUTO_VERIFY_COLLEGE | true | |
| ENABLE_AI | false | turns on `POST /api/ai/categorize` (off = it answers null) |
| AI_SERVICE_URL | http://localhost:8000 (compose: http://ai-service:8000) | where the server calls the ai-service |
| AI_SERVICE_TOKEN | long random string | sent as `X-Internal-Token`; must equal the ai-service value; the server refuses to start with ENABLE_AI=true and this empty in production |
| AI_TIMEOUT_MS | 12000 | must exceed twice the ai-service `LLM_TIMEOUT_SECONDS` (one retry) plus about 1 s |

## Client (`client/.env`)
| Var | Example |
|---|---|
| VITE_API_URL | http://localhost:5000 |
| VITE_AI_SERVICE_URL | http://localhost:8000 |
| VITE_GOOGLE_CLIENT_ID | — |

## AI service (`ai-service/.env`)
| Var | Example |
|---|---|
| PORT / HOST | 8000 / 0.0.0.0 |
| ENV | development |
| APP_NAME | CampusX AI Microservice |
| CORS_ORIGIN | http://localhost:5173,http://localhost:3000,http://localhost:5000 (REST and Socket.IO) |
| AI_SERVICE_TOKEN | same value as the server | required whenever `ANTHROPIC_API_KEY` is set (any `ENV`); calls without it get 401 |
| ANTHROPIC_API_KEY | — | provider key, `ai-service/.env` only, never a `VITE_*` var. Empty = AI off |
| LLM_MODEL | claude-opus-5-5 | provider model id |
| LLM_TIMEOUT_SECONDS | 5 | per provider call |

## Planned (add when the feature is built)
| Var | Day | Purpose |
|---|---|---|
| ENABLE_KAFKA (default false), KAFKA_BROKERS (`localhost:9092`; `kafka:19092` in compose), KAFKA_CLIENT_ID, KAFKA_GROUP_ID | 15 | events + audit consumer |
| PAYMENT_KEY_ID, PAYMENT_KEY_SECRET, PAYMENT_WEBHOOK_SECRET | 17 | gateway (D-18) |
| METRICS_ENABLED, GRAFANA_ADMIN_PASSWORD | 18 | observability |
| WHATSAPP_TOKEN, WHATSAPP_PHONE_ID, ENABLE_WHATSAPP | 19 | WhatsApp (D-19) |
| QDRANT_URL | 19 | visual search |
