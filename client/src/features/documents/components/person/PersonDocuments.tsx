import { useState } from "react";
import { AlertTriangle, CheckCircle2, ChevronRight, FileStack, ListChecks, RefreshCw, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthStore } from "@/store/auth.store";
import { cn } from "@/lib/utils";
import { usePersonChecklist, usePersonDocuments } from "../../hooks/useDocumentQueries";
import type { ChecklistItem, EmployeeDocument } from "../../types/documents.types";
import { CHECKLIST_META, expiryText, timeAgo } from "../../utils/documentFormat";
import DocumentDetailsSheet from "../DocumentDetailsSheet";
import UploadDocumentDialog from "../UploadDocumentDialog";
import DocPanel, { PanelEmpty } from "../shared/DocPanel";
import { DocumentStatusBadge, ExpiryBadge, FileIcon } from "../shared/DocumentBadges";

export interface DocumentOwner {
  id: string;
  firstName: string;
  lastName: string;
  avatarUrl?: string | null;
}

interface PersonDocumentsProps {
  /** Whose documents. Leave out for your own. */
  employee?: DocumentOwner;
  /** Control the open document (e.g. from the URL). Leave out to keep it local. */
  openDocumentId?: string | null;
  onOpenDocumentChange?: (id: string | null) => void;
}

const ACTION_LABEL: Partial<Record<ChecklistItem["state"], string>> = {
  missing: "Upload",
  rejected: "Upload again",
  expired: "Upload new",
  expiring: "Replace",
};

const ChecklistRow = ({
  item,
  canUpload,
  onUpload,
  onOpen,
}: {
  item: ChecklistItem;
  canUpload: boolean;
  onUpload: (typeId: string) => void;
  onOpen: (id: string) => void;
}) => {
  const meta = CHECKLIST_META[item.state];
  const action = ACTION_LABEL[item.state];
  const done = item.state === "approved";

  return (
    <li className="flex items-center gap-3 px-5 py-3.5">
      <span
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-full",
          done ? "bg-emerald-50 text-emerald-600" : meta.needsAction ? "bg-rose-50 text-rose-600" : "bg-amber-50 text-amber-600"
        )}
      >
        {done ? <CheckCircle2 className="size-4" /> : meta.needsAction ? <AlertTriangle className="size-4" /> : <RefreshCw className="size-4" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-slate-900">{item.documentType.name}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
          <span className={cn("rounded-md px-1.5 py-0.5 text-[11px] font-medium ring-1 ring-inset", meta.className)}>{meta.label}</span>
          {item.document?.expiryDate && item.state !== "missing" && item.state !== "rejected" && (
            <span>{expiryText(item.document.expiryDate, item.state === "expired" ? "expired" : item.state === "expiring" ? "expiring" : "valid")}</span>
          )}
          {item.state === "rejected" && item.document?.notes && <span className="truncate text-rose-700">“{item.document.notes}”</span>}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {item.document && (
          <Button variant="ghost" size="sm" onClick={() => onOpen(item.document!.id)}>
            View
          </Button>
        )}
        {canUpload && action && (
          <Button variant={meta.needsAction ? "default" : "outline"} size="sm" onClick={() => onUpload(item.documentType.id)}>
            <Upload className="size-3.5" /> {action}
          </Button>
        )}
      </div>
    </li>
  );
};

const DocumentRow = ({ doc, onOpen }: { doc: EmployeeDocument; onOpen: (id: string) => void }) => (
  <li>
    <button
      type="button"
      onClick={() => onOpen(doc.id)}
      className="flex w-full cursor-pointer items-center gap-3 px-5 py-3.5 text-left transition hover:bg-slate-50"
    >
      <FileIcon fileName={doc.fileName} />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 truncate text-sm font-medium text-slate-900">
          {doc.documentType.name}
          {!doc.is_current && doc.status === "approved" && (
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">Replaced</span>
          )}
        </p>
        <p className="mt-0.5 truncate text-xs text-slate-500">
          {doc.fileName} · {timeAgo(doc.uploadedAt)}
          {!doc.uploaded_by_self && doc.uploaded_by_name && ` · added by ${doc.uploaded_by_name}`}
        </p>
      </div>
      <div className="hidden shrink-0 items-center gap-2 sm:flex">
        {doc.is_current && <ExpiryBadge date={doc.expiryDate} status={doc.expiry_status} />}
        <DocumentStatusBadge status={doc.status} />
      </div>
      <ChevronRight className="size-4 shrink-0 text-slate-300" />
    </button>
  </li>
);

