import { useMemo, useRef, useState, type DragEvent, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2, FileUp, Search, UploadCloud, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import ButtonLoader from "@/components/common/ButtonLoader";
import PersonAvatar from "@/components/common/PersonAvatar";
import { getEmployees } from "@/features/employees/api/employees.api";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useAuthStore } from "@/store/auth.store";
import { cn } from "@/lib/utils";
import { useDocumentTypes } from "../hooks/useDocumentQueries";
import { errorMessage, useUploadDocument } from "../hooks/useDocumentMutations";
import type { DocumentType } from "../types/documents.types";
import { acceptFor, extensionList, extensionOf, formatSize, todayISO } from "../utils/documentFormat";
import { FileIcon } from "./shared/DocumentBadges";

interface Person {
  id: string;
  name: string;
  avatarUrl?: string | null;
  firstName?: string;
  lastName?: string;
}

interface UploadDocumentDialogProps {
  /** Upload for this person. Leave out: admin/HR choose someone; everyone else uploads their own. */
  employee?: Person;
  defaultTypeId?: string;
  /** Custom trigger; leave out with `open` to control it yourself. */
  trigger?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const requirementText = (type: DocumentType) =>
  [extensionList(type.allowedExtensions), `up to ${type.maxSizeMb} MB`, type.hasExpiry ? "needs an expiry date" : null]
    .filter(Boolean)
    .join(" · ");

/** Picks an employee (admin/HR uploading for someone else). */
const PersonPicker = ({ value, onChange }: { value: Person | null; onChange: (person: Person | null) => void }) => {
  const [search, setSearch] = useState("");
  const debounced = useDebouncedValue(search, 250);
  const { data, isFetching } = useQuery({
    queryKey: ["employees", "picker", debounced],
    queryFn: () => getEmployees({ search: debounced || undefined, limit: 6 }),
    enabled: !value,
  });

  if (value) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <PersonAvatar firstName={value.firstName} lastName={value.lastName} avatarUrl={value.avatarUrl} size="sm" />
          <span className="truncate text-sm font-medium text-slate-900">{value.name}</span>
        </div>
        <button type="button" onClick={() => onChange(null)} className="cursor-pointer text-xs font-medium text-[#1078A9] hover:underline">
          Change
        </button>
      </div>
    );
  }

  const people = data?.data ?? [];
  return (
    <div className="overflow-hidden rounded-lg border border-slate-200">
      <div className="relative border-b border-slate-100">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
        <input
          autoFocus
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by name or email"
          aria-label="Search employees"
          className="h-10 w-full bg-transparent pr-3 pl-9 text-sm outline-none placeholder:text-slate-400"
        />
      </div>
      <ul className="max-h-52 overflow-y-auto py-1">
        {people.map((person) => (
          <li key={person.id}>
            <button
              type="button"
              onClick={() =>
                onChange({
                  id: person.id,
                  name: `${person.first_name} ${person.last_name}`,
                  firstName: person.first_name,
                  lastName: person.last_name,
                  avatarUrl: person.avatar_url,
                })
              }
              className="flex w-full cursor-pointer items-center gap-2.5 px-3 py-2 text-left transition hover:bg-slate-50"
            >
              <PersonAvatar firstName={person.first_name} lastName={person.last_name} avatarUrl={person.avatar_url} size="sm" />
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-slate-900">
                  {person.first_name} {person.last_name}
                </span>
                <span className="block truncate text-xs text-slate-500">{person.job_title || person.email}</span>
              </span>
            </button>
          </li>
        ))}
        {!isFetching && people.length === 0 && <li className="px-3 py-4 text-center text-xs text-slate-500">No one found.</li>}
      </ul>
    </div>
  );
};

