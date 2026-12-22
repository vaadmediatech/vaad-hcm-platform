-- AlterTable
ALTER TABLE "employees" ADD COLUMN     "contract_end_date" DATE;

-- CreateIndex
CREATE INDEX "employees_contract_end_date_idx" ON "employees"("contract_end_date");

-- CreateIndex
CREATE INDEX "employees_employment_type_idx" ON "employees"("employment_type");

-- Normalise employment types written before the list was fixed (e.g. "Full Time", "fulltime").
UPDATE "employees" SET "employment_type" = 'full-time'
WHERE lower(replace(replace("employment_type", ' ', '-'), '_', '-')) IN ('full-time', 'fulltime');
UPDATE "employees" SET "employment_type" = 'part-time'
WHERE lower(replace(replace("employment_type", ' ', '-'), '_', '-')) IN ('part-time', 'parttime');
UPDATE "employees" SET "employment_type" = lower("employment_type")
WHERE lower("employment_type") IN ('contract', 'intern');
UPDATE "employees" SET "employment_type" = 'full-time'
WHERE "employment_type" NOT IN ('full-time', 'part-time', 'contract', 'intern');

-- Only these four types are valid from now on.
ALTER TABLE "employees" ADD CONSTRAINT "employees_employment_type_check"
CHECK ("employment_type" IN ('full-time', 'part-time', 'contract', 'intern'));
