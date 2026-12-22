import ErrorState from "@/components/common/ErrorState";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { readAuthError } from "@/features/auth/utils/authErrors";
import SettingsPageTitle from "@/features/settings/components/settings/SettingsPageTitle";
import SettingsSection from "@/features/settings/components/settings/SettingsSection";
import { useIntegrationStatus, useSendTestEmail } from "@/features/settings/hooks/useSettingsData";
import { cn } from "@/lib/utils";
import { CalendarClock, CheckCircle2, CircleDashed, Cloud, Globe, Loader2, Mail, MessageSquare, Send, Users } from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";

const StatusPill = ({ on, onLabel = "Connected", offLabel = "Not set up" }: { on: boolean; onLabel?: string; offLabel?: string }) => (
  <span
    className={cn(
      "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
      on ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-amber-200 bg-amber-50 text-amber-700"
    )}
  >
    {on ? <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" /> : <CircleDashed aria-hidden="true" className="h-3.5 w-3.5" />}
    {on ? onLabel : offLabel}
  </span>
);

const Detail = ({ label, value }: { label: string; value: ReactNode }) => (
  <div className="min-w-0">
    <dt className="text-xs text-slate-500">{label}</dt>
    <dd className="mt-0.5 truncate text-sm font-medium text-slate-800">{value || <span className="font-normal text-slate-400">—</span>}</dd>
  </div>
);

const ServiceCard = ({
  icon,
  name,
  purpose,
  status,
  children,
  action,
}: {
  icon: ReactNode;
  name: string;
  purpose: string;
  status: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
}) => (
  <div className="rounded-xl border border-slate-200 p-4">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">{icon}</span>
        <div>
          <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900">
            {name} {status}
          </p>
          <p className="mt-0.5 text-sm text-slate-500">{purpose}</p>
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
    {children && <dl className="mt-4 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-3">{children}</dl>}
  </div>
);

const COMING_SOON = [
  { name: "Slack", purpose: "Send leave approvals and HR announcements to Slack channels.", icon: MessageSquare },
  { name: "Google Workspace", purpose: "Sign in with Google and sync staff from your directory.", icon: Users },
  { name: "Google Calendar", purpose: "Put approved leave on team calendars automatically.", icon: CalendarClock },
];

const IntegrationsSettings = () => {
  const { data: status, isPending, isError, refetch } = useIntegrationStatus();
  const testEmail = useSendTestEmail();

  const sendTest = async () => {
    try {
      const result = await testEmail.mutateAsync();
      toast.success("Test email sent", { description: `Check ${result.data.sentTo}. It can take a minute to arrive.` });
    } catch (error) {
      toast.error(readAuthError(error, "Couldn't send the test email.").message);
    }
  };

  return (
    <div className="auth-enter space-y-6">
      <SettingsPageTitle
        title="Integrations"
        description="The services VAAD HCM relies on, and the apps you can connect. Only admins and HR see this page."
      />

      {isPending ? (
        <Skeleton className="h-[26rem] w-full rounded-2xl" aria-label="Loading integrations" />
      ) : isError || !status ? (
        <ErrorState title="Couldn't load the integration status" onRetry={() => void refetch()} />
      ) : (
        <SettingsSection
          id="services"
          title="Core services"
          description="Set up on the server. Ask your developer to change these."
          bodyClassName="space-y-3 py-5"
        >
          <ServiceCard
            icon={<Mail aria-hidden="true" className="h-5 w-5" />}
            name="Email delivery"
            purpose="Password reset links, security alerts and notification emails."
            status={<StatusPill on={status.email.configured} />}
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!status.email.configured || testEmail.isPending}
                onClick={() => void sendTest()}
              >
                {testEmail.isPending ? <Loader2 aria-hidden="true" className="animate-spin" /> : <Send aria-hidden="true" />}
                {testEmail.isPending ? "Sending…" : "Send test email"}
              </Button>
            }
          >
            <Detail label="Provider" value={status.email.provider} />
            <Detail label="Sender name" value={status.email.fromName} />
            <Detail label="Sender address" value={status.email.fromAddress} />
          </ServiceCard>

          <ServiceCard
            icon={<Cloud aria-hidden="true" className="h-5 w-5" />}
            name="File storage"
            purpose="Employee documents, profile photos, logos and payslips. Files are private."
            status={<StatusPill on={status.storage.configured} />}
          >
            <Detail label="Provider" value={status.storage.provider} />
            <Detail label="Bucket" value={status.storage.bucket} />
            <Detail label="Access" value="Private, time-limited links" />
          </ServiceCard>

          <ServiceCard
            icon={<CalendarClock aria-hidden="true" className="h-5 w-5" />}
            name="Scheduled jobs"
            purpose="Daily reminders: expiring documents, contract end dates, onboarding and leave balances."
            status={<StatusPill on={status.scheduledJobs.enabled} onLabel="Running" offLabel="Turned off" />}
          />

          <ServiceCard
            icon={<Globe aria-hidden="true" className="h-5 w-5" />}
            name="App address"
            purpose="Used for the links in emails. It must be the address people open the app at."
            status={null}
          >
            <Detail label="Address" value={status.appUrl} />
          </ServiceCard>
        </SettingsSection>
      )}

      <SettingsSection id="apps" title="Connected apps" description="Coming in future updates." bodyClassName="grid gap-3 py-5 sm:grid-cols-3">
        {COMING_SOON.map(({ name, purpose, icon: Icon }) => (
          <div key={name} className="flex flex-col rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-4">
            <div className="flex items-center justify-between">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-slate-500 ring-1 ring-slate-200">
                <Icon aria-hidden="true" className="h-4 w-4" />
              </span>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">Coming soon</span>
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-800">{name}</p>
            <p className="mt-1 text-xs text-slate-500">{purpose}</p>
          </div>
        ))}
      </SettingsSection>
    </div>
  );
};

export default IntegrationsSettings;