const UploadDocumentDialog = ({ employee, defaultTypeId = "", trigger, open: controlledOpen, onOpenChange }: UploadDocumentDialogProps) => {
  const user = useAuthStore((state) => state.user);
  const isStaff = user?.role === "admin" || user?.role === "hr";
  const choosesPerson = isStaff && !employee;

  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = (next: boolean) => {
    onOpenChange?.(next);
    if (controlledOpen === undefined) setInternalOpen(next);
  };

  const [person, setPerson] = useState<Person | null>(employee ?? null);
  const [typeId, setTypeId] = useState(defaultTypeId);
  const [file, setFile] = useState<File | null>(null);
  const [expiryDate, setExpiryDate] = useState("");
  const [notes, setNotes] = useState("");
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const { data: allTypes = [], isLoading: typesLoading } = useDocumentTypes();
  const types = useMemo(() => allTypes.filter((type) => type.isActive), [allTypes]);
  const type = types.find((t) => t.id === typeId);
  const upload = useUploadDocument();

  // Opening with a preselected type (e.g. from the checklist) starts from it.
  const [openedWith, setOpenedWith] = useState<string | null>(open ? defaultTypeId : null);
  const openKey = open ? defaultTypeId : null;
  if (openKey !== openedWith) {
    setOpenedWith(openKey);
    if (openKey !== null) setTypeId(openKey);
  }

  const reset = () => {
    setPerson(employee ?? null);
    setTypeId(defaultTypeId);
    setFile(null);
    setExpiryDate("");
    setNotes("");
  };

  const fileProblem = useMemo(() => {
    if (!file || !type) return null;
    if (!type.allowedExtensions.includes(extensionOf(file.name) as never)) {
      return `${type.name} must be ${extensionList(type.allowedExtensions)}.`;
    }
    if (file.size > type.maxSizeMb * 1024 * 1024) return `The file is larger than ${type.maxSizeMb} MB.`;
    return null;
  }, [file, type]);

  const expiryProblem = type?.hasExpiry && expiryDate && expiryDate < todayISO() ? "That date has already passed." : null;
  const canSubmit =
    !!type && !!file && !fileProblem && (!type.hasExpiry || (!!expiryDate && !expiryProblem)) && (!choosesPerson || !!person);

  const pickFile = (picked: File | undefined | null) => {
    if (picked) setFile(picked);
  };

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    pickFile(event.dataTransfer.files?.[0]);
  };

  const submit = async () => {
    if (!canSubmit || !type || !file) return;
    const forSomeoneElse = person && person.id !== user?.id;
    try {
      await upload.mutateAsync({
        employeeId: person?.id,
        documentTypeId: type.id,
        file,
        expiryDate: type.hasExpiry ? expiryDate : undefined,
        notes,
      });
      toast.success(
        isStaff && forSomeoneElse
          ? `${type.name} added to ${person!.name}'s documents`
          : `${type.name} uploaded. HR will review it.`
      );
      reset();
      setOpen(false);
    } catch (error) {
      toast.error(errorMessage(error, "The upload failed."));
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (upload.isPending) return;
        if (!next) reset();
        setOpen(next);
      }}
    >
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent size="md">
        <DialogHeader icon={<FileUp />}>
          <DialogTitle>Upload a document</DialogTitle>
          <DialogDescription>
            {employee
              ? `For ${employee.name}.`
              : choosesPerson
                ? "Documents you add for someone else are approved straight away."
                : "HR reviews it and you're notified of the decision."}
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-5">
          {choosesPerson && (
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-600">Employee</Label>
              <PersonPicker value={person} onChange={setPerson} />
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="doc-type" className="text-xs text-slate-600">
              Document type
            </Label>
            <select
              id="doc-type"
              value={typeId}
              onChange={(event) => setTypeId(event.target.value)}
              disabled={typesLoading}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus-visible:border-[#1078A9] focus-visible:ring-4 focus-visible:ring-[#1078A9]/10"
            >
              <option value="">{typesLoading ? "Loading…" : "Choose a document type"}</option>
              {types.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                  {t.isRequired ? " (required)" : ""}
                </option>
              ))}
            </select>
            {type && <p className="text-[11px] text-slate-500">{requirementText(type)}</p>}
            {!typesLoading && types.length === 0 && (
              <p className="text-xs text-slate-500">No document types are being collected yet.</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-slate-600">File</Label>
            {file ? (
              <div
                className={cn(
                  "flex items-center gap-3 rounded-lg border px-3 py-2.5",
                  fileProblem ? "border-rose-200 bg-rose-50/50" : "border-slate-200"
                )}
              >
                <FileIcon fileName={file.name} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900">{file.name}</p>
                  <p className="text-xs text-slate-500">{formatSize(file.size / (1024 * 1024))}</p>
                </div>
                {!fileProblem && type && <CheckCircle2 className="size-4 text-emerald-600" aria-label="File looks good" />}
                <button
                  type="button"
                  onClick={() => setFile(null)}
                  aria-label="Remove file"
                  className="cursor-pointer rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                >
                  <X className="size-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                className={cn(
                  "flex w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed px-4 py-7 text-center transition",
                  dragging ? "border-[#1078A9] bg-sky-50" : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                )}
              >
                <UploadCloud className="size-6 text-slate-400" />
                <span className="text-sm font-medium text-slate-700">
                  Drop the file here or <span className="text-[#1078A9]">browse</span>
                </span>
                <span className="text-[11px] text-slate-500">
                  {type ? requirementText(type) : "PDF, JPG or PNG work best"}
                </span>
              </button>
            )}
            <input
              ref={inputRef}
              type="file"
              className="hidden"
              accept={type ? acceptFor(type.allowedExtensions) : undefined}
              onChange={(event) => {
                pickFile(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
            {fileProblem && (
              <p className="flex items-center gap-1.5 text-xs text-rose-700">
                <AlertCircle className="size-3.5" />
                {fileProblem}
              </p>
            )}
          </div>

          {type?.hasExpiry && (
            <div className="space-y-1.5">
              <Label htmlFor="doc-expiry" className="text-xs text-slate-600">
                Expiry date
              </Label>
              <Input
                id="doc-expiry"
                type="date"
                min={todayISO()}
                value={expiryDate}
                onChange={(event) => setExpiryDate(event.target.value)}
                className="h-10"
              />
              <p className={cn("text-[11px]", expiryProblem ? "text-rose-700" : "text-slate-500")}>
                {expiryProblem ?? "As printed on the document. We'll send a reminder before it expires."}
              </p>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="doc-notes" className="text-xs text-slate-600">
              Note <span className="font-normal text-slate-400">(optional)</span>
            </Label>
            <Textarea
              id="doc-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              maxLength={500}
              rows={2}
              placeholder="Anything HR should know"
              className="text-sm"
            />
          </div>
        </DialogBody>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={upload.isPending}>
            Cancel
          </Button>
          <Button type="button" onClick={submit} disabled={!canSubmit || upload.isPending}>
            {upload.isPending ? <ButtonLoader text="Uploading…" /> : "Upload"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default UploadDocumentDialog;
