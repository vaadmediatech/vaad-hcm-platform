import { useState } from "react";
import { Check, ChevronLeft, ChevronRight, FileSearch, Loader2, Search, X } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import PersonAvatar from "@/components/common/PersonAvatar";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { cn } from "@/lib/utils";
import { useDocumentList, useDocumentTypes } from "../../hooks/useDocumentQueries";
import { useDocumentReview } from "../../hooks/useDocumentReview";
import type { DocumentStatus, EmployeeDocument } from "../../types/documents.types";
import { formatDocDate, formatSize, timeAgo } from "../../utils/documentFormat";
import { PanelEmpty } from "../shared/DocPanel";
import { DocumentStatusBadge, ExpiryBadge, FileIcon } from "../shared/DocumentBadges";

export type LibraryStatus = DocumentStatus | "all";
export type LibraryExpiry = "expiring" | "expired" | null;

interface DocumentLibraryProps {
  status: LibraryStatus;
  expiry: LibraryExpiry;
  onFiltersChange: (status: LibraryStatus, expiry: LibraryExpiry) => void;
  onOpenDocument: (id: string) => void;
}

const STATUS_TABS: { id: LibraryStatus; label: string }[] = [
  { id: "pending", label: "Awaiting review" },
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Rejected" },
  { id: "all", label: "All" },
];

const PAGE_SIZE = 10;

const ReviewIcons = ({
  doc,
  review,
}: {
  doc: EmployeeDocument;
  review: ReturnType<typeof useDocumentReview>;
}) => {
  if (doc.status !== "pending") return null;
  const busy = review.busyId === doc.id;
  return (
    <div className="flex gap-1.5" onClick={(event) => event.stopPropagation()}>
      <button
        type="button"
        disabled={busy}
        onClick={() => review.reject(doc.id, doc.documentType.name)}
        aria-label="Reject"
        className="flex size-8 cursor-pointer items-center justify-center rounded-lg border border-rose-200 text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
      >
        <X className="size-4" />
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => void review.approve(doc.id)}
        aria-label="Approve"
        className="flex size-8 cursor-pointer items-center justify-center rounded-lg bg-emerald-600 text-white transition hover:bg-emerald-700 disabled:opacity-50"
      >
        {busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
      </button>
    </div>
  );
};

