import { useState, type ReactNode } from "react";
import { Check, Download, ExternalLink, History, Loader2, Trash2, Undo2, X } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import PersonAvatar from "@/components/common/PersonAvatar";
import { useAuthStore } from "@/store/auth.store";
import { useDocument } from "../hooks/useDocumentQueries";
import { useDeleteDocument, useDownloadDocument } from "../hooks/useDocumentMutations";
import { useDocumentReview } from "../hooks/useDocumentReview";
import { CATEGORY_LABEL, expiryText, formatDocDate, formatDocDateTime, formatSize } from "../utils/documentFormat";
import { DocumentStatusBadge, ExpiryBadge, FileIcon } from "./shared/DocumentBadges";

interface DocumentDetailsSheetProps {
  documentId: string | null;
  onClose: () => void;
  /** Open another document (e.g. an earlier version). */
  onOpenDocument?: (id: string) => void;
}

const Fact = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex items-start justify-between gap-4 py-2 text-sm">
    <dt className="shrink-0 text-slate-500">{label}</dt>
    <dd className="min-w-0 text-right font-medium text-slate-900">{children}</dd>
  </div>
);

const Preview = ({ url, mimeType, fileName }: { url: string | null; mimeType: string; fileName: string }) => {
  const [failed, setFailed] = useState(false);
  if (!url || failed) {
    return (
      <div className="flex h-40 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-500">
        <FileIcon fileName={fileName} size="lg" />
        No preview for this file. Download it to view.
      </div>
    );
  }
  if (mimeType.startsWith("image/")) {
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" className="group relative block overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
        <img src={url} alt={fileName} onError={() => setFailed(true)} className="mx-auto max-h-72 w-auto object-contain" />
        <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-md bg-white/90 px-2 py-1 text-[11px] font-medium text-slate-700 opacity-0 shadow-sm transition group-hover:opacity-100">
          <ExternalLink className="size-3" /> Open full size
        </span>
      </a>
    );
  }
  if (mimeType === "application/pdf") {
    return <iframe src={url} title={fileName} className="h-80 w-full rounded-xl border border-slate-200 bg-slate-50" />;
  }
  return (
    <div className="flex h-40 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-500">
      <FileIcon fileName={fileName} size="lg" />
      Word documents can't be previewed here. Download it to view.
    </div>
  );
};

