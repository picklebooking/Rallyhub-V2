-- CreateTable
CREATE TABLE "VenueRequest" (
    "id" TEXT NOT NULL,
    "venueName" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "courtCount" INTEGER NOT NULL,
    "socialPage" TEXT NOT NULL,
    "contactName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "handledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VenueRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "VenueRequest_createdAt_idx" ON "VenueRequest"("createdAt");

-- CreateIndex
CREATE INDEX "VenueRequest_email_handledAt_idx" ON "VenueRequest"("email", "handledAt");
