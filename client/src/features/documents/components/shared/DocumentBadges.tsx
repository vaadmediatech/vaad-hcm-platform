import { AlertTriangle, CalendarClock, FileImage, FileText, FileType2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DocumentStatus, ExpiryStatus } from "../../types/documents.types";
import { STATUS_META, expiryText, extensionOf } from "../../utils/documentFormat";

export const DocumentStatusBadge = ({ status, className }: { status: DocumentStatus; className?: string }) => {
  const meta = STATUS_META[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset",
        meta.className,
        className
      )}
    >
      <span className={cn("size-1.5 rounded-full", meta.dot)} aria-hidden="true" />
      {meta.label}
    </span>
  );
};

/** Shown only when the expiry matters (expiring soon or expired). */
export const ExpiryBadge = ({ date, status }: { date: string | null; status: ExpiryStatus }) => {
  if (status !== "expiring" && status !== "expired") return null;
  const expired = status === "expired";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset",
        expired ? "bg-rose-50 text-rose-700 ring-rose-200" : "bg-orange-50 text-orange-700 ring-orange-200"
      )}
    >
      {expired ? <AlertTriangle className="size-3" /> : <CalendarClock className="size-3" />}
      {expiryText(date, status)}
    </span>
  );
};

const FILE_STYLE: Record<string, { icon: typeof FileText; className: string }> = {
  pdf: { icon: FileText, className: "bg-rose-50 text-rose-600 ring-rose-100" },
  jpg: { icon: FileImage, className: "bg-sky-50 text-sky-600 ring-sky-100" },
  jpeg: { icon: FileImage, className: "bg-sky-50 text-sky-600 ring-sky-100" },
  png: { icon: FileImage, className: "bg-sky-50 text-sky-600 ring-sky-100" },
  doc: { icon: FileType2, className: "bg-indigo-50 text-indigo-600 ring-indigo-100" },
  docx: { icon: FileType2, className: "bg-indigo-50 text-indigo-600 ring-indigo-100" },
};

export const FileIcon = ({ fileName, size = "md" }: { fileName: string; size?: "sm" | "md" | "lg" }) => {
  const ext = extensionOf(fileName);
  const style = FILE_STYLE[ext] ?? { icon: FileText, className: "bg-slate-50 text-slate-500 ring-slate-200" };
  const Icon = style.icon;
  return (
    <span
      className={cn(
        "relative flex shrink-0 items-center justify-center rounded-lg ring-1",
        size === "sm" && "size-8 [&_svg]:size-4",
        size === "md" && "size-10 [&_svg]:size-5",
        size === "lg" && "size-12 [&_svg]:size-6",
        style.className
      )}
      aria-hidden="true"
    >
      <Icon />
    </span>
  );
};
