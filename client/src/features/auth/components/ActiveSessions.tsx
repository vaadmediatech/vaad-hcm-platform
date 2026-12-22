import ConfirmDialog from "@/components/common/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDistanceToNow, format } from "date-fns";
import { LogOut, Monitor, ShieldCheck, Smartphone } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useMySessions, useRevokeOtherSessions, useRevokeSession } from "../hooks/useSessions";
import type { AuthSession } from "../types/auth.types";
import { readAuthError } from "../utils/authErrors";
import SettingsSection from "@/features/settings/components/settings/SettingsSection";

const lastActive = (session: AuthSession) =>
  session.current ? "Active now" : `Active ${formatDistanceToNow(new Date(session.lastSeenAt), { addSuffix: true })}`;

/* Settings → Security: every device signed in to this account, with sign-out per device. */
const ActiveSessions = () => {
  const { data: sessions, isPending, isError, refetch } = useMySessions();
  const revokeOne = useRevokeSession();
  const revokeOthers = useRevokeOtherSessions();
  const [pendingSession, setPendingSession] = useState<AuthSession | null>(null);
  const [confirmOthers, setConfirmOthers] = useState(false);

  const others = sessions?.filter((s) => !s.current) ?? [];

  const signOutOne = async () => {
    if (!pendingSession) return;
    try {
      await revokeOne.mutateAsync(pendingSession.id);
      toast.success(`Signed out ${pendingSession.browser} on ${pendingSession.os}`);
    } catch (error) {
      toast.error(readAuthError(error, "Couldn't sign that device out. Please try again.").message);
      throw error;
    }
  };

  const signOutOthers = async () => {
    try {
      const { signedOut } = await revokeOthers.mutateAsync();
      toast.success(
        signedOut === 1 ? "Signed out 1 other device" : `Signed out ${signedOut} other devices`
      );
    } catch (error) {
      toast.error(readAuthError(error, "Couldn't sign the other devices out. Please try again.").message);
      throw error;
    }
  };

  return (
    <SettingsSection
      id="devices"
      title="Where you're signed in"
      description="Sign out any device you don't recognise or no longer use."
      action={
        others.length > 0 ? (
          <Button variant="outline" size="sm" onClick={() => setConfirmOthers(true)}>
            <LogOut aria-hidden="true" /> Sign out other devices
          </Button>
        ) : undefined
      }
    >
      <div className="py-2">
        {isPending ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading devices">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : isError ? (
          <div className="flex items-center justify-between rounded-lg border border-dashed border-gray-200 p-4 text-sm text-gray-500">
            Couldn't load your devices.
            <Button variant="ghost" size="sm" onClick={() => void refetch()}>
              Try again
            </Button>
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {sessions.map((session) => {
              const DeviceIcon = session.mobile ? Smartphone : Monitor;
              return (
                <li key={session.id} className="flex items-center gap-4 py-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                    <DeviceIcon aria-hidden="true" className="h-5 w-5" />
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-gray-900">
                      {session.browser} on {session.os}
                      {session.current && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                          <ShieldCheck aria-hidden="true" className="h-3 w-3" /> This device
                        </span>
                      )}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-gray-500">
                      {lastActive(session)}
                      {session.ipAddress ? ` · ${session.ipAddress}` : ""}
                      {` · Signed in ${format(new Date(session.createdAt), "d MMM yyyy, HH:mm")}`}
                    </p>
                  </div>

                  {!session.current && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="shrink-0 text-destructive hover:bg-red-50 hover:text-destructive"
                      onClick={() => setPendingSession(session)}
                    >
                      Sign out
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {sessions && others.length === 0 && (
          <p className="mt-1 text-xs text-gray-500">You're only signed in on this device.</p>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingSession)}
        onOpenChange={(open) => !open && setPendingSession(null)}
        tone="warning"
        icon={<LogOut />}
        title="Sign out this device?"
        description={
          pendingSession
            ? `${pendingSession.browser} on ${pendingSession.os} will be signed out on its next action.`
            : undefined
        }
        confirmLabel="Sign out device"
        pendingLabel="Signing out…"
        onConfirm={signOutOne}
      />

      <ConfirmDialog
        open={confirmOthers}
        onOpenChange={setConfirmOthers}
        tone="warning"
        icon={<LogOut />}
        title="Sign out every other device?"
        description={`${others.length} other ${others.length === 1 ? "device" : "devices"} will be signed out. You'll stay signed in here.`}
        confirmLabel="Sign out others"
        pendingLabel="Signing out…"
        onConfirm={signOutOthers}
      />
    </SettingsSection>
  );
};

export default ActiveSessions;
