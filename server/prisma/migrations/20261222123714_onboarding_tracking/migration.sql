-- CreateEnum
CREATE TYPE "OnboardingSection" AS ENUM ('COMPANY', 'POLICIES', 'ROLE_TRAINING', 'OTHER');

-- CreateEnum
CREATE TYPE "OnboardingStatus" AS ENUM ('IN_PROGRESS', 'COMPLETED');

-- AlterEnum
ALTER TYPE "NotificationType" ADD VALUE 'ONBOARDING';

-- AlterTable
ALTER TABLE "OnboardingMaterial" ADD COLUMN     "body" TEXT,
ADD COLUMN     "estimatedMinutes" INTEGER,
ADD COLUMN     "isRequired" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "requiresAcknowledgement" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "section" "OnboardingSection" NOT NULL DEFAULT 'COMPANY',
ADD COLUMN     "url" VARCHAR(2000),
ALTER COLUMN "documentKey" DROP NOT NULL;

-- CreateTable
CREATE TABLE "OnboardingAssignment" (
    "id" TEXT NOT NULL,
    "employeeId" UUID NOT NULL,
    "startDate" DATE NOT NULL,
    "dueDate" DATE NOT NULL,
    "status" "OnboardingStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "completedAt" TIMESTAMP(3),
    "assignedById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OnboardingAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OnboardingProgress" (
    "id" TEXT NOT NULL,
    "assignmentId" TEXT NOT NULL,
    "materialId" TEXT NOT NULL,
    "openedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "acknowledgedAt" TIMESTAMP(3),
    "acknowledgedName" VARCHAR(255),
    "acknowledgedIp" VARCHAR(64),

    CONSTRAINT "OnboardingProgress_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "OnboardingAssignment_employeeId_key" ON "OnboardingAssignment"("employeeId");

-- CreateIndex
CREATE INDEX "OnboardingAssignment_status_dueDate_idx" ON "OnboardingAssignment"("status", "dueDate");

-- CreateIndex
CREATE INDEX "OnboardingProgress_materialId_idx" ON "OnboardingProgress"("materialId");

-- CreateIndex
CREATE UNIQUE INDEX "OnboardingProgress_assignmentId_materialId_key" ON "OnboardingProgress"("assignmentId", "materialId");

-- CreateIndex
CREATE INDEX "OnboardingMaterial_isActive_section_sortOrder_idx" ON "OnboardingMaterial"("isActive", "section", "sortOrder");

-- AddForeignKey
ALTER TABLE "OnboardingAssignment" ADD CONSTRAINT "OnboardingAssignment_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OnboardingProgress" ADD CONSTRAINT "OnboardingProgress_assignmentId_fkey" FOREIGN KEY ("assignmentId") REFERENCES "OnboardingAssignment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OnboardingProgress" ADD CONSTRAINT "OnboardingProgress_materialId_fkey" FOREIGN KEY ("materialId") REFERENCES "OnboardingMaterial"("id") ON DELETE CASCADE ON UPDATE CASCADE;
