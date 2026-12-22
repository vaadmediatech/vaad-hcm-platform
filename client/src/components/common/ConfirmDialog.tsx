import {
  AlertDialog,
  AlertDialogBody,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { DialogTone } from "@/components/ui/dialog";
import { AlertTriangle, CheckCircle2, HelpCircle, Loader2, Trash2 } from "lucide-react";
import { useState, type ReactNode } from "react";

type ConfirmTone = Extract<DialogTone, "danger" | "warning" | "primary" | "success">;

interface ConfirmDialogProps {
  /** Controlled open state. Leave out (with `trigger`) to let the dialog manage it. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Element that opens the dialog; rendered with asChild. */
  trigger?: ReactNode;

  title: ReactNode;
  description?: ReactNode;
  /** Extra content under the description: a summary, a warning, a field. */
  children?: ReactNode;

  tone?: ConfirmTone;
  /** Override the tone's default icon. */
  icon?: ReactNode;

  confirmLabel?: string;
  pendingLabel?: string;
  cancelLabel?: string;
  /** Disables the confirm button (e.g. a required field is empty). */
  confirmDisabled?: boolean;
  /** Shows the spinner and blocks closing while true. */
  isPending?: boolean;

  /**
   * Runs on confirm. If it returns a promise the dialog waits: it closes when the
   * promise resolves and stays open (so the user can retry) when it rejects or
   * resolves to `false`.
   */
  onConfirm: () => unknown | Promise<unknown>;
}

const defaultIcons: Record<ConfirmTone, ReactNode> = {
  danger: <Trash2 />,
  warning: <AlertTriangle />,
  primary: <HelpCircle />,
  success: <CheckCircle2 />,
};

const confirmVariant = { danger: "danger", warning: "default", primary: "default", success: "default" } as const;

/* The app's standard confirmation: icon, title, description, Cancel + action. */
const ConfirmDialog = ({
  open: controlledOpen,
  onOpenChange,
  trigger,
  title,
  description,
  children,
  tone = "danger",
  icon,
  confirmLabel = "Confirm",
  pendingLabel,
  cancelLabel = "Cancel",
  confirmDisabled = false,
  isPending: externalPending = false,
  onConfirm,
}: ConfirmDialogProps) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const [running, setRunning] = useState(false);

  const open = controlledOpen ?? internalOpen;
  const pending = externalPending || running;

  const setOpen = (next: boolean) => {
    if (pending && !next) return; // don't close mid-request
    if (controlledOpen === undefined) setInternalOpen(next);
    onOpenChange?.(next);
  };

  const handleConfirm = async () => {
    const result = onConfirm();

    if (!(result instanceof Promise)) {
      if (result !== false) setOpen(false);
      return;
    }

    setRunning(true);
    try {
      const value = await result;
      setRunning(false);
      if (value === false) return;
      if (controlledOpen === undefined) setInternalOpen(false);
      onOpenChange?.(false);
    } catch {
      // The caller shows the error; keep the dialog open for a retry.
      setRunning(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      {trigger && <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>}

      <AlertDialogContent>
        <AlertDialogHeader icon={icon ?? defaultIcons[tone]} tone={tone}>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description ? (
            <AlertDialogDescription>{description}</AlertDialogDescription>
          ) : (
            <AlertDialogDescription className="sr-only">{title}</AlertDialogDescription>
          )}
        </AlertDialogHeader>

        {children && <AlertDialogBody className="sm:pl-20">{children}</AlertDialogBody>}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{cancelLabel}</AlertDialogCancel>
          {/* A plain Button (not AlertDialogAction) so the dialog doesn't close before the request settles. */}
          <Button
            type="button"
            size="lg"
            variant={confirmVariant[tone]}
            className="px-4"
            disabled={pending || confirmDisabled}
            onClick={() => void handleConfirm()}
          >
            {pending && <Loader2 aria-hidden="true" className="animate-spin" />}
            {pending ? (pendingLabel ?? `${confirmLabel}…`) : confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default ConfirmDialog;
