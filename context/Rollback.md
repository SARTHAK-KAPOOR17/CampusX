# Rollback.md — How to undo safely

## Code (squash-merged PR)
```bash
git checkout main && git pull
git revert <squash-commit-sha>      # e.g. 1004a95 for UI-2
git push origin main                # or open a revert PR
```
Never `git push --force` to `main`.

## Database (Prisma has no "down" migrations)
1. **Before** risky migrations, back up: `pg_dump -Fc -U campusx_user campusx_db > backup_$(date +%F).dump`
2. To undo a migration that was already applied:
   - Write a new migration that reverses it (drop the added column/table, restore the old one).
   - `npx prisma migrate dev --name revert_<slug>`
3. If a migration failed halfway: `npx prisma migrate resolve --rolled-back <migration_name>`, fix it, re-run.
4. Full restore (last resort): `pg_restore -c -U campusx_user -d campusx_db backup_<date>.dump`

Rule: **additive first.** Add new columns as nullable, backfill, then make them required in a later migration. This keeps every step reversible.

## Docker / deploy
- Tag images by git SHA (`campusx-server:<sha>`), never only `latest`.
- Roll back: redeploy the previous SHA tag, then `docker compose up -d server`.

## Feature-level kill switches
| Feature | Switch |
|---|---|
| Expiry cron | `ENABLE_CRON=false` |
| Google auto-verify | `GOOGLE_AUTO_VERIFY_COLLEGE=false` |
| Redis | fails open; stop Redis and the app still works (slower) |
| Planned: AI, Kafka, WhatsApp | add `ENABLE_AI`, `ENABLE_KAFKA`, `ENABLE_WHATSAPP` flags when building them |

## Storage
Objects are never overwritten (new key per upload). To roll back an image, point `product_images.storageKey` back to the old key.

## After any rollback
Update `Hangover.md` (what was rolled back and why) and `Bugs.md`.