const PersonDocuments = ({ employee, openDocumentId, onOpenDocumentChange }: PersonDocumentsProps) => {
  const user = useAuthStore((state) => state.user);
  const isStaff = user?.role === "admin" || user?.role === "hr";
  const isSelf = !employee || employee.id === user?.id;
  // Admin/HR may add documents for anyone; everyone else only for themselves.
  const canUpload = isSelf || isStaff;

  const owner: DocumentOwner | null = employee ?? (user ? { id: user.id, firstName: user.first_name, lastName: user.last_name, avatarUrl: user.avatar_url } : null);
  const employeeId = employee && !isSelf ? employee.id : undefined;

  const checklist = usePersonChecklist(employeeId);
  const documents = usePersonDocuments(employeeId);

  const [localOpenId, setLocalOpenId] = useState<string | null>(null);
  const openId = onOpenDocumentChange ? (openDocumentId ?? null) : localOpenId;
  const setOpenId = onOpenDocumentChange ?? setLocalOpenId;

  const [upload, setUpload] = useState<{ open: boolean; typeId: string }>({ open: false, typeId: "" });
  const startUpload = (typeId = "") => setUpload({ open: true, typeId });

  const list = checklist.data;
  const docs = documents.data ?? [];
  const percent = list && list.required > 0 ? Math.round((list.complete / list.required) * 100) : 100;

  return (
    <div className="space-y-5">
      {/* Summary */}
      <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center">
        {checklist.isLoading ? (
          <Skeleton className="h-12 flex-1" />
        ) : (
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-sm font-semibold text-slate-900">
                {list && list.required > 0
                  ? `${list.complete} of ${list.required} required documents done`
                  : "No required documents"}
              </p>
              {list && list.needsAction > 0 && (
                <span className="text-xs font-medium text-rose-700">{list.needsAction} need action</span>
              )}
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
              <span
                className={cn("block h-full rounded-full transition-all", percent === 100 ? "bg-emerald-500" : "bg-[#1078A9]")}
                style={{ width: `${percent}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-slate-500">
              {docs.length} {docs.length === 1 ? "document" : "documents"} on file
              {docs.some((d) => d.status === "pending") && ` · ${docs.filter((d) => d.status === "pending").length} awaiting review`}
            </p>
          </div>
        )}
        {canUpload && owner && (
          <Button onClick={() => startUpload()} className="shrink-0">
            <Upload className="size-4" /> Upload document
          </Button>
        )}
      </section>

      <div className="grid gap-5 xl:grid-cols-5">
        {/* Checklist */}
        <DocPanel
          className="xl:col-span-2"
          icon={<ListChecks />}
          title="Required documents"
          description={isSelf ? "What HR needs from you." : "What HR needs from this person."}
        >
          {checklist.isLoading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-10" />
              ))}
            </div>
          ) : checklist.isError ? (
            <PanelEmpty title="Couldn't load the checklist" description="Refresh the page to try again." />
          ) : !list || list.items.length === 0 ? (
            <PanelEmpty icon={<CheckCircle2 />} title="Nothing required" description="No document types are marked as required yet." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {list.items.map((item) => (
                <ChecklistRow key={item.documentType.id} item={item} canUpload={canUpload} onUpload={startUpload} onOpen={setOpenId} />
              ))}
            </ul>
          )}
        </DocPanel>

        {/* All documents */}
        <DocPanel
          className="xl:col-span-3"
          icon={<FileStack />}
          title="All documents"
          description="Every upload, newest first."
        >
          {documents.isLoading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-12" />
              ))}
            </div>
          ) : documents.isError ? (
            <PanelEmpty title="Couldn't load documents" description="Refresh the page to try again." />
          ) : docs.length === 0 ? (
            <PanelEmpty
              icon={<FileStack />}
              title="No documents yet"
              description={canUpload ? "Uploaded documents will show here." : "Nothing has been uploaded yet."}
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {docs.map((doc) => (
                <DocumentRow key={doc.id} doc={doc} onOpen={setOpenId} />
              ))}
            </ul>
          )}
        </DocPanel>
      </div>

      {owner && canUpload && (
        <UploadDocumentDialog
          employee={{
            id: owner.id,
            name: isSelf ? "yourself" : `${owner.firstName} ${owner.lastName}`,
            firstName: owner.firstName,
            lastName: owner.lastName,
            avatarUrl: owner.avatarUrl,
          }}
          defaultTypeId={upload.typeId}
          open={upload.open}
          onOpenChange={(open) => setUpload((current) => ({ ...current, open }))}
        />
      )}

      <DocumentDetailsSheet documentId={openId} onClose={() => setOpenId(null)} onOpenDocument={setOpenId} />
    </div>
  );
};

export default PersonDocuments;
