import type { ReactNode } from "react";
import { AlertTriangle, CalendarClock, Check, ClipboardCheck, FileClock, FileUp, Loader2, ShieldCheck, X } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import PersonAvatar from "@/components/common/PersonAvatar";
import { cn } from "@/lib/utils";
import {
  useDocumentList,
  useDocumentStats,
  useExpiredDocuments,
  useExpiringDocuments,
  useRecentDocuments,
} from "../../hooks/useDocumentQueries";
import { useDocumentReview } from "../../hooks/useDocumentReview";
import type { EmployeeDocument, ExpiringDocument } from "../../types/documents.types";
import { formatDocDate, timeAgo } from "../../utils/documentFormat";
import DocPanel, { PanelEmpty } from "../shared/DocPanel";
import { DocumentStatusBadge, FileIcon } from "../shared/DocumentBadges";

export type OverviewTarget =
  | { tab: "documents"; status?: "pending"; expiry?: "expiring" | "expired" }
  | { tab: "types" };

interface DocumentOverviewProps {
  onNavigate: (target: OverviewTarget) => void;
  onOpenDocument: (id: string) => void;
}

const ViewAll = ({ onClick, children = "View all" }: { onClick: () => void; children?: ReactNode }) => (
  <button type="button" onClick={onClick} className="cursor-pointer text-xs font-medium text-[#1078A9] hover:underline">
    {children}
  </button>
);

const Kpi = ({
  label,
  value,
  hint,
  icon,
  tone,
  onClick,
  loading,
}: {
  label: string;
  value: number;
  hint: string;
  icon: ReactNode;
  tone: "amber" | "orange" | "rose" | "sky";
  onClick?: () => void;
  loading?: boolean;
}) => {
  const tones = {
    amber: "bg-amber-50 text-amber-600 ring-amber-100",
    orange: "bg-orange-50 text-orange-600 ring-orange-100",
    rose: "bg-rose-50 text-rose-600 ring-rose-100",
    sky: "bg-sky-50 text-sky-600 ring-sky-100",
  };
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className="group flex cursor-pointer flex-col rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-xs transition hover:border-slate-300 hover:shadow-md disabled:cursor-default"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-slate-600">{label}</p>
        <span className={cn("flex size-9 items-center justify-center rounded-xl ring-1 [&_svg]:size-4.5", tones[tone])}>{icon}</span>
      </div>
      {loading ? (
        <Skeleton className="mt-3 h-9 w-14" />
      ) : (
        <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 tabular-nums">{value}</p>
      )}
      <p className="mt-1 text-xs text-slate-500">{hint}</p>
    </button>
  );
};

const RowSkeleton = () => (
  <div className="space-y-3 p-5">
    {Array.from({ length: 3 }).map((_, i) => (
      <div key={i} className="flex items-center gap-3">
        <Skeleton className="size-9 rounded-full" />
        <div className="flex-1 space-y-1.5">
          <Skeleton className="h-3.5 w-1/2" />
          <Skeleton className="h-3 w-1/3" />
        </div>
      </div>
    ))}
  </div>
);

const personName = (doc: EmployeeDocument) => `${doc.employee.first_name} ${doc.employee.last_name}`;

