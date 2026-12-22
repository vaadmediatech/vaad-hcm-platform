import ConfirmDialog from "@/components/common/ConfirmDialog";
import { useLogout } from "@/hooks/useLogout";
import { LogOut } from "lucide-react";

interface SignOutDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/* Asks before signing out, and shows progress while the server ends the session. */
const SignOutDialog = ({ open, onOpenChange }: SignOutDialogProps) => {
  const signOut = useLogout();

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      tone="warning"
      icon={<LogOut />}
      title="Sign out?"
      description="You'll be signed out on this device. Anything you haven't saved on this page will be lost."
      confirmLabel="Sign out"
      pendingLabel="Signing out…"
      cancelLabel="Stay signed in"
      onConfirm={signOut}
    />
  );
};

export default SignOutDialog;
