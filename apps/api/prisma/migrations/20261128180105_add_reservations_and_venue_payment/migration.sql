-- CreateEnum
CREATE TYPE "ReservationStatus" AS ENUM ('AWAITING_PAYMENT', 'PAYMENT_SUBMITTED', 'CONFIRMED', 'CANCELLED', 'EXPIRED');

-- AlterTable
ALTER TABLE "CourtBooking" ADD COLUMN     "reservationId" TEXT;

-- AlterTable
ALTER TABLE "CourtSchedule" ADD COLUMN     "reservationId" TEXT;

-- AlterTable
ALTER TABLE "Venue" ADD COLUMN     "eveningRate" DECIMAL(10,2),
ADD COLUMN     "eveningStartsAtMinute" INTEGER NOT NULL DEFAULT 1020,
ADD COLUMN     "hourlyRate" DECIMAL(10,2),
ADD COLUMN     "paymentQrKey" TEXT;

-- CreateTable
CREATE TABLE "Reservation" (
    "id" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "venueId" TEXT NOT NULL,
    "userId" TEXT,
    "status" "ReservationStatus" NOT NULL DEFAULT 'AWAITING_PAYMENT',
    "total" DECIMAL(10,2) NOT NULL,
    "holdExpiresAt" TIMESTAMP(3),
    "proofReferenceNumber" TEXT,
    "proofReceiptKey" TEXT,
    "submittedAt" TIMESTAMP(3),
    "confirmedAt" TIMESTAMP(3),
    "rejectedAt" TIMESTAMP(3),
    "resolvedById" TEXT,
    "rejectionReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Reservation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Reservation_reference_key" ON "Reservation"("reference");

-- CreateIndex
CREATE INDEX "Reservation_venueId_status_idx" ON "Reservation"("venueId", "status");

-- CreateIndex
CREATE INDEX "Reservation_userId_idx" ON "Reservation"("userId");

-- CreateIndex
CREATE INDEX "Reservation_status_holdExpiresAt_idx" ON "Reservation"("status", "holdExpiresAt");

-- CreateIndex
CREATE INDEX "CourtBooking_reservationId_idx" ON "CourtBooking"("reservationId");

-- CreateIndex
CREATE INDEX "CourtSchedule_reservationId_idx" ON "CourtSchedule"("reservationId");

-- AddForeignKey
ALTER TABLE "Reservation" ADD CONSTRAINT "Reservation_venueId_fkey" FOREIGN KEY ("venueId") REFERENCES "Venue"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reservation" ADD CONSTRAINT "Reservation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CourtBooking" ADD CONSTRAINT "CourtBooking_reservationId_fkey" FOREIGN KEY ("reservationId") REFERENCES "Reservation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CourtSchedule" ADD CONSTRAINT "CourtSchedule_reservationId_fkey" FOREIGN KEY ("reservationId") REFERENCES "Reservation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
