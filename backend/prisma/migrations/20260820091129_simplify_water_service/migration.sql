/*
  Warnings:

  - You are about to drop the `WaterService` table. If the table is not empty, all the data it contains will be lost.
  - Changed the type of `billType` on the `PaymentAllocation` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- CreateEnum
CREATE TYPE "PaymentAllocationSource" AS ENUM ('automatic', 'manual', 'override', 'credit');

-- AlterEnum
ALTER TYPE "PaymentAllocationBillType" ADD VALUE 'deposit';

-- DropForeignKey
ALTER TABLE "WaterService" DROP CONSTRAINT "WaterService_unitId_fkey";

-- AlterTable
ALTER TABLE "PaymentAllocation" ADD COLUMN     "allocationSource" "PaymentAllocationSource" NOT NULL DEFAULT 'manual',
DROP COLUMN "billType",
ADD COLUMN     "billType" "PaymentAllocationBillType" NOT NULL;

-- AlterTable
ALTER TABLE "Unit" ADD COLUMN     "waterServiceStatus" "WaterServiceState" NOT NULL DEFAULT 'active';

-- DropTable
DROP TABLE "WaterService";

-- DropEnum
DROP TYPE "WaterServiceStatus";

-- CreateIndex
CREATE INDEX "PaymentAllocation_billType_idx" ON "PaymentAllocation"("billType");