/* Pending uploads, reviewable right here. */
const ReviewQueue = ({ onOpenDocument, onViewAll }: { onOpenDocument: (id: string) => void; onViewAll: () => void }) => {
  const { data, isLoading } = useDocumentList({ status: "pending", limit: 6 });
  const review = useDocumentReview();
  const docs = data?.data ?? [];
  const total = data?.counts.pending ?? 0;

  return (
    <DocPanel
      title="Waiting for your review"
      description={total ? `${total} ${total === 1 ? "upload" : "uploads"} to check` : "Uploads from employees land here"}
      icon={<ClipboardCheck />}
      action={total > docs.length ? <ViewAll onClick={onViewAll} /> : undefined}
    >
      {isLoading ? (
        <RowSkeleton />
      ) : docs.length === 0 ? (
        <PanelEmpty icon={<Check />} title="All caught up" description="New uploads from employees will show here for review." />
      ) : (
        <ul className="divide-y divide-slate-100">
          {docs.map((doc) => {
            const busy = review.busyId === doc.id;
            return (
              <li key={doc.id} className="flex items-center gap-3 px-5 py-3 transition hover:bg-slate-50/70">
                <button type="button" onClick={() => onOpenDocument(doc.id)} className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left">
                  <PersonAvatar firstName={doc.employee.first_name} lastName={doc.employee.last_name} avatarUrl={doc.employee.avatar_url} size="md" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-slate-900">{personName(doc)}</span>
                    <span className="block truncate text-xs text-slate-500">
                      {doc.documentType.name} · {timeAgo(doc.uploadedAt)}
                    </span>
                  </span>
                </button>
                <div className="flex shrink-0 gap-1.5">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => review.reject(doc.id, doc.documentType.name)}
                    aria-label={`Reject ${personName(doc)}'s ${doc.documentType.name}`}
                    className="flex size-8 cursor-pointer items-center justify-center rounded-lg border border-rose-200 text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                  >
                    <X className="size-4" />
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void review.approve(doc.id)}
                    aria-label={`Approve ${personName(doc)}'s ${doc.documentType.name}`}
                    className="flex size-8 cursor-pointer items-center justify-center rounded-lg bg-emerald-600 text-white transition hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {review.dialog}
    </DocPanel>
  );
};

const ExpiryRow = ({ doc, onOpen }: { doc: ExpiringDocument; onOpen: () => void }) => {
  const expired = doc.days_left < 0;
  const label = expired
    ? `${Math.abs(doc.days_left)}d ago`
    : doc.days_left === 0
      ? "Today"
      : `${doc.days_left}d left`;
  return (
    <li>
      <button type="button" onClick={onOpen} className="flex w-full cursor-pointer items-center gap-3 px-5 py-3 text-left transition hover:bg-slate-50/70">
        <PersonAvatar firstName={doc.employee.first_name} lastName={doc.employee.last_name} avatarUrl={doc.employee.avatar_url} size="md" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-slate-900">{personName(doc)}</span>
          <span className="block truncate text-xs text-slate-500">
            {doc.documentType.name} · {expired ? "expired" : "expires"} {formatDocDate(doc.expiryDate)}
          </span>
        </span>
        <span
          className={cn(
            "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ring-1 ring-inset",
            expired ? "bg-rose-50 text-rose-700 ring-rose-200" : doc.days_left <= 7 ? "bg-orange-50 text-orange-700 ring-orange-200" : "bg-amber-50 text-amber-700 ring-amber-200"
          )}
        >
          {label}
        </span>
      </button>
    </li>
  );
};

const ExpiryWatch = ({ onOpenDocument, onViewAll }: { onOpenDocument: (id: string) => void; onViewAll: () => void }) => {
  const expired = useExpiredDocuments();
  const expiring = useExpiringDocuments();
  const loading = expired.isLoading || expiring.isLoading;
  const rows = [...(expired.data ?? []), ...(expiring.data ?? [])];

  return (
    <DocPanel
      title="Expiry watch"
      description="Expired, or expiring in the next 30 days"
      icon={<CalendarClock />}
      action={rows.length > 6 ? <ViewAll onClick={onViewAll} /> : undefined}
    >
      {loading ? (
        <RowSkeleton />
      ) : rows.length === 0 ? (
        <PanelEmpty icon={<ShieldCheck />} title="Nothing expiring" description="Documents with an expiry date show here 30 days before they expire." />
      ) : (
        <ul className="divide-y divide-slate-100">
          {rows.slice(0, 6).map((doc) => (
            <ExpiryRow key={doc.id} doc={doc} onOpen={() => onOpenDocument(doc.id)} />
          ))}
        </ul>
      )}
    </DocPanel>
  );
};

const Coverage = ({ onManageTypes }: { onManageTypes: () => void }) => {
  const { data, isLoading } = useDocumentStats();
  const compliance = data?.compliance;

  return (
    <DocPanel
      title="Required documents"
      description={
        compliance && compliance.requiredTypes > 0
          ? `${compliance.employeesComplete} of ${compliance.activeEmployees} people have everything approved`
          : "How many people have each required document"
      }
      icon={<ShieldCheck />}
      action={<ViewAll onClick={onManageTypes}>Manage types</ViewAll>}
    >
      {isLoading ? (
        <RowSkeleton />
      ) : !compliance || compliance.byType.length === 0 ? (
        <PanelEmpty
          icon={<ShieldCheck />}
          title="No required documents yet"
          description="Mark document types as required to track who still needs to provide them."
        />
      ) : (
        <ul className="space-y-4 px-5 py-4">
          {compliance.byType.map((type) => {
            const total = type.complete + type.pending + type.missing || 1;
            return (
              <li key={type.id}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="truncate font-medium text-slate-800">{type.name}</span>
                  <span className="shrink-0 text-xs text-slate-500 tabular-nums">
                    {type.complete}/{total}
                  </span>
                </div>
                <div className="mt-1.5 flex h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
                  <span className="bg-emerald-500" style={{ width: `${(type.complete / total) * 100}%` }} />
                  <span className="bg-amber-400" style={{ width: `${(type.pending / total) * 100}%` }} />
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  {type.complete} approved
                  {type.pending > 0 && ` · ${type.pending} awaiting review`}
                  {type.missing > 0 && <span className="text-rose-600"> · {type.missing} missing</span>}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </DocPanel>
  );
};

const RecentUploads = ({ onOpenDocument }: { onOpenDocument: (id: string) => void }) => {
  const { data = [], isLoading } = useRecentDocuments();
  return (
    <DocPanel title="Recent uploads" description="The latest documents added" icon={<FileUp />}>
      {isLoading ? (
        <RowSkeleton />
      ) : data.length === 0 ? (
        <PanelEmpty icon={<FileClock />} title="No documents yet" description="Uploads from you and employees will appear here." />
      ) : (
        <ul className="divide-y divide-slate-100">
          {data.map((doc) => (
            <li key={doc.id}>
              <button type="button" onClick={() => onOpenDocument(doc.id)} className="flex w-full cursor-pointer items-center gap-3 px-5 py-3 text-left transition hover:bg-slate-50/70">
                <FileIcon fileName={doc.fileName} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-slate-900">{doc.documentType.name}</span>
                  <span className="block truncate text-xs text-slate-500">
                    {personName(doc)} · {timeAgo(doc.uploadedAt)}
                  </span>
                </span>
                <DocumentStatusBadge status={doc.status} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </DocPanel>
  );
};

const DocumentOverview = ({ onNavigate, onOpenDocument }: DocumentOverviewProps) => {
  const { data: stats, isLoading } = useDocumentStats();
  const compliance = stats?.compliance;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          label="Awaiting review"
          value={stats?.pending ?? 0}
          hint="Uploads waiting for HR"
          icon={<ClipboardCheck />}
          tone="amber"
          loading={isLoading}
          onClick={() => onNavigate({ tab: "documents", status: "pending" })}
        />
        <Kpi
          label="Expiring soon"
          value={stats?.expiring ?? 0}
          hint="Within the next 30 days"
          icon={<CalendarClock />}
          tone="orange"
          loading={isLoading}
          onClick={() => onNavigate({ tab: "documents", expiry: "expiring" })}
        />
        <Kpi
          label="Expired"
          value={stats?.expired ?? 0}
          hint="Need a renewed copy"
          icon={<AlertTriangle />}
          tone="rose"
          loading={isLoading}
          onClick={() => onNavigate({ tab: "documents", expiry: "expired" })}
        />
        <Kpi
          label="Missing required"
          value={compliance?.missingItems ?? 0}
          hint={
            compliance && compliance.requiredTypes > 0
              ? `${compliance.activeEmployees - compliance.employeesComplete} of ${compliance.activeEmployees} people not complete`
              : "No required document types yet"
          }
          icon={<ShieldCheck />}
          tone="sky"
          loading={isLoading}
          onClick={() => onNavigate({ tab: "types" })}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <ReviewQueue onOpenDocument={onOpenDocument} onViewAll={() => onNavigate({ tab: "documents", status: "pending" })} />
        <ExpiryWatch onOpenDocument={onOpenDocument} onViewAll={() => onNavigate({ tab: "documents", expiry: "expiring" })} />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Coverage onManageTypes={() => onNavigate({ tab: "types" })} />
        <RecentUploads onOpenDocument={onOpenDocument} />
      </div>
    </div>
  );
};

export default DocumentOverview;
