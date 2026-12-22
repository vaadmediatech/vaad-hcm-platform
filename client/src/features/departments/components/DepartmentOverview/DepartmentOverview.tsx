import PersonAvatar from "@/components/common/PersonAvatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Pencil,
  Quote,
  ShieldCheck,
  Target,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useTeamStatusBreakdown } from "../../hooks/useTeamStatusBreakdown";
import type { Department } from "../../types/departments.types";
import { departmentProfile } from "../../utils/departmentDisplay";
import DepartmentStatusBar from "../DepartmentStatusBar";

interface DepartmentOverviewProps {
  department: Department;
  onEditProfile: () => void;
  onEditDetails: () => void;
  onOpenPeople: () => void;
}

interface CardProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  onEdit?: () => void;
  className?: string;
  children: React.ReactNode;
}

const Card = ({ icon: Icon, title, description, onEdit, className, children }: CardProps) => (
  <section className={cn("rounded-2xl border border-slate-200 bg-white", className)}>
    <header className="flex items-center gap-3 border-b border-slate-100 px-5 py-3.5">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="text-sm font-semibold text-foreground">{title}</h2>
        {description && <p className="text-xs text-slate-500">{description}</p>}
      </div>
      {onEdit && (
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Edit ${title.toLowerCase()}`}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-foreground"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
      )}
    </header>
    <div className="p-5">{children}</div>
  </section>
);

const Empty = ({ text, action, onAction }: { text: string; action: string; onAction: () => void }) => (
  <div className="flex flex-col items-start gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-4">
    <p className="text-sm text-slate-500">{text}</p>
    <button type="button" onClick={onAction} className="text-sm font-medium text-primary hover:underline">
      {action}
    </button>
  </div>
);

const ItemList = ({ items, onAdd, emptyText }: { items: string[]; onAdd: () => void; emptyText: string }) => {
  const valid = items.filter((item) => item.trim());
  if (!valid.length) return <Empty text={emptyText} action="Add items" onAction={onAdd} />;

  return (
    <ol className="space-y-2.5">
      {valid.map((item, index) => (
        <li key={`${index}-${item}`} className="flex items-start gap-3 text-sm leading-6 text-slate-700">
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-slate-100 text-[11px] font-semibold tabular-nums text-slate-500">
            {index + 1}
          </span>
          {item}
        </li>
      ))}
    </ol>
  );
};

/* What the department is for, how it is measured, and a side summary of the team. */
const DepartmentOverview = ({ department, onEditProfile, onEditDetails, onOpenPeople }: DepartmentOverviewProps) => {
  const profile = departmentProfile(department);
  const { data: stats, isLoading: statsLoading } = useTeamStatusBreakdown(department.id);
  const manager = department.manager;

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0 space-y-6">
        {/* Purpose */}
        <section className="relative overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-primary/[0.06] via-white to-white p-6">
          <Quote className="absolute right-5 top-5 h-10 w-10 text-primary/10" aria-hidden="true" />
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-primary">
            <Target className="h-3.5 w-3.5" aria-hidden="true" /> Purpose
          </p>
          {department.role_purpose?.trim() ? (
            <p className="mt-3 max-w-3xl text-base leading-7 text-foreground">{department.role_purpose}</p>
          ) : (
            <div className="mt-3">
              <p className="text-sm text-slate-500">Why does this department exist? Add a short purpose statement.</p>
              <Button variant="outline" size="sm" className="mt-3" onClick={onEditProfile}>
                <Pencil aria-hidden="true" /> Write purpose
              </Button>
            </div>
          )}
        </section>

        <Card icon={ClipboardList} title="Core responsibilities" description="The duties this department owns" onEdit={onEditProfile}>
          <ItemList items={department.core_responsibilities ?? []} onAdd={onEditProfile} emptyText="No responsibilities listed yet." />
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card icon={CheckCircle2} title="Key outputs" description="What it delivers" onEdit={onEditProfile}>
            <ItemList items={department.key_outputs ?? []} onAdd={onEditProfile} emptyText="No outputs listed yet." />
          </Card>
          <Card icon={BarChart3} title="KPIs" description="How performance is measured" onEdit={onEditProfile}>
            <ItemList items={department.kpis ?? []} onAdd={onEditProfile} emptyText="No KPIs set yet." />
          </Card>
        </div>

        <Card icon={ShieldCheck} title="Authority & continuity" onEdit={onEditProfile}>
          <div className="grid gap-5 md:grid-cols-2 md:divide-x md:divide-slate-100">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">Decision authority</h3>
              <p className={cn("mt-2 text-sm leading-6", department.decision_authority ? "text-slate-700" : "text-slate-400")}>
                {department.decision_authority?.trim() || "Not specified"}
              </p>
            </div>
            <div className="md:pl-5">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">Backup & continuity</h3>
              <p className={cn("mt-2 text-sm leading-6", department.backup_continuity ? "text-slate-700" : "text-slate-400")}>
                {department.backup_continuity?.trim() || "Not specified"}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Side summary */}
      <aside className="space-y-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm font-semibold text-foreground">Profile completeness</h2>
            <span className="text-sm font-semibold tabular-nums text-foreground">{profile.percent}%</span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
            <div
              className={cn("h-full rounded-full", profile.percent === 100 ? "bg-emerald-500" : "bg-primary")}
              style={{ width: `${profile.percent}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-slate-500">
            {profile.done} of {profile.total} sections filled in
          </p>
          {profile.missing.length > 0 && (
            <>
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {profile.missing.map((item) => (
                  <li key={item} className="rounded-full border border-slate-200 px-2 py-0.5 text-[11px] text-slate-600">
                    {item}
                  </li>
                ))}
              </ul>
              <Button
                variant="outline"
                size="sm"
                className="mt-4 w-full"
                onClick={profile.missing.length === 1 && profile.missing[0] === "Manager" ? onEditDetails : onEditProfile}
              >
                Complete profile
              </Button>
            </>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-foreground">Manager</h2>
          {manager ? (
            <Link to={`/employees/${manager.id}`} className="mt-3 flex items-center gap-3 rounded-xl p-2 -m-2 hover:bg-slate-50">
              <PersonAvatar firstName={manager.first_name} lastName={manager.last_name} avatarUrl={manager.avatar_url} size="md" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-foreground">
                  {manager.first_name} {manager.last_name}
                </span>
                <span className="block text-xs text-slate-500">View profile</span>
              </span>
              <ArrowRight className="h-4 w-4 text-slate-300" aria-hidden="true" />
            </Link>
          ) : (
            <div className="mt-3">
              <Empty text="Leave and reports have no one to go to." action="Assign a manager" onAction={onEditDetails} />
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <UsersRound className="h-4 w-4 text-slate-400" aria-hidden="true" /> Team today
            </h2>
            <button type="button" onClick={onOpenPeople} className="text-xs font-medium text-primary hover:underline">
              See people
            </button>
          </div>
          <div className="mt-4">
            {statsLoading ? (
              <Skeleton className="h-20" />
            ) : stats && stats.total > 0 ? (
              <DepartmentStatusBar stats={stats} />
            ) : (
              <p className="text-sm text-slate-500">No one is assigned yet.</p>
            )}
          </div>
        </section>
      </aside>
    </div>
  );
};

export default DepartmentOverview;
