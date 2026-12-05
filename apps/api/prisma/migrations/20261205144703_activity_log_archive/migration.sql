-- CreateTable
CREATE TABLE "ActivityLogArchive" (
    "id" TEXT NOT NULL,
    "seq" BIGINT NOT NULL,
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

    CONSTRAINT "ActivityLogArchive_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ActivityLogArchive_seq_key" ON "ActivityLogArchive"("seq");

-- CreateIndex
CREATE INDEX "ActivityLogArchive_tenantId_seq_idx" ON "ActivityLogArchive"("tenantId", "seq" DESC);

-- CreateIndex
CREATE INDEX "ActivityLogArchive_tenantId_venueId_seq_idx" ON "ActivityLogArchive"("tenantId", "venueId", "seq" DESC);

-- CreateIndex
CREATE INDEX "ActivityLogArchive_tenantId_actorId_seq_idx" ON "ActivityLogArchive"("tenantId", "actorId", "seq" DESC);

-- CreateIndex
CREATE INDEX "ActivityLogArchive_tenantId_action_seq_idx" ON "ActivityLogArchive"("tenantId", "action", "seq" DESC);

-- CreateIndex
CREATE INDEX "ActivityLogArchive_entityType_entityId_idx" ON "ActivityLogArchive"("entityType", "entityId");
