import ConfirmDialog from "@/components/common/ConfirmDialog";
import PersonAvatar from "@/components/common/PersonAvatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { EMPLOYEE_STATUS_META } from "@/features/employees/constants/employeeProfile";
import type { EmployeeStatus } from "@/features/employees/types/employee.types";
import { cn } from "@/lib/utils";
import axios from "axios";
import { AlertCircle, Crown, MoreHorizontal, Search, UserMinus, UserPlus, UserRound, Users } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useDepartmentMembership } from "../hooks/useDepartmentMembership";
import { useTeamMembers } from "../hooks/useTeamMembers";
import AddDepartmentMembersDialog from "./AddDepartmentMembersDialog";

interface DepartmentPeopleProps {
  departmentId: string;
  departmentName: string;
  onChangeManager: () => void;
}

interface Person {
  id: string;
  first_name: string;
  last_name: string;
  job_title: string | null;
  avatar_url: string | null;
  status: string | null;
}

const StatusPill = ({ status }: { status: string | null }) => {
  const meta = status ? EMPLOYEE_STATUS_META[status as EmployeeStatus] : undefined;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium",
        meta?.pill ?? "border-slate-200 bg-slate-50 text-slate-600"
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", meta?.dot ?? "bg-slate-400")} aria-hidden="true" />
      {meta?.label ?? status ?? "Unknown"}
    </span>
  );
};

/* The department's manager, then its members: searchable, with add and remove. */
const DepartmentPeople = ({ departmentId, departmentName, onChangeManager }: DepartmentPeopleProps) => {
  const navigate = useNavigate();
  const { data, isLoading, error, refetch } = useTeamMembers(departmentId);
  const { mutateAsync, isPending } = useDepartmentMembership(departmentId);
  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [removing, setRemoving] = useState<Person | null>(null);

  if (isLoading) {
    return (
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="flex items-center gap-3">
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-24" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error || !data) {
    return (
      <div role="alert" className="flex items-center justify-between rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-800">
        <span className="flex items-center gap-2">
          <AlertCircle className="h-4 w-4" aria-hidden="true" /> We couldn't load the people in this department.
        </span>
        <button type="button" onClick={() => void refetch()} className="font-medium hover:underline">
          Try again
        </button>
      </div>
    );
  }

  const term = search.trim().toLowerCase();
  const matches = (person: Person) =>
    !term || `${person.first_name} ${person.last_name} ${person.job_title ?? ""}`.toLowerCase().includes(term);
  const members = data.members.filter(matches);
  const manager = data.manager;

  const remove = async () => {
    if (!removing) return false;
    const name = `${removing.first_name} ${removing.last_name}`;
    try {
      await mutateAsync({ employeeId: removing.id, action: "remove" });
      toast.success(`${name} removed from ${departmentName}`);
    } catch (err) {
      const message = axios.isAxiosError(err) ? err.response?.data?.message : undefined;
      toast.error(message || `Couldn't remove ${name}.`);
      return false;
    }
  };

  const row = (person: Person, isManager = false) => {
    const name = `${person.first_name} ${person.last_name}`;
    return (
      <li key={person.id} className="group flex items-center gap-3 px-5 py-3 transition-colors hover:bg-slate-50/80">
        <PersonAvatar firstName={person.first_name} lastName={person.last_name} avatarUrl={person.avatar_url} size="md" />
        <div className="min-w-0 flex-1">
          <Link to={`/employees/${person.id}`} className="flex items-center gap-2 text-sm font-medium text-foreground hover:text-primary">
            <span className="truncate">{name}</span>
            {isManager && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800">
                <Crown className="h-3 w-3" aria-hidden="true" /> Manager
              </span>
            )}
          </Link>
          <p className="truncate text-xs text-slate-500">{person.job_title || "No job title"}</p>
        </div>
        <StatusPill status={person.status} />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`Actions for ${name}`}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuItem onSelect={() => navigate(`/employees/${person.id}`)}>
              <UserRound /> View profile
            </DropdownMenuItem>
            {isManager ? (
              <DropdownMenuItem onSelect={onChangeManager}>
                <Crown /> Change manager
              </DropdownMenuItem>
            ) : (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onSelect={() => setRemoving(person)}>
                  <UserMinus /> Remove from department
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </li>
    );
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <header className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-5 py-4">
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold text-foreground">People</h2>
          <p className="text-xs text-slate-500">
            {manager ? "1 manager · " : ""}
            {data.members.length} {data.members.length === 1 ? "member" : "members"}
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Filter people"
            aria-label="Filter people"
            className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none placeholder:text-slate-400 focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/10"
          />
        </div>
        <Button onClick={() => setAddOpen(true)}>
          <UserPlus aria-hidden="true" /> Add people
        </Button>
      </header>

      {manager && matches(manager) && (
        <div className="border-b border-slate-100 bg-amber-50/30">
          <p className="px-5 pt-3 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Leads the department</p>
          <ul>{row(manager, true)}</ul>
        </div>
      )}

      {!manager && (
        <div className="flex items-center justify-between gap-3 border-b border-amber-100 bg-amber-50/60 px-5 py-3 text-sm text-amber-900">
          <span className="flex items-center gap-2">
            <Crown className="h-4 w-4" aria-hidden="true" /> No one leads this department yet.
          </span>
          <button type="button" onClick={onChangeManager} className="font-medium hover:underline">
            Assign manager
          </button>
        </div>
      )}

      {members.length > 0 ? (
        <ul className="divide-y divide-slate-100">{members.map((person) => row(person))}</ul>
      ) : (
        <div className="flex flex-col items-center px-6 py-12 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <Users className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-3 text-sm font-semibold text-foreground">{term ? "No one matches" : "No members yet"}</p>
          <p className="mt-1 text-sm text-slate-500">
            {term ? "Try a different name or job title." : "Add people so they show up in this department's reports."}
          </p>
          {!term && (
            <Button variant="outline" className="mt-4" onClick={() => setAddOpen(true)}>
              <UserPlus aria-hidden="true" /> Add people
            </Button>
          )}
        </div>
      )}

      {addOpen && (
        <AddDepartmentMembersDialog
          departmentId={departmentId}
          departmentName={departmentName}
          open={addOpen}
          onOpenChange={setAddOpen}
        />
      )}

      <ConfirmDialog
        open={!!removing}
        onOpenChange={(value) => !value && setRemoving(null)}
        tone="danger"
        icon={<UserMinus />}
        title={removing ? `Remove ${removing.first_name} ${removing.last_name}?` : "Remove member?"}
        description={`They will no longer be part of ${departmentName}. Their other departments and records are not changed.`}
        confirmLabel="Remove"
        pendingLabel="Removing…"
        isPending={isPending}
        onConfirm={remove}
      />
    </section>
  );
};

export default DepartmentPeople;
