import PersonAvatar from "@/components/common/PersonAvatar";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { Manager } from "@/features/employees/types/employee.types";
import { cn } from "@/lib/utils";
import { Check, ChevronsUpDown, UserX } from "lucide-react";
import { useState } from "react";

interface ManagerPickerProps {
  id: string;
  value: string;
  onChange: (managerId: string) => void;
  managers: Manager[];
  isLoading?: boolean;
  disabled?: boolean;
}

const roleLabel: Record<string, string> = { admin: "Admin", hr: "HR", manager: "Manager" };

/* Searchable list of people who can lead a department, with a "No manager" option. */
const ManagerPicker = ({ id, value, onChange, managers, isLoading, disabled }: ManagerPickerProps) => {
  const [open, setOpen] = useState(false);
  const selected = managers.find((manager) => manager.id === value);

  const choose = (managerId: string) => {
    onChange(managerId);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className="flex h-12 w-full items-center gap-3 rounded-lg border border-slate-200 bg-white px-3 text-left shadow-xs outline-none transition-[border-color,box-shadow] hover:border-slate-300 focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/10 disabled:cursor-not-allowed disabled:bg-slate-50"
        >
          {selected ? (
            <>
              <PersonAvatar firstName={selected.first_name} lastName={selected.last_name} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-foreground">
                  {selected.first_name} {selected.last_name}
                </span>
                <span className="block truncate text-xs text-slate-500">
                  {selected.job_title ?? roleLabel[selected.role] ?? "—"}
                </span>
              </span>
            </>
          ) : (
            <>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-dashed border-slate-300 text-slate-400">
                <UserX className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1 text-sm text-slate-500">
                {isLoading ? "Loading people…" : value ? "Unknown person" : "No manager"}
              </span>
            </>
          )}
          <ChevronsUpDown className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
        </button>
      </PopoverTrigger>

      <PopoverContent align="start" className="w-(--radix-popover-trigger-width) bg-white p-0">
        <Command>
          <CommandInput placeholder="Search by name or title…" />
          <CommandList className="max-h-64">
            <CommandEmpty>No one matches that search.</CommandEmpty>
            <CommandGroup>
              <CommandItem value="__none__ no manager" onSelect={() => choose("")}>
                <span className="flex h-7 w-7 items-center justify-center rounded-full border border-dashed border-slate-300 text-slate-400">
                  <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span className="flex-1 text-sm">No manager</span>
                <Check className={cn("h-4 w-4 text-primary", value ? "opacity-0" : "opacity-100")} />
              </CommandItem>
            </CommandGroup>
            <CommandSeparator />
            <CommandGroup heading="People who can lead">
              {managers.map((manager) => (
                <CommandItem
                  key={manager.id}
                  value={`${manager.first_name} ${manager.last_name} ${manager.job_title ?? ""} ${manager.id}`}
                  onSelect={() => choose(manager.id)}
                >
                  <PersonAvatar firstName={manager.first_name} lastName={manager.last_name} size="sm" className="h-7 w-7" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm">
                      {manager.first_name} {manager.last_name}
                    </span>
                    {manager.job_title && (
                      <span className="block truncate text-xs text-slate-500">{manager.job_title}</span>
                    )}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                    {roleLabel[manager.role] ?? manager.role}
                  </span>
                  <Check className={cn("h-4 w-4 text-primary", value === manager.id ? "opacity-100" : "opacity-0")} />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};

export default ManagerPicker;
