import PersonAvatar from "@/components/common/PersonAvatar";
import StatusBadge from "@/components/common/StatusBadge";
import EmploymentTypeBadge from "./EmploymentTypeBadge";
import { cn } from "@/lib/utils";
import { Mail, Phone } from "lucide-react";
import type { EmployeeListItem } from "../types/employee.types";

interface EmployeeCardGridProps {
  employees: EmployeeListItem[];
  isLoading?: boolean;
  skeletonCount?: number;
  onSelect: (employee: EmployeeListItem) => void;
  selectedId?: string;
}

const contactButton =
  "flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted transition-colors hover:border-primary/40 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/* People cards for browsing the directory; fills the width, never scrolls sideways. */
const EmployeeCardGrid = ({
  employees,
  isLoading,
  skeletonCount = 8,
  onSelect,
  selectedId,
}: EmployeeCardGridProps) => {
  return (
    <ul
      aria-busy={isLoading || undefined}
      className="grid grid-cols-[repeat(auto-fill,minmax(14.5rem,1fr))] gap-4 p-4"
    >
      {isLoading
        ? Array.from({ length: skeletonCount }).map((_, index) => (
            <li
              key={index}
              aria-hidden="true"
              className="flex animate-pulse flex-col items-center rounded-xl border border-border p-5"
            >
              <div className="h-16 w-16 rounded-full bg-slate-100" />
              <div className="mt-4 h-3.5 w-28 rounded bg-slate-100" />
              <div className="mt-2 h-3 w-20 rounded bg-slate-100" />
              <div className="mt-4 h-5 w-24 rounded bg-slate-100" />
            </li>
          ))
        : employees.map((employee) => {
            const fullName = `${employee.first_name} ${employee.last_name}`;
            const departments = employee.departments?.map((d) => d.name).join(", ");
            const selected = employee.id === selectedId;

            return (
              <li key={employee.id}>
                <article
                  className={cn(
                    "group relative flex h-full flex-col rounded-xl border bg-surface transition-[border-color,box-shadow]",
                    selected
                      ? "border-primary ring-3 ring-primary/15"
                      : "border-border hover:border-slate-300 hover:shadow-sm"
                  )}
                >
                  <div className="absolute right-3 top-3">
                    <StatusBadge status={employee.status} />
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelect(employee)}
                    className="flex flex-1 flex-col items-center rounded-t-xl px-5 pb-4 pt-7 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  >
                    <PersonAvatar
                      firstName={employee.first_name}
                      lastName={employee.last_name}
                      avatarUrl={employee.avatar_url}
                      size="xl"
                    />
                    <h3 className="mt-3 max-w-full truncate text-sm font-semibold text-foreground group-hover:text-primary">
                      {fullName}
                    </h3>
                    <p className="max-w-full truncate text-xs text-muted">
                      {employee.job_title || "No job title"}
                    </p>
                    <EmploymentTypeBadge type={employee.employment_type} className="mt-1.5" />
                    <p
                      title={departments}
                      className="mt-3 max-w-full truncate rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
                    >
                      {departments || "No department"}
                    </p>
                  </button>

                  <div className="flex items-center justify-between gap-2 border-t border-border-light px-4 py-2.5">
                    <p className="min-w-0 truncate text-xs text-muted">
                      {employee.manager?.name ? (
                        <>
                          Reports to <span className="text-foreground">{employee.manager.name}</span>
                        </>
                      ) : (
                        "No manager"
                      )}
                    </p>
                    <div className="flex shrink-0 gap-1.5">
                      <a
                        href={`mailto:${employee.email}`}
                        aria-label={`Email ${fullName}`}
                        title={employee.email}
                        className={contactButton}
                      >
                        <Mail aria-hidden="true" className="h-3.5 w-3.5" />
                      </a>
                      {employee.phone && (
                        <a
                          href={`tel:${employee.phone}`}
                          aria-label={`Call ${fullName}`}
                          title={employee.phone}
                          className={contactButton}
                        >
                          <Phone aria-hidden="true" className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              </li>
            );
          })}
    </ul>
  );
};

export default EmployeeCardGrid;
