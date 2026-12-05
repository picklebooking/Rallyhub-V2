-- CreateTable
CREATE TABLE "ActivityLog" (
    "id" TEXT NOT NULL,
    "seq" BIGSERIAL NOT NULL,
    "tenantId" TEXT,
    "venueId" TEXT,
    "actorId" TEXT,
    "actorName" TEXT NOT NULL,
    "actorEmail" TEXT,
    "actorRole" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "entityLabel" TEXT,
    "summary" TEXT NOT NULL,
    "before" JSONB,
    "after" JSONB,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ActivityLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ActivityLog_seq_key" ON "ActivityLog"("seq");

-- CreateIndex
CREATE INDEX "ActivityLog_tenantId_seq_idx" ON "ActivityLog"("tenantId", "seq" DESC);

-- CreateIndex
CREATE INDEX "ActivityLog_tenantId_venueId_seq_idx" ON "ActivityLog"("tenantId", "venueId", "seq" DESC);

-- CreateIndex
CREATE INDEX "ActivityLog_tenantId_actorId_seq_idx" ON "ActivityLog"("tenantId", "actorId", "seq" DESC);

-- CreateIndex
CREATE INDEX "ActivityLog_tenantId_action_seq_idx" ON "ActivityLog"("tenantId", "action", "seq" DESC);

-- CreateIndex
CREATE INDEX "ActivityLog_entityType_entityId_idx" ON "ActivityLog"("entityType", "entityId");
