-- CreateTable
CREATE TABLE "audit_events" (
    "id" TEXT NOT NULL,
    "type" VARCHAR(60) NOT NULL,
    "actorId" TEXT,
    "entityId" TEXT NOT NULL,
    "data" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "audit_events_type_createdAt_idx" ON "audit_events"("type", "createdAt");
