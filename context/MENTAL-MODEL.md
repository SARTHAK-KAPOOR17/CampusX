# MENTAL-MODEL.md — CampusX in one page

## What it is
OLX/Flipkart for **one campus**. Only verified Chitkara students can sell, chat, offer and review. Trust is the product: a verified badge, ratings, moderation.

## The core loop
**Verify → List → Discover → Talk → Deal → Review**
| Step | Status |
|---|---|
| Verify (OTP / Google) | ✅ built |
| List (Sell stepper, images, lifecycle) | ✅ built |
| Discover (search, filters, cache) | ✅ built |
| Talk (chat) | ✅ built (Day 11) |
| Deal (offers, reserve, payment, invoice) | ❌ Days 12, 17 |
| Review (ratings, reports) | ✅ built (Day 13) |
Right now the loop **stops after Discover**. A buyer can find an item but can't contact the seller. Closing this loop matters more than anything else.

## How to think about the code
- **Each domain is a module** (`server/src/modules/<x>`): routes → controller → service → Prisma. If you need a new thing, it's a new module, not edits across five modules.
- **The service owns the rules.** Status changes only go through the state machine in `products.service.js`.
- **Infra sits behind adapters**: `services/storage`, `services/cache`, `services/events`, and later `services/ai`. Modules never talk to S3, Redis or Kafka directly.
- **Everything optional fails open**: Redis, AI (`ENABLE_AI`) and Kafka (`ENABLE_KAFKA`) now; WhatsApp later gets an `ENABLE_*` flag so the core marketplace runs without them.
- **The client mirrors the server**: one page per flow, a Zustand store per concern, and all HTTP calls through `services/api.js`.

## What "AI-powered" will mean (keep it small)
1. Auto-category from the title and description (built, Day 14; tags not built).
2. Fair-price hint (built, Day 14, plain statistics over our listings, not an LLM).
3. Moderation before publish.
4. (Optional) Visual "similar items".
All of these live behind the FastAPI service, and the server calls them over HTTP.

## Where to look first
| Question | File |
|---|---|
| Rules I must follow | `Constraints.md` |
| Where we stopped | `Hangover.md` |
| What's broken | `Bugs.md` |
| What's next | `Roadmap.md` → `Checklist.md` |
| Where code lives | `Architechture.md` |
| Data shape | `MODELS.md` |
| How a flow works | `Flow.md` |
| Why it's built this way | `Decissions.md` |
