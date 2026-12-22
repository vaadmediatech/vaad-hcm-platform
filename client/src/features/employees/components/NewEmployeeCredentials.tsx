import CopyButton from "@/components/common/CopyButton";
import { Button } from "@/components/ui/button";
import { DialogBody, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Eye, EyeOff, KeyRound, ShieldAlert } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

export interface CreatedEmployee {
  id: string;
  name: string;
  email: string;
  temporaryPassword?: string;
}

interface NewEmployeeCredentialsProps {
  employee: CreatedEmployee;
  onDone: () => void;
  onAddAnother: () => void;
}

/* Shown once after an employee is created: their sign-in email and one-off password. */
const NewEmployeeCredentials = ({ employee, onDone, onAddAnother }: NewEmployeeCredentialsProps) => {
  const [revealed, setRevealed] = useState(false);
  const password = employee.temporaryPassword;

  return (
    <>
      <DialogHeader icon={<KeyRound />} tone="success">
        <DialogTitle>{employee.name} has been added</DialogTitle>
        <DialogDescription>
          Share these sign-in details with them privately. The password is shown only this once.
        </DialogDescription>
      </DialogHeader>

      <DialogBody className="space-y-4">
        <dl className="divide-y divide-border-light rounded-xl border border-border-light">
          <div className="flex items-center gap-3 px-4 py-3">
            <dt className="w-32 shrink-0 text-xs font-medium text-muted">Sign-in email</dt>
            <dd className="min-w-0 flex-1 truncate text-sm text-foreground">{employee.email}</dd>
            <CopyButton value={employee.email} label="email" />
          </div>

          {password ? (
            <div className="flex items-center gap-3 px-4 py-3">
              <dt className="w-32 shrink-0 text-xs font-medium text-muted">Temporary password</dt>
              <dd className="min-w-0 flex-1 font-mono text-sm tracking-wide text-foreground">
                {revealed ? password : "•".repeat(password.length)}
              </dd>
              <button
                type="button"
                onClick={() => setRevealed((value) => !value)}
                aria-label={revealed ? "Hide password" : "Show password"}
                title={revealed ? "Hide password" : "Show password"}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-light transition-colors hover:bg-slate-100 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {revealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
              <CopyButton value={password} label="password" />
            </div>
          ) : null}
        </dl>

        <p className="flex gap-2 rounded-xl bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {password
            ? "Ask them to change it after signing in, under Settings → Security."
            : "No password came back from the server, so they can't sign in yet. Contact an admin."}
        </p>
      </DialogBody>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onAddAnother}>
          Add another
        </Button>
        <Button asChild>
          <Link to={`/employees/${employee.id}`} onClick={onDone}>
            Open profile
          </Link>
        </Button>
      </DialogFooter>
    </>
  );
};

export default NewEmployeeCredentials;
