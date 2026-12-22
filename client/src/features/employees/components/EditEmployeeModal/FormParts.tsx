import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface FieldProps {
  /** Key used to look up the error and the "edited" mark. */
  name: string;
  /** DOM id of the control, when it differs from `name`. */
  id?: string;
  label: string;
  errors: Partial<Record<string, string>>;
  changed?: ReadonlySet<string>;
  required?: boolean;
  hint?: ReactNode;
  /** For controls that are not labelable by id (button groups): renders a plain heading. */
  asGroup?: boolean;
  className?: string;
  children: ReactNode;
}

/* Label, control, then the error or the hint. Marks fields edited in this session. */
export const Field = ({
  name,
  id,
  label,
  errors,
  changed,
  required,
  hint,
  asGroup,
  className,
  children,
}: FieldProps) => {
  const controlId = id ?? name;
  const error = errors[name];
  const edited = changed?.has(name);
  const LabelTag = asGroup ? "span" : "label";

  return (
    <div className={cn("min-w-0 space-y-1.5", className)} role={asGroup ? "group" : undefined} aria-labelledby={asGroup ? `${controlId}-label` : undefined}>
      <div className="flex items-center justify-between gap-2">
        <LabelTag
          id={`${controlId}-label`}
          {...(!asGroup && { htmlFor: controlId })}
          className="text-[13px] font-medium text-slate-700"
        >
          {label}
          {required && (
            <span className="ml-0.5 text-red-600" aria-hidden="true">
              *
            </span>
          )}
        </LabelTag>
        {edited && (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-primary">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
            Edited
          </span>
        )}
      </div>

      {children}

      {error ? (
        <p id={`${controlId}-error`} className="text-xs font-medium text-red-700">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
};

interface FieldGroupProps {
  title: string;
  description?: string;
  className?: string;
  children: ReactNode;
}

/* A titled card holding a grid of related fields. */
export const FieldGroup = ({ title, description, className, children }: FieldGroupProps) => (
  <div className={cn("rounded-xl border border-slate-200 bg-white", className)}>
    <div className="border-b border-slate-100 px-5 py-3">
      <h4 className="text-[13px] font-semibold text-foreground">{title}</h4>
      {description && <p className="mt-0.5 text-xs text-slate-500">{description}</p>}
    </div>
    <div className="grid grid-cols-1 gap-x-5 gap-y-4 p-5 sm:grid-cols-2">{children}</div>
  </div>
);

interface SectionHeaderProps {
  icon: LucideIcon;
  title: string;
  titleId?: string;
  description: string;
  aside?: ReactNode;
}

/* Heading at the top of each section of the form. */
export const SectionHeader = ({ icon: Icon, title, titleId, description, aside }: SectionHeaderProps) => (
  <div className="mb-4 flex items-start gap-3">
    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
      <Icon className="h-4 w-4" aria-hidden="true" />
    </span>
    <div className="min-w-0 flex-1">
      <h3 id={titleId} className="text-sm font-semibold text-foreground">{title}</h3>
      <p className="mt-0.5 text-xs text-slate-500">{description}</p>
    </div>
    {aside}
  </div>
);
