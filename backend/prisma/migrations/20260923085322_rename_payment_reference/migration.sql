/*
  Warnings:

  - You are about to drop the column `PaymentReference` on the `Tenant` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[paymentReference]` on the table `Tenant` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `paymentReference` to the `Tenant` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "Tenant_PaymentReference_key";

-- AlterTable
ALTER TABLE "Tenant" DROP COLUMN "PaymentReference",
ADD COLUMN     "paymentReference" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Tenant_paymentReference_key" ON "Tenant"("paymentReference");
