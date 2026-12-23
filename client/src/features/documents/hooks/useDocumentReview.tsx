import { useState } from "react";
import { XCircle } from "lucide-react";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { Textarea } from "@/components/ui/textarea";
import { useVerifyDocument } from "./useDocumentMutations";

const QUICK_REASONS = ["The file is unreadable or blurry", "Wrong document type", "The document has expired", "Name doesn't match the profile"];

/**
 * Approve / reject from anywhere. `approve(id)` saves at once; `reject(id, label)` opens
 * a dialog that asks for the reason (sent to the employee). Render `dialog` once.
 */
export const useDocumentReview = () => {
  const verify = useVerifyDocument();
  const [rejecting, setRejecting] = useState<{ id: string; label: string } | null>(null);
  const [reason, setReason] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const run = async (id: string, status: "approved" | "rejected", notes?: string) => {
    setBusyId(id);
    try {
      await verify.mutateAsync({ id, status, notes });
      return true;
    } catch {
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const dialog = (
    <ConfirmDialog
      open={!!rejecting}
      onOpenChange={(open) => {
        if (!open) {
          setRejecting(null);
          setReason("");
        }
      }}
      tone="danger"
      icon={<XCircle />}
      title="Reject this document?"
      description={rejecting ? `Tell them what's wrong with their ${rejecting.label} so they can upload a new one.` : undefined}
      confirmLabel="Reject"
      pendingLabel="Rejecting…"
      confirmDisabled={!reason.trim()}
      isPending={verify.isPending}
      onConfirm={async () => {
        if (!rejecting) return false;
        const done = await run(rejecting.id, "rejected", reason.trim());
        if (done) setReason("");
        return done;
      }}
    >
      <div className="space-y-2">
        <div className="flex flex-wrap gap-1.5">
          {QUICK_REASONS.map((text) => (
            <button
              key={text}
              type="button"
              onClick={() => setReason(text)}
              className="cursor-pointer rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-600 transition hover:border-slate-300 hover:bg-slate-50"
            >
              {text}
            </button>
          ))}
        </div>
        <Textarea
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          maxLength={500}
          rows={3}
          placeholder="Reason (shown to the employee)"
          aria-label="Reason for rejecting"
          className="text-sm"
        />
      </div>
    </ConfirmDialog>
  );

  return {
    approve: (id: string) => run(id, "approved"),
    reject: (id: string, label: string) => setRejecting({ id, label }),
    busyId,
    dialog,
  };
};
