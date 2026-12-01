-- CreateEnum
CREATE TYPE "CourtSetting" AS ENUM ('INDOOR', 'OUTDOOR', 'BOTH');

-- AlterTable
ALTER TABLE "Venue" ADD COLUMN     "amenities" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "courtSetting" "CourtSetting",
ADD COLUMN     "facebookUrl" TEXT,
ADD COLUMN     "instagramUrl" TEXT,
ADD COLUMN     "latitude" DECIMAL(9,6),
ADD COLUMN     "longitude" DECIMAL(9,6),
ADD COLUMN     "termsAcceptedAt" TIMESTAMP(3),
ADD COLUMN     "termsVersion" TEXT;
