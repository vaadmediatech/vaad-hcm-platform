import type { EligibleGender, EmploymentTypeValue, LeaveEligibility } from "../types/leave.types";

export const GENDER_OPTIONS: { value: EligibleGender; label: string; plural: string }[] = [
  { value: "female", label: "Female", plural: "Women" },
  { value: "male", label: "Male", plural: "Men" },
];

export const EMPLOYMENT_TYPE_OPTIONS: { value: EmploymentTypeValue; label: string }[] = [
  { value: "full-time", label: "Full-time" },
  { value: "part-time", label: "Part-time" },
  { value: "contract", label: "Contract" },
  { value: "intern", label: "Intern" },
];

export const EMPTY_ELIGIBILITY: LeaveEligibility = {
  eligible_genders: [],
  eligible_employment_types: [],
  min_service_months: 0,
};

export const eligibilityFrom = (type?: Partial<LeaveEligibility> | null): LeaveEligibility => ({
  eligible_genders: type?.eligible_genders ?? [],
  eligible_employment_types: type?.eligible_employment_types ?? [],
  min_service_months: type?.min_service_months ?? 0,
});

export const hasEligibilityRules = (rules: LeaveEligibility) =>
  rules.eligible_genders.length > 0 || rules.eligible_employment_types.length > 0 || rules.min_service_months > 0;

const months = (n: number) => (n === 12 ? "1 year" : n % 12 === 0 ? `${n / 12} years` : `${n} ${n === 1 ? "month" : "months"}`);

/** Plain-language lines describing who gets the leave, e.g. ["Women only", "Full-time, Part-time staff"]. */
export const describeEligibility = (rules: LeaveEligibility): string[] => {
  const lines: string[] = [];
  if (rules.eligible_genders.length) {
    lines.push(
      `${rules.eligible_genders.map((g) => GENDER_OPTIONS.find((o) => o.value === g)?.plural ?? g).join(" and ")} only`
    );
  }
  if (rules.eligible_employment_types.length) {
    lines.push(
      `${rules.eligible_employment_types.map((t) => EMPLOYMENT_TYPE_OPTIONS.find((o) => o.value === t)?.label ?? t).join(", ")} staff`
    );
  }
  if (rules.min_service_months > 0) lines.push(`After ${months(rules.min_service_months)} of service`);
  return lines;
};
