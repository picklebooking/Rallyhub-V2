-- CreateEnum
CREATE TYPE "PaymentMode" AS ENUM ('MANUAL_QR', 'PAYMONGO');

-- AlterTable
ALTER TABLE "Venue" ADD COLUMN     "paymentMode" "PaymentMode" NOT NULL DEFAULT 'MANUAL_QR';
