import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { FolderCog, LayoutDashboard, Library, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useDocumentStats } from "@/features/documents/hooks/useDocumentQueries";
import DocumentOverview, { type OverviewTarget } from "@/features/documents/components/overview/DocumentOverview";
import DocumentLibrary, { type LibraryExpiry, type LibraryStatus } from "@/features/documents/components/library/DocumentLibrary";
import DocumentTypes from "@/features/documents/components/types/DocumentTypes";
import DocumentDetailsSheet from "@/features/documents/components/DocumentDetailsSheet";
import UploadDocumentDialog from "@/features/documents/components/UploadDocumentDialog";

type Tab = "overview" | "documents" | "types";

const TABS: { id: Tab; label: string; icon: typeof Library }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "documents", label: "All documents", icon: Library },
  { id: "types", label: "Document types", icon: FolderCog },
];

const STATUSES: LibraryStatus[] = ["all", "pending", "approved", "rejected"];

const DocumentPage = () => {
  const [params, setParams] = useSearchParams();
  const { data: stats } = useDocumentStats();

  const tab: Tab = TABS.some((t) => t.id === params.get("tab")) ? (params.get("tab") as Tab) : "overview";
  const rawStatus = params.get("status") as LibraryStatus | null;
  const status: LibraryStatus = rawStatus && STATUSES.includes(rawStatus) ? rawStatus : "all";
  const rawExpiry = params.get("expiry");
  const expiry: LibraryExpiry = rawExpiry === "expiring" || rawExpiry === "expired" ? rawExpiry : null;
  const openId = params.get("doc");

  const update = useCallback(
    (changes: Record<string, string | null>, replace = false) => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          for (const [key, value] of Object.entries(changes)) {
            if (value) next.set(key, value);
            else next.delete(key);
          }
          return next;
        },
        { replace }
      );
    },
    [setParams]
  );

  const goTo = (target: OverviewTarget) =>
    target.tab === "types"
      ? update({ tab: "types", status: null, expiry: null })
      : update({ tab: "documents", status: target.status ?? null, expiry: target.expiry ?? null });

  const openDocument = (id: string) => update({ doc: id });

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Documents</h1>
          <p className="mt-1 text-sm text-slate-500">
            Collect, review and keep track of employee documents
            {stats && stats.pending > 0 && (
              <>
                {" · "}
                <button
                  type="button"
                  onClick={() => goTo({ tab: "documents", status: "pending" })}
                  className="cursor-pointer font-medium text-amber-700 hover:underline"
                >
                  {stats.pending} awaiting review
                </button>
              </>
            )}
          </p>
        </div>
        <UploadDocumentDialog
          trigger={
            <Button>
              <Upload className="size-4" /> Upload document
            </Button>
          }
        />
      </header>

      <nav className="flex gap-1 overflow-x-auto border-b border-slate-200" role="tablist" aria-label="Documents sections">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => update({ tab: id, status: null, expiry: null })}
            className={cn(
              "-mb-px inline-flex shrink-0 cursor-pointer items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition",
              tab === id ? "border-[#1078A9] text-[#0d668f]" : "border-transparent text-slate-500 hover:text-slate-800"
            )}
          >
            <Icon className="size-4" />
            {label}
            {id === "documents" && stats && stats.pending > 0 && (
              <span className="rounded-full bg-amber-100 px-1.5 text-[11px] font-semibold text-amber-800 tabular-nums">
                {stats.pending}
              </span>
            )}
          </button>
        ))}
      </nav>

      {tab === "overview" && <DocumentOverview onNavigate={goTo} onOpenDocument={openDocument} />}
      {tab === "documents" && (
        <DocumentLibrary
          status={status}
          expiry={expiry}
          onFiltersChange={(nextStatus, nextExpiry) =>
            update({ status: nextStatus === "all" ? null : nextStatus, expiry: nextExpiry }, true)
          }
          onOpenDocument={openDocument}
        />
      )}
      {tab === "types" && <DocumentTypes />}

      <DocumentDetailsSheet documentId={openId} onClose={() => update({ doc: null })} onOpenDocument={openDocument} />
    </div>
  );
};

export default DocumentPage;
