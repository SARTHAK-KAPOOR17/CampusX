# Dependencies.md — Packages and services

Don't add a package if an existing one already does the job. Note every new dependency here with the reason.

## Server (`server/package.json`, Node ≥ 20)
| Package | Used for |
|---|---|
| express 4, cors, helmet, cookie-parser | HTTP + security headers |
| express-validator 7 | input validation (`*.validators.js`) |
| express-rate-limit 7 + rate-limit-redis 4 | rate limiting |
| @prisma/client 5 / prisma 5 (dev) | ORM + migrations |
| jsonwebtoken 9, bcryptjs 3 | access tokens, password hashing |
| google-auth-library 11 | Google ID token verification |
| ioredis 6 | cache, popular searches |
| @aws-sdk/client-s3, @aws-sdk/s3-request-presigner | storage (MinIO/S3/R2) |
| multer 2, sharp 0.35 | uploads + image processing |
| nodemailer 10 | OTP email |
| node-cron 4 | listing expiry job |
| socket.io 4 | chat push (rooms per user) |
| pino 9, pino-http, pino-pretty | logging |
| dotenv | env loading |
| jest 29, supertest 7, cross-env, nodemon (dev) | tests + dev server |
| socket.io-client 4 (dev) | socket test |
| eslint 10, @eslint/js, globals (dev) | lint (`eslint.config.js`) |

## Client (`client/package.json`)
| Package | Used for |
|---|---|
| react 18, react-dom, react-router-dom 7 | UI + routing |
| zustand 5 | state (auth, wishlist, notifications) |
| axios | API client + refresh interceptor |
| framer-motion 14 | animations (LazyMotion + domAnimation) |
| lucide-react | icons |
| react-hot-toast | toasts |
| @fontsource/inter | font |
| tailwindcss 3, postcss, autoprefixer, vite 6, @vitejs/plugin-react (dev) | build + styling |
| vitest (dev) | client unit tests (`npm test`, run in CI); @testing-library/react, jest-dom, jsdom are installed but unused so far |
| socket.io-client 4 | chat socket (`services/chatSocket.js`) |
| eslint 9, @eslint/js, globals, eslint-plugin-react, eslint-plugin-react-hooks (dev) | lint (`eslint.config.js`); eslint 9 because eslint-plugin-react does not support 10 yet |

## AI service (`ai-service/requirements.txt`, Python 3.11)
fastapi, uvicorn[standard], pydantic 2, pydantic-settings, python-dotenv, anthropic (Day 14, the only LLM SDK, `requirements.txt`)
Dev/CI only (`requirements-dev.txt`): pytest, httpx (needed by FastAPI's TestClient)

## Infrastructure (docker-compose)
postgres · redis · minio · server · client · ai-service

## Planned (add only when the day comes)
| Day | Package / service | Why |
|---|---|---|
| later | @socket.io/redis-adapter | only when running more than one server instance; add re-auth + fail-open handling with it |
| 15 | `kafkajs` 2.2.4 (exact; last release 2023-02-27, watch it) + `apache/kafka:3.9.0` (KRaft) container | event bus |
| 17 | gateway SDK (D-18), pdfkit | payments + invoice PDF |
| 18 | prom-client; prometheus + grafana containers | metrics |
| 19 | qdrant container, CLIP model (optional) | visual search |
| 20 | @playwright/test, k6, swagger-ui-express | e2e, load, API docs |
