import { Check, Users } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { LeaveEligibility } from "@/features/leaves/types/leave.types";
import { EMPLOYMENT_TYPE_OPTIONS, GENDER_OPTIONS, describeEligibility } from "@/features/leaves/utils/leaveEligibility";

interface Props {
  value: LeaveEligibility;
  onChange: (next: LeaveEligibility) => void;
  disabled?: boolean;
}

const Chip = ({
  active,
  onClick,
  disabled,
  children,
}: {
  active: boolean;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) => (
  <button
    type="button"
    aria-pressed={active}
    disabled={disabled}
    onClick={onClick}
    className={cn(
      "inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border px-2.5 text-xs font-medium transition",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1078A9]/30 disabled:cursor-not-allowed disabled:opacity-50",
      active
        ? "border-[#1078A9] bg-[#1078A9]/10 text-[#0d668f]"
        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
    )}
  >
    {active && <Check className="size-3" />}
    {children}
  </button>
);

const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);

/** "Who gets this leave": gender, employment type and minimum service. Empty = everyone. */
const LeaveEligibilityFields = ({ value, onChange, disabled }: Props) => {
  const summary = describeEligibility(value);
  const allTypes = value.eligible_employment_types.length === 0;
  const anyGender = value.eligible_genders.length === 0;

  return (
    <section className="space-y-2.5">
      <div>
        <h3 className="text-xs font-semibold text-slate-800">Who gets this leave</h3>
        <p className="text-[11px] text-slate-400">
          Only people who match every rule get a balance and can request it.
        </p>
      </div>

      <div className="space-y-3 rounded-lg border border-slate-200 p-3">
        <div className="space-y-1.5">
          <p className="text-[11px] font-medium text-slate-600">Gender</p>
          <div className="flex flex-wrap gap-1.5">
            <Chip
              active={anyGender}
              disabled={disabled}
              onClick={() => onChange({ ...value, eligible_genders: [] })}
            >
              Everyone
            </Chip>
            {GENDER_OPTIONS.map((option) => (
              <Chip
                key={option.value}
                active={value.eligible_genders.includes(option.value)}
                disabled={disabled}
                onClick={() => {
                  const next = toggle(value.eligible_genders, option.value);
                  // Both genders ticked means everyone.
                  onChange({ ...value, eligible_genders: next.length === GENDER_OPTIONS.length ? [] : next });
                }}
              >
                {option.label} only
              </Chip>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <p className="text-[11px] font-medium text-slate-600">Employment type</p>
          <div className="flex flex-wrap gap-1.5">
            <Chip
              active={allTypes}
              disabled={disabled}
              onClick={() => onChange({ ...value, eligible_employment_types: [] })}
            >
              All types
            </Chip>
            {EMPLOYMENT_TYPE_OPTIONS.map((option) => (
              <Chip
                key={option.value}
                active={value.eligible_employment_types.includes(option.value)}
                disabled={disabled}
                onClick={() => {
                  const next = toggle(value.eligible_employment_types, option.value);
                  onChange({
                    ...value,
                    eligible_employment_types: next.length === EMPLOYMENT_TYPE_OPTIONS.length ? [] : next,
                  });
                }}
              >
                {option.label}
              </Chip>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div>
            <label htmlFor="min-service" className="text-[11px] font-medium text-slate-600">
              Minimum service
            </label>
            <p className="text-[11px] text-slate-400">Months since their hire date. 0 = from day one.</p>
          </div>
          <div className="flex items-center gap-1.5">
            <Input
              id="min-service"
              type="number"
              min={0}
              max={120}
              disabled={disabled}
              value={value.min_service_months === 0 ? "" : String(value.min_service_months)}
              placeholder="0"
              onChange={(event) => {
                const n = Math.min(120, Math.max(0, Math.floor(Number(event.target.value) || 0)));
                onChange({ ...value, min_service_months: n });
              }}
              className="h-8 w-16 rounded-md border-slate-200 text-xs shadow-none"
            />
            <span className="text-xs text-slate-500">months</span>
          </div>
        </div>

        <p className="flex items-center gap-1.5 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
          <Users className="size-3.5 text-slate-400" />
          {summary.length ? summary.join(" · ") : "Everyone gets this leave."}
        </p>
      </div>
    </section>
  );
};

export default LeaveEligibilityFields;
