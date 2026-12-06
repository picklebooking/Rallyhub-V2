-- Hand-edited: the old foreign keys are dropped with IF EXISTS because the
-- production database does not have them (schema drift), and a plain DROP
-- CONSTRAINT fails there. Databases that do have them behave as before.
-- DropForeignKey
ALTER TABLE "CourtBooking" DROP CONSTRAINT IF EXISTS "CourtBooking_reservationId_fkey";

-- DropForeignKey
ALTER TABLE "CourtSchedule" DROP CONSTRAINT IF EXISTS "CourtSchedule_reservationId_fkey";

-- DropForeignKey
ALTER TABLE "ReservationEquipment" DROP CONSTRAINT IF EXISTS "ReservationEquipment_equipmentId_fkey";

-- DropForeignKey
ALTER TABLE "ReservationEquipment" DROP CONSTRAINT IF EXISTS "ReservationEquipment_reservationId_fkey";

-- Hand-edited (Prisma cannot generate a backfill): add the column as nullable,
-- fill it from the parent reservation, then make it required. A plain
-- "ADD COLUMN ... NOT NULL" fails on any database that already has rentals.
-- AlterTable
ALTER TABLE "ReservationEquipment" ADD COLUMN     "venueId" TEXT;

UPDATE "ReservationEquipment" AS re
SET "venueId" = r."venueId"
FROM "Reservation" AS r
WHERE r."id" = re."reservationId";

ALTER TABLE "ReservationEquipment" ALTER COLUMN "venueId" SET NOT NULL;

-- Hand-edited: memberships pinned to a venue that no longer exists (venues
-- were hard-deleted with no FK on TenantMember.venueId) grant nothing and
-- would make the new foreign key fail, so remove them first.
DELETE FROM "TenantMember" AS tm
WHERE tm."venueId" IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM "Venue" AS v
    WHERE v."id" = tm."venueId" AND v."tenantId" = tm."tenantId"
  );

-- CreateIndex
CREATE UNIQUE INDEX "Equipment_id_venueId_key" ON "Equipment"("id", "venueId");

-- CreateIndex
CREATE UNIQUE INDEX "Reservation_id_venueId_key" ON "Reservation"("id", "venueId");

-- CreateIndex
CREATE UNIQUE INDEX "Venue_id_tenantId_key" ON "Venue"("id", "tenantId");

-- AddForeignKey
ALTER TABLE "TenantMember" ADD CONSTRAINT "TenantMember_venueId_tenantId_fkey" FOREIGN KEY ("venueId", "tenantId") REFERENCES "Venue"("id", "tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CourtBooking" ADD CONSTRAINT "CourtBooking_reservationId_venueId_fkey" FOREIGN KEY ("reservationId", "venueId") REFERENCES "Reservation"("id", "venueId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CourtSchedule" ADD CONSTRAINT "CourtSchedule_reservationId_venueId_fkey" FOREIGN KEY ("reservationId", "venueId") REFERENCES "Reservation"("id", "venueId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReservationEquipment" ADD CONSTRAINT "ReservationEquipment_reservationId_venueId_fkey" FOREIGN KEY ("reservationId", "venueId") REFERENCES "Reservation"("id", "venueId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReservationEquipment" ADD CONSTRAINT "ReservationEquipment_equipmentId_venueId_fkey" FOREIGN KEY ("equipmentId", "venueId") REFERENCES "Equipment"("id", "venueId") ON DELETE RESTRICT ON UPDATE CASCADE;

