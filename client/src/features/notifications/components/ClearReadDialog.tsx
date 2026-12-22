import ConfirmDialog from "@/components/common/ConfirmDialog";

interface ClearReadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}

/* Confirmation before deleting every read notification; this can't be undone. */
const ClearReadDialog = ({ open, onOpenChange, onConfirm }: ClearReadDialogProps) => (
  <ConfirmDialog
    open={open}
    onOpenChange={onOpenChange}
    tone="danger"
    title="Clear read notifications?"
    description="Every notification you've already read will be deleted. Unread ones stay in your inbox. This can't be undone."
    confirmLabel="Clear read"
    onConfirm={onConfirm}
  />
);

export default ClearReadDialog;
