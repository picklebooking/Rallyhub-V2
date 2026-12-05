-- CreateEnum
CREATE TYPE "ReservationSource" AS ENUM ('ONLINE', 'MANUAL');

-- DropForeignKey
ALTER TABLE "CourtSchedule" DROP CONSTRAINT "CourtSchedule_userId_fkey";

-- AlterTable
ALTER TABLE "CourtBooking" ALTER COLUMN "userEmail" DROP NOT NULL;

-- AlterTable
ALTER TABLE "CourtSchedule" ALTER COLUMN "userEmail" DROP NOT NULL,
ALTER COLUMN "userId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Reservation" ADD COLUMN     "guestName" TEXT,
ADD COLUMN     "guestPhone" TEXT,
ADD COLUMN     "source" "ReservationSource" NOT NULL DEFAULT 'ONLINE';

-- AddForeignKey
ALTER TABLE "CourtSchedule" ADD CONSTRAINT "CourtSchedule_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
