import CopyButton from "@/components/common/CopyButton";
import { cn } from "@/lib/utils";
import { Pencil, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface ProfileSectionProps {
  title: string;
  description?: string;
  icon: LucideIcon;
  /** Shows an "Edit" button in the header. */
  onEdit?: () => void;
  className?: string;
  children: ReactNode;
}

/* A titled card on the profile page. */
const ProfileSection = ({
  title,
  description,
  icon: Icon,
  onEdit,
  className,
  children,
}: ProfileSectionProps) => {
  const headingId = `profile-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

  return (
    <section
      aria-labelledby={headingId}
      className={cn("rounded-xl border border-border bg-surface shadow-xs", className)}
    >
      <header className="flex items-center justify-between gap-3 border-b border-border-light px-5 py-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-light text-primary"
          >
            <Icon className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h2 id={headingId} className="text-sm font-semibold text-foreground">
              {title}
            </h2>
            {description && <p className="truncate text-xs text-muted">{description}</p>}
          </div>
        </div>

        {onEdit && (
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-muted transition-colors hover:bg-slate-100 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
            Edit
          </button>
        )}
      </header>

      <div className="px-5 py-4">{children}</div>
    </section>
  );
};

export default ProfileSection;

/* ---------- Label / value list ---------- */

export const DetailList = ({
  children,
  columns = 2,
}: {
  children: ReactNode;
  columns?: 1 | 2 | 3;
}) => (
  <dl
    className={cn(
      "grid grid-cols-1 gap-x-8 gap-y-4",
      columns === 2 && "sm:grid-cols-2",
      columns === 3 && "sm:grid-cols-2 lg:grid-cols-3"
    )}
  >
    {children}
  </dl>
);

interface DetailItemProps {
  label: string;
  value?: ReactNode;
  /** Plain-text value to copy; shows a copy button when the value is present. */
  copyValue?: string | null;
  /** Spans the full row (long text such as an address). */
  wide?: boolean;
  /** Tabular figures for codes and numbers. */
  mono?: boolean;
}

export const DetailItem = ({ label, value, copyValue, wide, mono }: DetailItemProps) => {
  const empty = value === null || value === undefined || value === "";

  return (
    <div className={cn("group/item min-w-0", wide && "sm:col-span-full")}>
      <dt className="text-xs font-medium text-muted">{label}</dt>
      <dd className="mt-1 flex min-h-7 items-center gap-1 text-sm text-foreground">
        {empty ? (
          <span className="text-muted-light">Not provided</span>
        ) : (
          <span className={cn("min-w-0 wrap-break-word", mono && "tabular-nums tracking-wide")}>
            {value}
          </span>
        )}
        {!empty && copyValue && (
          <CopyButton
            value={copyValue}
            label={label.toLowerCase()}
            className="opacity-100 md:opacity-0 md:group-hover/item:opacity-100 md:focus-visible:opacity-100"
          />
        )}
      </dd>
    </div>
  );
};
