import { passwordRules } from "@/features/auth/validations/password.schema";
import { cn } from "@/lib/utils";
import { Check, Circle } from "lucide-react";

/* Live checklist of the password rules under a new-password field. */
const PasswordChecklist = ({ value, id, className }: { value: string; id?: string; className?: string }) => (
  <ul id={id} className={cn("grid gap-1.5 text-xs sm:grid-cols-3", className)} aria-label="Password requirements">
    {passwordRules.map((rule) => {
      const met = rule.test(value);
      return (
        <li
          key={rule.id}
          className={cn("flex items-center gap-1.5 transition-colors", met ? "text-emerald-700" : "text-muted-foreground")}
        >
          {met ? (
            <Check aria-hidden="true" className="h-3.5 w-3.5" />
          ) : (
            <Circle aria-hidden="true" className="h-3 w-3" />
          )}
          <span>
            {rule.label}
            <span className="sr-only">{met ? " (done)" : " (not yet)"}</span>
          </span>
        </li>
      );
    })}
  </ul>
);

export default PasswordChecklist;