const DocumentDetailsSheet = ({ documentId, onClose, onOpenDocument }: DocumentDetailsSheetProps) => {
  const user = useAuthStore((state) => state.user);
  const isStaff = user?.role === "admin" || user?.role === "hr";
  const { data: doc, isLoading, isError, refetch } = useDocument(documentId);
  const review = useDocumentReview();
  const download = useDownloadDocument();
  const remove = useDeleteDocument();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isOwner = !!doc && doc.employeeId === user?.id;
  const canReview = !!doc && isStaff && doc.status === "pending" && (!isOwner || user?.role === "admin");
  const canDelete = !!doc && isStaff;
  const canWithdraw = !!doc && !isStaff && isOwner && doc.status === "pending";
  const busy = review.busyId === doc?.id;

  return (
    <>
      <Sheet open={!!documentId} onOpenChange={(open) => !open && onClose()}>
        <SheetContent className="flex h-full w-full flex-col gap-0 border-l border-slate-200 bg-white p-0 sm:max-w-lg">
          <SheetHeader className="shrink-0 border-b border-slate-100 px-6 py-4">
            {doc ? (
              <div className="flex items-start gap-3 pr-6">
                <FileIcon fileName={doc.fileName} />
                <div className="min-w-0">
                  <SheetTitle className="truncate text-base">{doc.documentType.name}</SheetTitle>
                  <SheetDescription className="truncate text-xs">{doc.fileName}</SheetDescription>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <DocumentStatusBadge status={doc.status} />
                    <ExpiryBadge date={doc.expiryDate} status={doc.expiry_status} />
                    {!doc.is_current && doc.status !== "rejected" && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-slate-200 ring-inset">
                        Replaced by a newer upload
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <>
                <SheetTitle className="text-base">Document</SheetTitle>
                <SheetDescription className="sr-only">Document details</SheetDescription>
              </>
            )}
          </SheetHeader>

          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
            {isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-56 rounded-xl" />
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ) : isError || !doc ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                Couldn't load this document.{" "}
                <button type="button" onClick={() => void refetch()} className="font-medium underline">
                  Try again
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                <Preview url={doc.previewUrl} mimeType={doc.mimeType} fileName={doc.fileName} />

                {doc.status === "rejected" && doc.notes && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                    <p className="text-xs font-semibold tracking-wide uppercase">Why it was rejected</p>
                    <p className="mt-1">{doc.notes}</p>
                  </div>
                )}

                <section>
                  <h3 className="mb-1 text-xs font-semibold tracking-wide text-slate-500 uppercase">Details</h3>
                  <dl className="divide-y divide-slate-100">
                    <Fact label="Employee">
                      <span className="inline-flex items-center gap-2">
                        <PersonAvatar
                          firstName={doc.employee.first_name}
                          lastName={doc.employee.last_name}
                          avatarUrl={doc.employee.avatar_url}
                          size="sm"
                        />
                        {doc.employee.first_name} {doc.employee.last_name}
                      </span>
                    </Fact>
                    <Fact label="Category">{CATEGORY_LABEL[doc.documentType.category]}</Fact>
                    <Fact label="Expiry">{doc.documentType.hasExpiry ? expiryText(doc.expiryDate, doc.expiry_status) : "Doesn't expire"}</Fact>
                    <Fact label="File size">{formatSize(doc.fileSizeMb)}</Fact>
                    <Fact label="Uploaded">
                      {formatDocDateTime(doc.uploadedAt)}
                      <span className="block text-xs font-normal text-slate-500">
                        by {doc.uploaded_by_self ? "the employee" : doc.uploaded_by_name ?? "—"}
                      </span>
                    </Fact>
                    {doc.verifiedAt && (
                      <Fact label={doc.status === "rejected" ? "Rejected" : "Approved"}>
                        {formatDocDateTime(doc.verifiedAt)}
                        <span className="block text-xs font-normal text-slate-500">by {doc.verified_by_name ?? "—"}</span>
                      </Fact>
                    )}
                  </dl>
                </section>

                {doc.status !== "rejected" && doc.notes && (
                  <section>
                    <h3 className="mb-1 text-xs font-semibold tracking-wide text-slate-500 uppercase">Note</h3>
                    <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm whitespace-pre-line text-slate-700">{doc.notes}</p>
                  </section>
                )}

                {doc.history.length > 0 && (
                  <section>
                    <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                      <History className="size-3.5" /> Other uploads of this document
                    </h3>
                    <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                      {doc.history.map((item) => (
                        <li key={item.id}>
                          <button
                            type="button"
                            disabled={!onOpenDocument}
                            onClick={() => onOpenDocument?.(item.id)}
                            className="flex w-full cursor-pointer items-center justify-between gap-3 px-3 py-2.5 text-left transition hover:bg-slate-50 disabled:cursor-default"
                          >
                            <span className="min-w-0">
                              <span className="block truncate text-sm text-slate-800">{item.fileName}</span>
                              <span className="text-xs text-slate-500">Uploaded {formatDocDate(item.uploadedAt)}</span>
                            </span>
                            <DocumentStatusBadge status={item.status} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </div>
            )}
          </div>

          {doc && (
            <footer className="flex shrink-0 flex-wrap items-center gap-2 border-t border-slate-100 bg-slate-50/60 px-6 py-3">
              <Button variant="outline" size="sm" onClick={() => download.mutate(doc.id)} disabled={download.isPending}>
                {download.isPending ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
                Download
              </Button>
              {canDelete && (
                <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(true)} className="text-rose-600 hover:bg-rose-50 hover:text-rose-700">
                  <Trash2 className="size-4" /> Delete
                </Button>
              )}
              {canWithdraw && (
                <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(true)} className="text-slate-600">
                  <Undo2 className="size-4" /> Withdraw
                </Button>
              )}
              {canReview && (
                <div className="ml-auto flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onClick={() => review.reject(doc.id, doc.documentType.name)}
                    className="border-rose-200 text-rose-700 hover:bg-rose-50"
                  >
                    <X className="size-4" /> Reject
                  </Button>
                  <Button size="sm" disabled={busy} onClick={() => void review.approve(doc.id)} className="bg-emerald-600 text-white hover:bg-emerald-700">
                    {busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} Approve
                  </Button>
                </div>
              )}
            </footer>
          )}
        </SheetContent>
      </Sheet>

      {review.dialog}

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        tone="danger"
        title={canWithdraw ? "Withdraw this upload?" : "Delete this document?"}
        description={
          canWithdraw
            ? "It's removed before HR reviews it. You can upload the right file afterwards."
            : "The file and its record are removed for good. This can't be undone."
        }
        confirmLabel={canWithdraw ? "Withdraw" : "Delete"}
        pendingLabel={canWithdraw ? "Withdrawing…" : "Deleting…"}
        isPending={remove.isPending}
        onConfirm={async () => {
          if (!doc) return false;
          try {
            await remove.mutateAsync(doc.id);
            onClose();
            return true;
          } catch {
            return false;
          }
        }}
      />
    </>
  );
};

export default DocumentDetailsSheet;

