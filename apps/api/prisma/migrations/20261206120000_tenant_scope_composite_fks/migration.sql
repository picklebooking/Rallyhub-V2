-- DropForeignKey
ALTER TABLE "CourtBooking" DROP CONSTRAINT "CourtBooking_reservationId_fkey";

-- DropForeignKey
ALTER TABLE "CourtSchedule" DROP CONSTRAINT "CourtSchedule_reservationId_fkey";

-- DropForeignKey
ALTER TABLE "ReservationEquipment" DROP CONSTRAINT "ReservationEquipment_equipmentId_fkey";

-- DropForeignKey
ALTER TABLE "ReservationEquipment" DROP CONSTRAINT "ReservationEquipment_reservationId_fkey";

-- AlterTable
ALTER TABLE "ReservationEquipment" ADD COLUMN     "venueId" TEXT NOT NULL;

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

