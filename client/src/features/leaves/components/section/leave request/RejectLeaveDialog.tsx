import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CalendarX2, Loader2 } from "lucide-react";

interface RejectLeaveDialogProps {
  open: boolean;
  rejectionReason: string;
  isPending: boolean;
  onReasonChange: (reason: string) => void;
  onClose: () => void;
  onReject: () => void;
}

const RejectLeaveDialog = ({
  open,
  rejectionReason,
  isPending,
  onReasonChange,
  onClose,
  onReject,
}: RejectLeaveDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={(value) => !value && !isPending && onClose()}>
      <DialogContent size="md">
        <DialogHeader icon={<CalendarX2 />} tone="danger">
          <DialogTitle>Decline leave request</DialogTitle>
          <DialogDescription>
            The employee is notified with the reason you give here.
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-2">
          <Label htmlFor="rejection-reason">
            Reason <span className="text-red-600">*</span>
          </Label>
          <Textarea
            id="rejection-reason"
            value={rejectionReason}
            onChange={(e) => onReasonChange(e.target.value)}
            placeholder="e.g. Overlaps with the quarter-end close. Could you move it a week later?"
            rows={4}
            autoFocus
          />
        </DialogBody>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            onClick={onReject}
            disabled={isPending || !rejectionReason.trim()}
          >
            {isPending && <Loader2 aria-hidden="true" className="animate-spin" />}
            {isPending ? "Declining…" : "Decline request"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default RejectLeaveDialog;
