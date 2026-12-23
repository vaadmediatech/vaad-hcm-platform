-- Payslips used to be saved without updating their status. Any payslip with a stored
-- PDF is ready.
UPDATE "Payslip" SET "status" = 'GENERATED' WHERE "storageKey" IS NOT NULL AND "status" = 'PENDING';
