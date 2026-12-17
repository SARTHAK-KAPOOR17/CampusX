# MODELS.md — Data models (Prisma, `server/prisma/schema.prisma`)

## Enums
- `Role`: STUDENT · MODERATOR · ADMIN
- `AuthProvider`: LOCAL · GOOGLE
- `Condition`: NEW · LIKE_NEW · GOOD · FAIR · USED
- `ListingStatus`: DRAFT · ACTIVE · RESERVED · SOLD · EXPIRED · UNDER_REVIEW

## Current models
**User** (`users`): id (uuid), name, email (unique), passwordHash?, googleId? (unique), authProvider, emailVerified, role, isActive, collegeEmail? (unique), isVerifiedStudent, verifiedAt?, avatarKey?, course?, branch?, year?, bio? (300), ratingAverage (0), ratingCount (0), createdAt, updatedAt → refreshTokens[], emailOtps[], products[]

**RefreshToken** (`refresh_tokens`): id, userId → User (cascade), tokenHash (unique), expiresAt, revokedAt?, userAgent?, ip?, createdAt · idx userId

**EmailOtp** (`email_otps`): id, userId → User (cascade), collegeEmail, otpHash, expiresAt, attempts, consumedAt?, createdAt · idx userId, collegeEmail

**Category** (`categories`): id, name (unique), slug (unique), description?, createdAt → products[]

**Product** (`products`): id, sellerId → User (cascade), categoryId? → Category (restrict), title (120), description? (2000), price? Decimal(10,2), condition?, status (DRAFT), isNegotiable (true), viewCount, tags String[], publishedAt?, expiresAt?, soldAt?, deletedAt? (soft delete), searchVector tsvector, createdAt, updatedAt → images[]
Indexes: sellerId, categoryId, status, price, createdAt, (status, categoryId, price), (status, publishedAt) + GIN on searchVector and trigram (raw SQL migration).

**ProductImage** (`product_images`): id, productId → Product (cascade), storageKey, position, isPrimary, width, height, sizeBytes, blurDataUrl, createdAt · idx productId

**WishlistItem** (`wishlist_items`, migration `20261130070000_add_wishlist_notification_dashboard`): id, userId → User (cascade), productId → Product (cascade), createdAt · unique (userId, productId) · idx (userId, createdAt), productId

**Notification** (`notifications`, same migration): id, userId → User (cascade), type `NotificationType` (MESSAGE | OFFER | SALE | LISTING | TRANSACTION | ALERT | SYSTEM), title (120), body (300), data Json? (e.g. `{ productId, status }`), readAt?, createdAt · idx (userId, readAt, createdAt)

**Conversation** (`conversations`, migration `20261217120000_add_chat`): id, productId → Product (cascade), buyerId → User (cascade), sellerId → User (cascade), lastMessageAt?, createdAt · unique (productId, buyerId) · idx (buyerId, lastMessageAt), (sellerId, lastMessageAt). Cascade on Product is safe: only never-published DRAFTs are hard-deleted, and nothing moves back to DRAFT.

**Message** (`messages`, same migration): id, conversationId → Conversation (cascade), senderId → User (cascade), body (2000), readAt?, createdAt · idx (conversationId, createdAt)

**Offer** (`offers`, migration `add_offers`): id, productId → Product (cascade), buyerId → User (cascade), sellerId → User (cascade), amount Decimal(10,2), proposedBy `OfferProposer` (BUYER | SELLER; a counter is SELLER), status `OfferStatus` (PENDING | COUNTERED | ACCEPTED | DECLINED | EXPIRED | WITHDRAWN), parentOfferId? (the offer a counter answers, no FK), holdUntil? (set on accept, 48 h), createdAt, updatedAt · idx (productId, status), (buyerId, createdAt), (sellerId, createdAt)

**Review** (`reviews`, migration `add_reviews_reports`): id, productId → Product (cascade), reviewerId → User (cascade), revieweeId → User (cascade; set by the server from the sale), rating Int 1..5, comment? (500), createdAt · unique (productId, reviewerId) · idx (revieweeId, createdAt)

**Report** (`reports`, same migration): id, reporterId → User (cascade), targetType `ReportTarget` (LISTING | USER), targetId (no FK; a product or user id), reason `ReportReason` (SPAM | PROHIBITED_ITEM | SCAM | HARASSMENT | OTHER), details? (500), status `ReportStatus` (OPEN | RESOLVED | DISMISSED), createdAt · unique (reporterId, targetType, targetId) · idx (status, createdAt), (targetType, targetId)

**AuditEvent** (`audit_events`, migration `add_audit_events`): id (the producer's `eventId`, so redelivery is idempotent), type (`listing.created` / `offer.accepted` / `message.sent`), actorId?, entityId, data (Json, ids only), createdAt. Index `[type, createdAt]`. No foreign keys on purpose: rows outlive a deleted user or listing. Written only by the Kafka consumer.

## Planned models (draft — confirm before migrating)
```prisma
model Payment {                 // Day 17
  id String @id @default(uuid()); productId String; buyerId String; sellerId String
  amount Decimal @db.Decimal(10,2); gatewayOrderId String @unique; gatewayPaymentId String?
  status String; invoiceNumber String? @unique; invoiceKey String?; createdAt DateTime @default(now())
}
```
Rule: when a model ships, move it from "Planned" to "Current" and note the migration name.
