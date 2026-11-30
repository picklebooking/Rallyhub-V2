CREATE TYPE "ClosureScope" AS ENUM ('VENUE', 'COURTS');
CREATE TYPE "ClosureReason" AS ENUM ('MAINTENANCE', 'WEATHER', 'PRIVATE_EVENT', 'HOLIDAY', 'OTHER');

CREATE TABLE "VenueClosure" (
    "id" TEXT NOT NULL,
    "venueId" TEXT NOT NULL,
    "scope" "ClosureScope" NOT NULL,
    "courtIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "reason" "ClosureReason" NOT NULL,
    "note" TEXT,
    "localDate" TEXT NOT NULL,
    "allDay" BOOLEAN NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "createdById" TEXT NOT NULL,
    "updatedById" TEXT NOT NULL,
    "removedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "VenueClosure_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "VenueClosure_venueId_startsAt_endsAt_idx" ON "VenueClosure"("venueId", "startsAt", "endsAt");
CREATE INDEX "VenueClosure_venueId_removedAt_idx" ON "VenueClosure"("venueId", "removedAt");
ALTER TABLE "VenueClosure" ADD CONSTRAINT "VenueClosure_venueId_fkey" FOREIGN KEY ("venueId") REFERENCES "Venue"("id") ON DELETE CASCADE ON UPDATE CASCADE;