const DocumentLibrary = ({ status, expiry, onFiltersChange, onOpenDocument }: DocumentLibraryProps) => {
  const [search, setSearch] = useState("");
  const [typeId, setTypeId] = useState("");
  const [page, setPage] = useState(1);
  const debounced = useDebouncedValue(search.trim(), 300);
  const review = useDocumentReview();

  const { data: types = [] } = useDocumentTypes();
  const { data, isLoading, isFetching, isError, refetch } = useDocumentList({
    status: status === "all" ? undefined : status,
    expiry: expiry ?? undefined,
    search: debounced || undefined,
    document_type_id: typeId || undefined,
    page,
    limit: PAGE_SIZE,
  });

  const docs = data?.data ?? [];
  const counts = data?.counts;
  const pagination = data?.pagination;

  const setFilter = (nextStatus: LibraryStatus, nextExpiry: LibraryExpiry = expiry) => {
    setPage(1);
    onFiltersChange(nextStatus, nextExpiry);
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      {/* Status tabs */}
      <div className="flex gap-1 overflow-x-auto border-b border-slate-100 px-3 pt-2" role="tablist" aria-label="Filter by status">
        {STATUS_TABS.map((tab) => {
          const active = status === tab.id;
          const count = counts?.[tab.id];
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(tab.id)}
              className={cn(
                "-mb-px flex shrink-0 cursor-pointer items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition",
                active ? "border-[#1078A9] text-[#0d668f]" : "border-transparent text-slate-500 hover:text-slate-800"
              )}
            >
              {tab.label}
              {count !== undefined && (
                <span
                  className={cn(
                    "rounded-full px-1.5 py-px text-[11px] tabular-nums",
                    active ? "bg-[#1078A9]/10 text-[#0d668f]" : "bg-slate-100 text-slate-500"
                  )}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-2 border-b border-slate-100 p-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search by person, email, file or document type"
            aria-label="Search documents"
            className="h-9 w-full rounded-lg border border-slate-200 bg-white pr-3 pl-9 text-sm outline-none placeholder:text-slate-400 focus-visible:border-[#1078A9] focus-visible:ring-4 focus-visible:ring-[#1078A9]/10"
          />
        </div>
        <select
          value={typeId}
          onChange={(event) => {
            setTypeId(event.target.value);
            setPage(1);
          }}
          aria-label="Filter by document type"
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus-visible:border-[#1078A9]"
        >
          <option value="">All document types</option>
          {types.map((type) => (
            <option key={type.id} value={type.id}>
              {type.name}
            </option>
          ))}
        </select>
        <select
          value={expiry ?? ""}
          onChange={(event) => setFilter(status, (event.target.value || null) as LibraryExpiry)}
          aria-label="Filter by expiry"
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus-visible:border-[#1078A9]"
        >
          <option value="">Any expiry</option>
          <option value="expiring">Expiring in 30 days</option>
          <option value="expired">Expired</option>
        </select>
      </div>

      {isLoading ? (
        <div className="space-y-3 p-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12 rounded-lg" />
          ))}
        </div>
      ) : isError ? (
        <div className="flex items-center justify-between px-5 py-6 text-sm text-rose-700">
          Couldn't load documents.
          <button type="button" onClick={() => void refetch()} className="font-medium underline">
            Try again
          </button>
        </div>
      ) : docs.length === 0 ? (
        <PanelEmpty
          icon={<FileSearch />}
          title={status === "pending" && !debounced && !typeId && !expiry ? "Nothing waiting for review" : "No documents match"}
          description={debounced || typeId || expiry ? "Try clearing a filter." : "Documents appear here once they're uploaded."}
        />
      ) : (
        <div className={cn("transition-opacity", isFetching && "opacity-60")}>
          {/* Desktop table */}
          <table className="hidden w-full text-left text-sm md:table">
            <thead className="bg-slate-50/70 text-xs text-slate-500">
              <tr>
                <th className="px-5 py-2.5 font-medium">Document</th>
                <th className="px-3 py-2.5 font-medium">Employee</th>
                <th className="px-3 py-2.5 font-medium">Uploaded</th>
                <th className="px-3 py-2.5 font-medium">Status</th>
                <th className="px-5 py-2.5 text-right font-medium">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {docs.map((doc) => (
                <tr
                  key={doc.id}
                  onClick={() => onOpenDocument(doc.id)}
                  onKeyDown={(event) => event.key === "Enter" && onOpenDocument(doc.id)}
                  tabIndex={0}
                  className="cursor-pointer transition outline-none hover:bg-slate-50/70 focus-visible:bg-sky-50/50"
                >
                  <td className="px-5 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <FileIcon fileName={doc.fileName} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-900">{doc.documentType.name}</p>
                        <p className="max-w-[220px] truncate text-xs text-slate-500">
                          {doc.fileName} · {formatSize(doc.fileSizeMb)}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <PersonAvatar firstName={doc.employee.first_name} lastName={doc.employee.last_name} avatarUrl={doc.employee.avatar_url} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-slate-800">
                          {doc.employee.first_name} {doc.employee.last_name}
                        </p>
                        <p className="max-w-[180px] truncate text-xs text-slate-500">{doc.employee.job_title || doc.employee.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap text-slate-600">
                    <span title={formatDocDate(doc.uploadedAt)}>{timeAgo(doc.uploadedAt)}</span>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      <DocumentStatusBadge status={doc.status} />
                      <ExpiryBadge date={doc.expiryDate} status={doc.expiry_status} />
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex justify-end">
                      <ReviewIcons doc={doc} review={review} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Mobile cards */}
          <ul className="divide-y divide-slate-100 md:hidden">
            {docs.map((doc) => (
              <li key={doc.id}>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => onOpenDocument(doc.id)}
                  onKeyDown={(event) => event.key === "Enter" && onOpenDocument(doc.id)}
                  className="flex cursor-pointer flex-col gap-2.5 px-4 py-3.5 outline-none active:bg-slate-50"
                >
                  <div className="flex items-start gap-3">
                    <FileIcon fileName={doc.fileName} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900">{doc.documentType.name}</p>
                      <p className="truncate text-xs text-slate-500">
                        {doc.employee.first_name} {doc.employee.last_name} · {timeAgo(doc.uploadedAt)}
                      </p>
                    </div>
                    <ReviewIcons doc={doc} review={review} />
                  </div>
                  <div className="flex flex-wrap gap-1.5 pl-11">
                    <DocumentStatusBadge status={doc.status} />
                    <ExpiryBadge date={doc.expiryDate} status={doc.expiry_status} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
          <span>
            {(pagination.page - 1) * pagination.limit + 1}–{Math.min(pagination.page * pagination.limit, pagination.total)} of{" "}
            {pagination.total}
          </span>
          <div className="flex gap-1.5">
            <button
              type="button"
              disabled={!pagination.hasPreviousPage}
              onClick={() => setPage((p) => p - 1)}
              aria-label="Previous page"
              className="flex size-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 transition hover:bg-slate-50 disabled:cursor-default disabled:opacity-40"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              disabled={!pagination.hasNextPage}
              onClick={() => setPage((p) => p + 1)}
              aria-label="Next page"
              className="flex size-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 transition hover:bg-slate-50 disabled:cursor-default disabled:opacity-40"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      )}

      {review.dialog}
    </div>
  );
};

export default DocumentLibrary;
