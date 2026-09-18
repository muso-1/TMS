-- CreateEnum
CREATE TYPE "WaterServiceStatus" AS ENUM ('active', 'disconnected');

-- CreateTable
CREATE TABLE "WaterService" (
    "id" SERIAL NOT NULL,
    "unitId" INTEGER NOT NULL,
    "status" "WaterServiceStatus" NOT NULL DEFAULT 'active',
    "disconnectedAt" TIMESTAMP(3),
    "reconnectedAt" TIMESTAMP(3),
    "disconnectReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WaterService_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "WaterService_unitId_key" ON "WaterService"("unitId");

-- CreateIndex
CREATE INDEX "WaterService_status_idx" ON "WaterService"("status");

-- AddForeignKey
ALTER TABLE "WaterService" ADD CONSTRAINT "WaterService_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "Unit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
