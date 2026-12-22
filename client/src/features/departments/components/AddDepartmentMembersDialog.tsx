import PersonAvatar from "@/components/common/PersonAvatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useEmployee } from "@/features/employees/hooks/useEmployee";
import axios from "axios";
import { Check, Loader2, Plus, Search, UserPlus } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { toast } from "sonner";
import { useDepartmentMembership } from "../hooks/useDepartmentMembership";

interface AddDepartmentMembersDialogProps {
  departmentId: string;
  departmentName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/* Search the directory and add people to this department, one click each. */
const AddDepartmentMembersDialog = ({ departmentId, departmentName, open, onOpenChange }: AddDepartmentMembersDialogProps) => {
  const [search, setSearch] = useState("");
  const query = useDeferredValue(search.trim());
  const [added, setAdded] = useState<string[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  const { data, isLoading, isFetching } = useEmployee({ search: query || undefined, limit: 12, page: 1 }, { enabled: open });
  const { mutateAsync } = useDepartmentMembership(departmentId);
  const people = data?.data ?? [];

  const add = async (employeeId: string, name: string) => {
    setBusyId(employeeId);
    try {
      await mutateAsync({ employeeId, action: "add" });
      setAdded((prev) => [...prev, employeeId]);
      toast.success(`${name} added to ${departmentName}`);
    } catch (error) {
      const message = axios.isAxiosError(error) ? error.response?.data?.message : undefined;
      toast.error(message || `Couldn't add ${name}. Please try again.`);
    } finally {
      setBusyId(null);
    }
  };

  const close = (value: boolean) => {
    if (busyId) return;
    if (!value) {
      setSearch("");
      setAdded([]);
    }
    onOpenChange(value);
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent size="md" className="max-w-lg">
        <DialogHeader icon={<UserPlus />}>
          <DialogTitle>Add people to {departmentName}</DialogTitle>
          <DialogDescription>They keep any other departments they already belong to.</DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              autoFocus
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name, email or employee code"
              aria-label="Search employees"
              className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-9 text-sm outline-none placeholder:text-slate-400 focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/10"
            />
            {isFetching && (
              <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-slate-400" aria-hidden="true" />
            )}
          </div>

          <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200" aria-busy={isLoading}>
            {isLoading ? (
              Array.from({ length: 4 }, (_, i) => (
                <li key={i} className="flex items-center gap-3 px-3 py-2.5">
                  <Skeleton className="h-8 w-8 rounded-full" />
                  <Skeleton className="h-4 flex-1" />
                </li>
              ))
            ) : people.length === 0 ? (
              <li className="px-4 py-8 text-center text-sm text-slate-500">No one matches “{query}”.</li>
            ) : (
              people.map((person) => {
                const name = `${person.first_name} ${person.last_name}`;
                const member = added.includes(person.id) || person.departments?.some((d) => d.id === departmentId);
                return (
                  <li key={person.id} className="flex items-center gap-3 px-3 py-2.5">
                    <PersonAvatar firstName={person.first_name} lastName={person.last_name} avatarUrl={person.avatar_url} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">{name}</p>
                      <p className="truncate text-xs text-slate-500">
                        {person.job_title || "No job title"}
                        {person.departments?.length ? ` · ${person.departments.map((d) => d.name).join(", ")}` : ""}
                      </p>
                    </div>
                    {member ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" /> Member
                      </span>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busyId !== null}
                        onClick={() => void add(person.id, name)}
                        aria-label={`Add ${name}`}
                      >
                        {busyId === person.id ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Plus aria-hidden="true" />}
                        Add
                      </Button>
                    )}
                  </li>
                );
              })
            )}
          </ul>
          {!query && people.length > 0 && (
            <p className="text-xs text-slate-500">Showing the first {people.length}. Search to find anyone else.</p>
          )}
        </DialogBody>

        <DialogFooter>
          <Button type="button" onClick={() => close(false)} disabled={busyId !== null}>
            {added.length ? `Done · ${added.length} added` : "Done"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default AddDepartmentMembersDialog;
