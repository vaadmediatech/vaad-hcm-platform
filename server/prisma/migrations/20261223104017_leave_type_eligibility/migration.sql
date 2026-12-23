-- AlterTable
ALTER TABLE "leave_types" ADD COLUMN     "eligible_employment_types" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "eligible_genders" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "min_service_months" INTEGER NOT NULL DEFAULT 0;

-- Gender becomes a fixed list (female, male, prefer_not_to_say). Map the obvious
-- free-text values; anything else is cleared so HR can choose it again.
UPDATE "employees"
SET "gender" = CASE
    WHEN lower(trim("gender")) IN ('female', 'f', 'woman') THEN 'female'
    WHEN lower(trim("gender")) IN ('male', 'm', 'man') THEN 'male'
    WHEN lower(trim("gender")) IN ('prefer_not_to_say', 'prefer not to say', 'other') THEN 'prefer_not_to_say'
    ELSE NULL
END
WHERE "gender" IS NOT NULL;
