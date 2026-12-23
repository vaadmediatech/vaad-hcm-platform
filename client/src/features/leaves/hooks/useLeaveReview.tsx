import { useState } from "react";
import RejectLeaveDialog from "../components/section/leave request/RejectLeaveDialog";
import { useApproveOrRejectLeaveRequest } from "./useApproveOrRejectLeaveRequest";

/*
 * Approve / decline from anywhere (lists, panels, the details sheet). Render `dialog`
 * once in the component; `decline(id)` opens it to collect the reason.
 */
export const useLeaveReview = (options?: { onDone?: () => void }) => {
  const { mutate, isPending, variables } = useApproveOrRejectLeaveRequest();
  const [declineId, setDeclineId] = useState<string | null>(null);
  const [reason, setReason] = useState("");

  const approve = (id: string) =>
    mutate({ id, payload: { action: "APPROVE" } }, { onSuccess: () => options?.onDone?.() });

  const closeDecline = () => {
    setDeclineId(null);
    setReason("");
  };

  const submitDecline = () => {
    if (!declineId || !reason.trim()) return;
    mutate(
      { id: declineId, payload: { action: "REJECT", rejectionReason: reason.trim() } },
      {
        onSuccess: () => {
          closeDecline();
          options?.onDone?.();
        },
      }
    );
  };

  /** The request currently being approved or declined, to show a spinner on its row. */
  const busyId = isPending ? variables?.id ?? null : null;

  const dialog = (
    <RejectLeaveDialog
      open={declineId !== null}
      rejectionReason={reason}
      isPending={isPending}
      onReasonChange={setReason}
      onClose={closeDecline}
      onReject={submitDecline}
    />
  );

  return { approve, decline: setDeclineId, dialog, busyId, isPending };
};
