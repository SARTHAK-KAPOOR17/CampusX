# Constraints.md — Hard rules for CampusX

Read this before any change. If a task conflicts with a rule here, stop and ask.

## Product rules
- Only students with a **`@chitkara.edu.in`** email can be verified. No other domains, no `.edu` fallback.
- Roles: `STUDENT`, `MODERATOR`, `ADMIN`. Nothing else.
- Only verified students (`requireVerifiedStudent`) can publish listings, chat, make offers or review.
- Build only features on the 44-feature list, plus the extras Sarthak added: Google sign-in, UI animations, invoice generation, WhatsApp messaging, light/dark theme. **No new features unless Sarthak asks.**

## Stack rules
- Backend: Node.js + Express **modular monolith** (`server/src/modules/<domain>`). No separate Node microservices.
- DB: **PostgreSQL + Prisma**. No Mongoose or MongoDB.
- Frontend: React 18 + Vite + Tailwind + Zustand + Framer Motion.
- Python is used **only** for AI, in `ai-service/` (FastAPI).
- Cache and rate limits: Redis (ioredis). Redis must **fail open**, so the app keeps working if Redis is down.
- Object storage goes through `server/src/services/storage` (MinIO in dev, S3 or R2 in prod). Never call the AWS SDK directly from a module.

## Security rules
- The access token stays **in memory only** (Zustand). Never localStorage or sessionStorage.
- The refresh token is an httpOnly cookie, stored SHA-256 hashed and rotated, with reuse detection. Don't weaken this.
- Never commit `.env`. Only `*.env.example` is committed.
- All user text goes through `utils/sanitize.js`. All inputs go through `express-validator` in `<module>.validators.js`.
- Uploads: check magic bytes, strip EXIF, and process with `sharp` only.

## Code rules (Karpathy guidelines)
1. State assumptions first. Ask if something is unclear.
2. Write the minimum code. No speculative abstractions.
3. Make surgical diffs. Don't reformat or refactor unrelated code.
4. Define "done" as a test or check, then make it pass.

## UI rules
- Use theme tokens (`cx-*` classes from `styles/tokens.css`, Tailwind `darkMode: 'class'`). **Never hardcode `slate-900`-style colours** in new code.
- Respect `prefers-reduced-motion`.

## Process rules
- One branch per day or feature: `feature/day-N-<slug>` or `fix/<slug>`.
- Every day: create GitHub issues, open a PR, squash-merge to `main`.
- After each task, update `DIFFS.md`, `Hangover.md`, `Checklist.md`, and `Bugs.md` if needed.
- Don't scan the whole codebase. Use these context files and open only the files they point to.
