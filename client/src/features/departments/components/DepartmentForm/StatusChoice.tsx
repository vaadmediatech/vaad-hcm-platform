import { cn } from "@/lib/utils";
import { CircleCheck, CirclePause } from "lucide-react";

interface StatusChoiceProps {
  labelledBy: string;
  value: "active" | "inactive";
  onChange: (value: "active" | "inactive") => void;
  disabled?: boolean;
}

const options = [
  {
    value: "active" as const,
    label: "Active",
    description: "In use. People can be assigned to it.",
    icon: CircleCheck,
    tone: "text-emerald-600",
  },
  {
    value: "inactive" as const,
    label: "Inactive",
    description: "Kept for records. Hidden from new assignments.",
    icon: CirclePause,
    tone: "text-slate-500",
  },
];

/* Two radio cards for the department's status. */
const StatusChoice = ({ labelledBy, value, onChange, disabled }: StatusChoiceProps) => (
  <div role="radiogroup" aria-labelledby={labelledBy} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
    {options.map((option) => {
      const checked = value === option.value;
      const Icon = option.icon;
      return (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={checked}
          disabled={disabled}
          onClick={() => onChange(option.value)}
          className={cn(
            "flex items-start gap-3 rounded-lg border p-3 text-left outline-none transition focus-visible:ring-4 focus-visible:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-60",
            checked ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-slate-200 bg-white hover:border-slate-300"
          )}
        >
          <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", option.tone)} aria-hidden="true" />
          <span className="min-w-0">
            <span className="block text-sm font-medium text-foreground">{option.label}</span>
            <span className="mt-0.5 block text-xs leading-snug text-slate-500">{option.description}</span>
          </span>
        </button>
      );
    })}
  </div>
);

export default StatusChoice;
