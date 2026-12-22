import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { inputClass } from "@/features/employees/components/EditEmployeeModal/formStyles";
import { useAuthStore } from "@/store/auth.store";
import { Loader2, ScrollText } from "lucide-react";
import { useState, type FormEvent } from "react";
import type { OnboardingMaterial } from "../types/onboarding.types";

interface SignOffDialogProps {
  material: OnboardingMaterial;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (fullName: string) => Promise<unknown>;
  isPending: boolean;
  error: string | null;
}

/* "I have read and agree", signed by typing your full name. Mount only while open. */
const SignOffDialog = ({ material, open, onOpenChange, onConfirm, isPending, error }: SignOffDialogProps) => {
  const user = useAuthStore((state) => state.user);
  const expected = user ? `${user.first_name} ${user.last_name}` : "";
  const [agree, setAgree] = useState(false);
  const [fullName, setFullName] = useState("");

  const ready = agree && fullName.trim().length >= 2;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!ready || isPending) return;
    await onConfirm(fullName).catch(() => undefined);
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !isPending && onOpenChange(next)}>
      <DialogContent size="md">
        <DialogHeader icon={<ScrollText />}>
          <DialogTitle>Sign off: {material.title}</DialogTitle>
          <DialogDescription>
            Your sign-off is recorded with the date and time, and can't be undone.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <DialogBody className="space-y-4">
            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <Checkbox
                checked={agree}
                onCheckedChange={(value) => setAgree(value === true)}
                className="mt-0.5"
                aria-describedby="signoff-statement"
              />
              <span id="signoff-statement" className="text-sm leading-relaxed text-slate-700">
                I have read and understood <span className="font-medium text-foreground">{material.title}</span>, and I
                agree to follow it.
              </span>
            </label>

            <div className="space-y-1.5">
              <label htmlFor="signoff-name" className="text-[13px] font-medium text-slate-700">
                Type your full name to sign
              </label>
              <input
                id="signoff-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={expected || "Your full name"}
                autoComplete="name"
                className={`${inputClass} font-medium`}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "signoff-error" : "signoff-hint"}
              />
              {error ? (
                <p id="signoff-error" className="text-xs font-medium text-red-700">{error}</p>
              ) : (
                <p id="signoff-hint" className="text-xs text-slate-500">
                  As it appears on your profile{expected ? `: ${expected}` : ""}.
                </p>
              )}
            </div>
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={!ready || isPending}>
              {isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {isPending ? "Signing…" : "Sign off"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default SignOffDialog;
