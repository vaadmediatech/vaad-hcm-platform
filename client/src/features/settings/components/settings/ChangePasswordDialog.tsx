import PasswordChecklist from "@/components/auth/PasswordChecklist";
import PasswordInput from "@/components/auth/PasswordInput";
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
import { useChangePassword } from "@/features/auth/hooks/useChangePassword";
import { useRefreshSessions } from "@/features/auth/hooks/useSessions";
import { newPasswordSchema } from "@/features/auth/validations/password.schema";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { KeyRound, Loader2 } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { settingsKeys } from "../../hooks/useSettingsData";
import { applyServerErrors } from "../../utils/formErrors";

const schema = z
  .object({
    current_password: z.string().min(1, "Enter your current password."),
    new_password: newPasswordSchema,
    confirm_password: z.string().min(1, "Confirm your new password."),
  })
  .refine((data) => data.new_password === data.confirm_password, {
    message: "The passwords don't match.",
    path: ["confirm_password"],
  })
  .refine((data) => data.new_password !== data.current_password, {
    message: "Choose a password different from your current one.",
    path: ["new_password"],
  });

type Form = z.infer<typeof schema>;
const FIELDS = ["current_password", "new_password", "confirm_password"] as const;
const EMPTY: Form = { current_password: "", new_password: "", confirm_password: "" };

interface ChangePasswordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/* Change password: current + new (with live rules) + confirm. Other devices are signed out. */
const ChangePasswordDialog = ({ open, onOpenChange }: ChangePasswordDialogProps) => {
  const { mutateAsync, isPending } = useChangePassword();
  const refreshSessions = useRefreshSessions();
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    formState: { errors },
  } = useForm<Form>({ resolver: zodResolver(schema), defaultValues: EMPTY });
  const newPassword = useWatch({ control, name: "new_password" });

  const close = (next: boolean) => {
    if (isPending) return;
    if (!next) reset(EMPTY);
    onOpenChange(next);
  };

  const onSubmit = handleSubmit(async (values) => {
    try {
      const response = await mutateAsync(values);
      const signedOut = response.detail?.signedOutSessions ?? 0;
      toast.success("Password changed", {
        description:
          signedOut > 0
            ? `${signedOut} other ${signedOut === 1 ? "device was" : "devices were"} signed out. You're still signed in here.`
            : "You're still signed in on this device.",
      });
      void refreshSessions();
      void queryClient.invalidateQueries({ queryKey: settingsKeys.security });
      reset(EMPTY);
      onOpenChange(false);
    } catch (error) {
      toast.error(applyServerErrors(error, setError, FIELDS, "Couldn't change your password. Please try again."));
    }
  });

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent size="md">
        <DialogHeader icon={<KeyRound />}>
          <DialogTitle>Change password</DialogTitle>
          <DialogDescription>Your other devices will be signed out. You stay signed in here.</DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
          <DialogBody className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="current_password">Current password</Label>
              <PasswordInput
                id="current_password"
                {...register("current_password")}
                autoComplete="current-password"
                autoFocus
                aria-invalid={Boolean(errors.current_password)}
                className="h-10"
              />
              {errors.current_password && <p className="text-xs text-destructive">{errors.current_password.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="new_password">New password</Label>
              <PasswordInput
                id="new_password"
                {...register("new_password")}
                autoComplete="new-password"
                aria-invalid={Boolean(errors.new_password)}
                aria-describedby="change-password-rules"
                className="h-10"
              />
              <PasswordChecklist id="change-password-rules" value={newPassword} />
              {errors.new_password && <p className="text-xs text-destructive">{errors.new_password.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirm_password">Confirm new password</Label>
              <PasswordInput
                id="confirm_password"
                {...register("confirm_password")}
                autoComplete="new-password"
                aria-invalid={Boolean(errors.confirm_password)}
                className="h-10"
              />
              {errors.confirm_password && <p className="text-xs text-destructive">{errors.confirm_password.message}</p>}
            </div>
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => close(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending} className="min-w-36">
              {isPending && <Loader2 aria-hidden="true" className="animate-spin" />}
              {isPending ? "Changing…" : "Change password"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default ChangePasswordDialog;
