import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import ActiveSessions from "@/features/auth/components/ActiveSessions";
import ChangePasswordDialog from "@/features/settings/components/settings/ChangePasswordDialog";
import SettingsPageTitle from "@/features/settings/components/settings/SettingsPageTitle";
import SettingsRow from "@/features/settings/components/settings/SettingsRow";
import SettingsSection from "@/features/settings/components/settings/SettingsSection";
import { useSecurityOverview } from "@/features/settings/hooks/useSettingsData";
import { cn } from "@/lib/utils";
import { differenceInDays, format, formatDistanceToNow } from "date-fns";
import { KeyRound, Laptop, Lock, ShieldCheck, Smartphone, type LucideIcon } from "lucide-react";
import { useState, type ReactNode } from "react";

/** After this long without a change, suggest a new password. */
const STALE_PASSWORD_DAYS = 180;

const StatCard = ({
  icon: Icon,
  label,
  value,
  hint,
  tone = "neutral",
}: {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  hint: ReactNode;
  tone?: "good" | "warn" | "neutral";
}) => (
  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
    <div className="flex items-center gap-2">
      <span
        className={cn(
          "flex h-8 w-8 items-center justify-center rounded-lg",
          tone === "good" && "bg-emerald-50 text-emerald-600",
          tone === "warn" && "bg-amber-50 text-amber-600",
          tone === "neutral" && "bg-slate-100 text-slate-500"
        )}
      >
        <Icon aria-hidden="true" className="h-4 w-4" />
      </span>
      <p className="text-xs font-medium text-slate-500">{label}</p>
    </div>
    <p className="mt-3 text-lg font-semibold text-slate-900">{value}</p>
    <p className="mt-0.5 text-xs text-slate-500">{hint}</p>
  </div>
);

const SecuritySettings = () => {
  const [changeOpen, setChangeOpen] = useState(false);
  const { data: overview, isPending } = useSecurityOverview();

  const changedAt = overview?.passwordChangedAt ? new Date(overview.passwordChangedAt) : null;
  const passwordAge = changedAt
    ? differenceInDays(new Date(), changedAt)
    : overview
      ? differenceInDays(new Date(), new Date(overview.accountCreatedAt))
      : 0;
  const stale = passwordAge >= STALE_PASSWORD_DAYS;

  return (
    <div className="auth-enter space-y-6">
      <SettingsPageTitle title="Security" description="Keep your account safe: your password and the devices signed in to it." />

      {/* At a glance */}
      {isPending || !overview ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <Skeleton className="h-32 rounded-2xl" />
          <Skeleton className="h-32 rounded-2xl" />
          <Skeleton className="h-32 rounded-2xl" />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            icon={KeyRound}
            label="Password"
            tone={stale ? "warn" : "good"}
            value={changedAt ? `Changed ${formatDistanceToNow(changedAt, { addSuffix: true })}` : "Never changed"}
            hint={
              stale
                ? "It's been a while. Consider choosing a new one."
                : changedAt
                  ? format(changedAt, "d MMM yyyy")
                  : "Still the password you were given."
            }
          />
          <StatCard
            icon={overview.activeSessions > 1 ? Smartphone : Laptop}
            label="Signed-in devices"
            tone="neutral"
            value={overview.activeSessions === 1 ? "1 device" : `${overview.activeSessions} devices`}
            hint="Review them below."
          />
          <StatCard
            icon={ShieldCheck}
            label="Two-step verification"
            tone="neutral"
            value="Not available yet"
            hint="Coming in a future update."
          />
        </div>
      )}

      <SettingsSection id="sign-in" title="Signing in" description="How you get into your account.">
        <SettingsRow label="Sign-in email" description="Ask HR if this needs to change.">
          <div className="flex h-10 items-center gap-2 text-sm text-slate-800">
            <Lock aria-hidden="true" className="h-3.5 w-3.5 text-slate-400" />
            {overview?.signInEmail ?? <Skeleton className="h-4 w-48" />}
          </div>
        </SettingsRow>

        <SettingsRow
          label="Password"
          description="Use 8 or more characters with a letter and a number. Changing it signs out your other devices."
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-500">
              {changedAt ? `Last changed ${format(changedAt, "d MMM yyyy")}` : "Not changed since your account was created"}
            </p>
            <Button type="button" variant={stale ? "default" : "outline"} onClick={() => setChangeOpen(true)}>
              <KeyRound aria-hidden="true" /> Change password
            </Button>
          </div>
        </SettingsRow>

        <SettingsRow label="Two-step verification" description="A code from your phone as well as your password.">
          <div className="flex h-10 items-center">
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500">Coming soon</span>
          </div>
        </SettingsRow>
      </SettingsSection>

      <ActiveSessions />

      <ChangePasswordDialog open={changeOpen} onOpenChange={setChangeOpen} />
    </div>
  );
};

export default SecuritySettings;
