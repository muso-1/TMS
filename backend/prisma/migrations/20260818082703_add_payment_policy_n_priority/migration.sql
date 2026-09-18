-- CreateEnum
CREATE TYPE "PaymentAllocationMode" AS ENUM ('automatic', 'manual');

-- CreateEnum
CREATE TYPE "PaymentAllocationBillType" AS ENUM ('rent', 'water');

-- CreateEnum
CREATE TYPE "WaterServiceState" AS ENUM ('active', 'disconnected');

-- CreateTable
CREATE TABLE "PaymentPolicy" (
    "id" SERIAL NOT NULL,
    "key" TEXT NOT NULL DEFAULT 'default',
    "allocationMode" "PaymentAllocationMode" NOT NULL DEFAULT 'automatic',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PaymentPolicy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaymentPolicyPriority" (
    "id" SERIAL NOT NULL,
    "paymentPolicyId" INTEGER NOT NULL,
    "billType" "PaymentAllocationBillType" NOT NULL,
    "waterState" "WaterServiceState",
    "priority" INTEGER NOT NULL,

    CONSTRAINT "PaymentPolicyPriority_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PaymentPolicy_key_key" ON "PaymentPolicy"("key");

-- CreateIndex
CREATE INDEX "PaymentPolicyPriority_paymentPolicyId_priority_idx" ON "PaymentPolicyPriority"("paymentPolicyId", "priority");

-- AddForeignKey
ALTER TABLE "PaymentPolicyPriority" ADD CONSTRAINT "PaymentPolicyPriority_paymentPolicyId_fkey" FOREIGN KEY ("paymentPolicyId") REFERENCES "PaymentPolicy"("id") ON DELETE CASCADE ON UPDATE CASCADE;
