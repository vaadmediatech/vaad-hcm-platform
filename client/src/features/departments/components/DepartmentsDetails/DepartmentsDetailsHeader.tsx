import PersonAvatar from "@/components/common/PersonAvatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { CalendarClock, ChevronDown, GitBranch, Link2, MoreHorizontal, Pencil, UserCog, Users } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useUpdateDepartment } from "../../hooks/useUpdateDepartment";
import type { Department } from "../../types/departments.types";
import { plural } from "../../utils/departmentDisplay";
import DepartmentMonogram from "../DepartmentMonogram";

interface DepartmentsDetailsHeaderProps {
  department: Department;
  onEdit: () => void;
}

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

const Fact = ({ icon: Icon, label, children }: { icon: typeof Users; label: string; children: React.ReactNode }) => (
  <div className="min-w-0 px-5 py-4 first:pl-0 sm:first:pl-5">
    <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-slate-400">
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {label}
    </p>
    <div className="mt-1.5 min-w-0 text-sm font-medium text-foreground">{children}</div>
  </div>
);

/* Identity, status control, actions and key facts for one department. */
const DepartmentsDetailsHeader = ({ department, onEdit }: DepartmentsDetailsHeaderProps) => {
  const navigate = useNavigate();
  const { mutateAsync: updateDepartment, isPending } = useUpdateDepartment();
  // Shows the chosen status straight away; cleared once the saved record catches up or the save fails.
  const [pendingStatus, setPendingStatus] = useState<Department["status"] | null>(null);
  const status = pendingStatus ?? department.status;
  if (pendingStatus && pendingStatus === department.status) setPendingStatus(null);

  const handleStatusChange = async (value: string) => {
    const next = value as Department["status"];
    if (next === status) return;
    setPendingStatus(next);
    try {
      await updateDepartment({ departmentId: department.id, payload: { status: next } });
      toast.success(`${department.name} is now ${next}`);
    } catch {
      setPendingStatus(null);
      toast.error(`Couldn't update ${department.name}. Please try again.`);
    }
  };

  const copyLink = () => {
    void navigator.clipboard?.writeText(window.location.href.split("?")[0]).then(() => toast.success("Link copied"));
  };

  const manager = department.manager;
  const isActive = status === "active";

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-start sm:p-6">
        <DepartmentMonogram id={department.id} name={department.name} size="xl" />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-2xl font-semibold tracking-tight text-foreground">{department.name}</h1>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  disabled={isPending}
                  aria-label={`Status: ${isActive ? "Active" : "Inactive"}. Change status`}
                  className={cn(
                    "inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isActive
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      : "border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200"
                  )}
                >
                  <span className={cn("h-1.5 w-1.5 rounded-full", isActive ? "bg-emerald-500" : "bg-slate-400")} aria-hidden="true" />
                  {isActive ? "Active" : "Inactive"}
                  <ChevronDown className="h-3 w-3" aria-hidden="true" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-56">
                <DropdownMenuLabel>Department status</DropdownMenuLabel>
                <DropdownMenuRadioGroup value={status} onValueChange={(value) => void handleStatusChange(value)}>
                  <DropdownMenuRadioItem value="active">
                    <span className="flex flex-col">
                      <span>Active</span>
                      <span className="text-xs text-slate-500">Can be chosen for assignments</span>
                    </span>
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="inactive">
                    <span className="flex flex-col">
                      <span>Inactive</span>
                      <span className="text-xs text-slate-500">Kept for records only</span>
                    </span>
                  </DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <p className={cn("mt-1.5 max-w-3xl text-sm leading-6", department.description ? "text-slate-600" : "italic text-slate-400")}>
            {department.description?.trim() || "No description yet. Add one so people know what this team does."}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button variant="outline" onClick={onEdit}>
            <Pencil aria-hidden="true" /> Edit
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" aria-label="More actions">
                <MoreHorizontal aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem onSelect={() => navigate(`/employees?department=${department.id}`)}>
                <Users /> View people in directory
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={onEdit}>
                <UserCog /> Change manager
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={copyLink}>
                <Link2 /> Copy link
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Key facts */}
      <div className="grid grid-cols-1 divide-y divide-slate-100 border-t border-slate-100 bg-slate-50/50 px-5 sm:grid-cols-2 sm:divide-y-0 sm:px-1 lg:grid-cols-4 lg:divide-x">
        <Fact icon={UserCog} label="Manager">
          {manager ? (
            <Link to={`/employees/${manager.id}`} className="flex items-center gap-2 hover:text-primary">
              <PersonAvatar firstName={manager.first_name} lastName={manager.last_name} avatarUrl={manager.avatar_url} size="sm" />
              <span className="truncate">
                {manager.first_name} {manager.last_name}
              </span>
            </Link>
          ) : (
            <button type="button" onClick={onEdit} className="text-amber-700 hover:underline">
              Not assigned · Assign
            </button>
          )}
        </Fact>
        <Fact icon={GitBranch} label="Reports to">
          <span className={cn("truncate", !department.reports_to && "text-slate-400")}>
            {department.reports_to || "Not set"}
          </span>
        </Fact>
        <Fact icon={Users} label="Headcount">
          {plural(department.employee_count ?? 0, "person", "people")}
        </Fact>
        <Fact icon={CalendarClock} label="Last updated">
          <span title={`Created ${formatDate(department.created_at)}`}>{formatDate(department.updated_at)}</span>
        </Fact>
      </div>
    </section>
  );
};

export default DepartmentsDetailsHeader;
