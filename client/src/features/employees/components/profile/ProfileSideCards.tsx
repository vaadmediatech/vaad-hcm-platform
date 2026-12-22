import CopyButton from "@/components/common/CopyButton";
import PersonAvatar from "@/components/common/PersonAvatar";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth.store";
import { ChevronRight, Eye, EyeOff, HeartPulse, Landmark, Phone, Users } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import type { Employee } from "../../types/employee.types";
import { getProfileCompleteness } from "../../utils/profileCompleteness";

const cardClass = "rounded-xl border border-border bg-surface p-5 shadow-xs";

const CardTitle = ({ icon: Icon, children }: { icon: typeof Users; children: string }) => (
  <h2 className="flex items-center gap-2 text-xs font-semibold tracking-wide text-muted uppercase">
    <Icon aria-hidden="true" className="h-3.5 w-3.5" />
    {children}
  </h2>
);

/* ---------- Profile completeness ---------- */

export const ProfileCompletenessCard = ({
  employee,
  onEdit,
}: {
  employee: Employee;
  onEdit?: () => void;
}) => {
  const { percent, missing } = getProfileCompleteness(employee);
  const complete = missing.length === 0;

  return (
    <section aria-label="Profile completeness" className={cardClass}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-semibold text-foreground">Profile completeness</h2>
        <span className="text-sm font-semibold text-foreground tabular-nums">{percent}%</span>
      </div>

      <div
        role="meter"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Profile completeness"
        className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100"
      >
        <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${percent}%` }} />
      </div>

      {complete ? (
        <p className="mt-3 text-xs text-muted">Every key detail is on file.</p>
      ) : (
        <>
          <p className="mt-3 text-xs text-muted">
            Missing {missing.length} {missing.length === 1 ? "detail" : "details"}:
          </p>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {missing.slice(0, 5).map((label) => (
              <li
                key={label}
                className="rounded-md border border-border bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-muted"
              >
                {label}
              </li>
            ))}
            {missing.length > 5 && (
              <li className="px-1 py-0.5 text-[11px] text-muted-light">+{missing.length - 5} more</li>
            )}
          </ul>
          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              className="mt-3 rounded text-xs font-medium text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Complete profile
            </button>
          )}
        </>
      )}
    </section>
  );
};

/* ---------- Reports to ---------- */

export const ReportsToCard = ({ employee }: { employee: Employee }) => {
  const role = useAuthStore((state) => state.user?.role);
  const manager = employee.employment.manager;
  const canOpen = role === "admin" || role === "hr";
  const [firstName, ...rest] = manager?.name.split(" ") ?? [];

  const body = manager ? (
    <>
      <PersonAvatar firstName={firstName} lastName={rest.at(-1)} size="md" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-foreground">{manager.name}</span>
        <span className="block text-xs text-muted">Line manager</span>
      </span>
      {canOpen && (
        <ChevronRight aria-hidden="true" className="h-4 w-4 text-muted-light transition-colors group-hover:text-primary" />
      )}
    </>
  ) : null;

  return (
    <section aria-label="Reports to" className={cardClass}>
      <CardTitle icon={Users}>Reports to</CardTitle>
      {!manager ? (
        <p className="mt-3 text-sm text-muted-light">No line manager assigned</p>
      ) : canOpen ? (
        <Link
          to={`/employees/${manager.id}`}
          className="group -mx-2 mt-2 flex items-center gap-3 rounded-lg p-2 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {body}
        </Link>
      ) : (
        <div className="mt-3 flex items-center gap-3">{body}</div>
      )}
    </section>
  );
};

/* ---------- Emergency contact ---------- */

export const EmergencyContactCard = ({ employee }: { employee: Employee }) => {
  const contact = employee.emergency_contact;

  return (
    <section aria-label="Emergency contact" className={cardClass}>
      <CardTitle icon={HeartPulse}>Emergency contact</CardTitle>
      {contact.name ? (
        <div className="mt-3">
          <p className="text-sm font-medium text-foreground">{contact.name}</p>
          {contact.relationship && (
            <p className="text-xs text-muted capitalize">{contact.relationship}</p>
          )}
          {contact.phone && (
            <div className="mt-2 flex items-center gap-1">
              <a
                href={`tel:${contact.phone}`}
                className="inline-flex items-center gap-1.5 rounded text-sm text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Phone aria-hidden="true" className="h-3.5 w-3.5" />
                {contact.phone}
              </a>
              <CopyButton value={contact.phone} label="emergency phone number" />
            </div>
          )}
        </div>
      ) : (
        <p className="mt-3 text-sm text-muted-light">Not provided</p>
      )}
    </section>
  );
};

/* ---------- Bank & payroll (account number masked until revealed) ---------- */

export const BankDetailsCard = ({ employee }: { employee: Employee }) => {
  const [revealed, setRevealed] = useState(false);
  const { bank_name, account_name, account_number, paye_id } = employee.payroll;

  const masked = account_number
    ? `•••• ${account_number.slice(-4)}`
    : null;

  const rows: Array<{ label: string; value: string | null; extra?: React.ReactNode; mono?: boolean }> = [
    { label: "Bank", value: bank_name },
    { label: "Account name", value: account_name },
    {
      label: "Account number",
      value: revealed ? account_number : masked,
      mono: true,
      extra: account_number ? (
        <span className="flex items-center">
          <button
            type="button"
            onClick={() => setRevealed((value) => !value)}
            aria-label={revealed ? "Hide account number" : "Show account number"}
            title={revealed ? "Hide" : "Show"}
            className="flex h-7 w-7 items-center justify-center rounded-md text-muted-light transition-colors hover:bg-slate-100 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {revealed ? <EyeOff aria-hidden="true" className="h-3.5 w-3.5" /> : <Eye aria-hidden="true" className="h-3.5 w-3.5" />}
          </button>
          {revealed && <CopyButton value={account_number} label="account number" />}
        </span>
      ) : null,
    },
    { label: "PAYE ID", value: paye_id, mono: true },
  ];

  return (
    <section aria-label="Bank and payroll" className={cardClass}>
      <CardTitle icon={Landmark}>Bank &amp; payroll</CardTitle>
      <dl className="mt-3 divide-y divide-border-light">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
            <dt className="text-xs text-muted">{row.label}</dt>
            <dd className="flex min-w-0 items-center gap-0.5 text-right text-sm">
              <span
                className={cn(
                  "truncate",
                  row.value ? "text-foreground" : "text-muted-light",
                  row.mono && "tabular-nums tracking-wide"
                )}
              >
                {row.value ?? "Not provided"}
              </span>
              {row.extra}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
};
