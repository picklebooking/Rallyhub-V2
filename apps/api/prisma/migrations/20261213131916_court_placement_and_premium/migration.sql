-- CreateEnum
CREATE TYPE "CourtPlacement" AS ENUM ('INDOOR', 'OUTDOOR');

-- AlterTable
ALTER TABLE "Court" ADD COLUMN     "eveningRate" DECIMAL(10,2),
ADD COLUMN     "hourlyRate" DECIMAL(10,2),
ADD COLUMN     "isPremium" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "placement" "CourtPlacement";
