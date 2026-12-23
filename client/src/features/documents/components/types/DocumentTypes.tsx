import { useState } from "react";
import { CalendarClock, FileStack, FolderPlus, Info, Pencil, Plus, ShieldCheck, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { cn } from "@/lib/utils";
import { useDocumentStats, useDocumentTypes } from "../../hooks/useDocumentQueries";
import { useDeleteDocumentType, useSetDocumentTypeActive } from "../../hooks/useDocumentMutations";
import type { DocumentType } from "../../types/documents.types";
import { CATEGORY_LABEL, extensionList } from "../../utils/documentFormat";
import { PanelEmpty } from "../shared/DocPanel";
import DocumentTypeDialog from "./DocumentTypeDialog";

type Filter = "all" | "required" | "optional" | "off";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "required", label: "Required" },
  { id: "optional", label: "Optional" },
  { id: "off", label: "Turned off" },
];

const matches = (type: DocumentType, filter: Filter) =>
  filter === "all" ||
  (filter === "required" && type.isActive && type.isRequired) ||
  (filter === "optional" && type.isActive && !type.isRequired) ||
  (filter === "off" && !type.isActive);

const TypeCard = ({ type, coverage }: { type: DocumentType; coverage?: { complete: number; total: number } }) => {
  const setActive = useSetDocumentTypeActive();
  const remove = useDeleteDocumentType();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const inUse = (type.documentCount ?? 0) > 0;

  return (
    <article
      className={cn(
        "group flex flex-col rounded-2xl border bg-white p-5 shadow-xs transition hover:shadow-md",
        type.isActive ? "border-slate-200" : "border-dashed border-slate-300 bg-slate-50/60"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className={cn("truncate text-base font-semibold", type.isActive ? "text-slate-900" : "text-slate-500")}>{type.name}</h3>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
              {CATEGORY_LABEL[type.category]}
            </span>
            {type.isRequired && (
              <span className="rounded-md bg-sky-50 px-1.5 py-0.5 text-[11px] font-medium text-sky-700">Required</span>
            )}
            {!type.isActive && (
              <span className="rounded-md bg-slate-200 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">Turned off</span>
            )}
          </div>
        </div>
        <Switch
          checked={type.isActive}
          disabled={setActive.isPending}
          onCheckedChange={(isActive) => setActive.mutate({ id: type.id, isActive })}
          aria-label={type.isActive ? `Turn off ${type.name}` : `Turn on ${type.name}`}
        />
      </div>

      {type.description && <p className="mt-3 line-clamp-2 text-xs text-slate-500">{type.description}</p>}

      <ul className="mt-4 space-y-1.5 text-xs text-slate-600">
        <li className="flex items-center gap-2">
          <Upload className="size-3.5 text-slate-400" />
          {extensionList(type.allowedExtensions)} · up to {type.maxSizeMb} MB
        </li>
        <li className="flex items-center gap-2">
          <CalendarClock className="size-3.5 text-slate-400" />
          {type.hasExpiry ? "Expires: reminders sent before expiry" : "Doesn't expire"}
        </li>
        <li className="flex items-center gap-2">
          <FileStack className="size-3.5 text-slate-400" />
          {type.documentCount ?? 0} {type.documentCount === 1 ? "document" : "documents"} uploaded
        </li>
      </ul>

      {coverage && (
        <div className="mt-4">
          <div className="flex justify-between text-[11px] text-slate-500">
            <span>Approved for</span>
            <span className="tabular-nums">
              {coverage.complete}/{coverage.total} people
            </span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
            <span
              className="block h-full rounded-full bg-emerald-500"
              style={{ width: `${coverage.total ? (coverage.complete / coverage.total) * 100 : 0}%` }}
            />
          </div>
        </div>
      )}

      <div className="mt-auto flex items-center justify-end gap-1 pt-4">
        <DocumentTypeDialog
          documentType={type}
          trigger={
            <Button variant="ghost" size="sm">
              <Pencil className="size-3.5" /> Edit
            </Button>
          }
        />
        <Button
          variant="ghost"
          size="sm"
          disabled={inUse}
          title={inUse ? "Documents exist for this type. Turn it off instead." : undefined}
          onClick={() => setConfirmDelete(true)}
          className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
        >
          <Trash2 className="size-3.5" /> Delete
        </Button>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`Delete ${type.name}?`}
        description="Nobody has uploaded this document yet, so nothing else is affected."
        confirmLabel="Delete"
        pendingLabel="Deleting…"
        isPending={remove.isPending}
        onConfirm={async () => {
          try {
            await remove.mutateAsync(type.id);
            return true;
          } catch {
            return false;
          }
        }}
      />
    </article>
  );
};

const DocumentTypes = () => {
  const [filter, setFilter] = useState<Filter>("all");
  const { data: types = [], isLoading, isError, refetch } = useDocumentTypes();
  const { data: stats } = useDocumentStats();
  const visible = types.filter((type) => matches(type, filter));

  const coverageFor = (type: DocumentType) => {
    const row = stats?.compliance.byType.find((t) => t.id === type.id);
    return row ? { complete: row.complete, total: row.complete + row.pending + row.missing } : undefined;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1 rounded-xl bg-slate-100 p-1" role="tablist" aria-label="Filter document types">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={filter === item.id}
              onClick={() => setFilter(item.id)}
              className={cn(
                "cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition",
                filter === item.id ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        <DocumentTypeDialog
          trigger={
            <Button>
              <Plus className="size-4" /> Add document type
            </Button>
          }
        />
      </div>

      <p className="flex items-start gap-2 rounded-xl border border-sky-100 bg-sky-50/70 px-4 py-3 text-xs leading-5 text-sky-900">
        <Info className="mt-0.5 size-4 shrink-0" />
        Required types appear on everyone's checklist. Turning a type off stops new uploads but keeps the documents already
        provided. A type can only be deleted while nothing has been uploaded for it.
      </p>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-64 rounded-2xl" />
          ))}
        </div>
      ) : isError ? (
        <div className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
          Couldn't load document types.
          <button type="button" onClick={() => void refetch()} className="font-medium underline">
            Try again
          </button>
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white">
          <PanelEmpty
            icon={types.length === 0 ? <FolderPlus /> : <ShieldCheck />}
            title={types.length === 0 ? "No document types yet" : "Nothing here"}
            description={
              types.length === 0
                ? "Add the documents you collect, such as ID, certificates or contracts."
                : "No document types match this filter."
            }
          />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((type) => (
            <TypeCard key={type.id} type={type} coverage={type.isRequired && type.isActive ? coverageFor(type) : undefined} />
          ))}
        </div>
      )}
    </div>
  );
};

export default DocumentTypes;
