import ErrorState from "@/components/common/ErrorState";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { NOTIFICATION_TYPE_META } from "@/features/notifications/constants/notificationTypes";
import type { NotificationType } from "@/features/notifications/types/notifications.types";
import SettingsPageTitle from "@/features/settings/components/settings/SettingsPageTitle";
import SettingsRow from "@/features/settings/components/settings/SettingsRow";
import SettingsSection from "@/features/settings/components/settings/SettingsSection";
import UnsavedChangesBar from "@/features/settings/components/settings/UnsavedChangesBar";
import {
  useNotificationPreferences,
  useSaveNotificationPreferences,
} from "@/features/settings/hooks/useSettingsData";
import type { NotificationPreference } from "@/features/settings/types/settings.types";
import { readAuthError } from "@/features/auth/utils/authErrors";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth.store";
import { useDevicePreferences } from "@/store/preferences.store";
import { Lock, Mail, MonitorSmartphone, RotateCcw, Volume2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const DESCRIPTIONS: Partial<Record<NotificationType, string>> = {
  LEAVE: "Leave requests, approvals, declines and cancellations.",
  DOCUMENT: "Uploads, verification and documents about to expire.",
  PAYSLIP: "New payslips and payroll updates.",
  EMPLOYEE: "New hires and changes to employee records.",
  DEPARTMENT: "Department changes, managers and who joins or leaves.",
  ONBOARDING: "Onboarding started, reminders and completion.",
  SECURITY: "Password changes. Always on, to keep your account safe.",
};

type Choice = Pick<NotificationPreference, "inApp" | "email">;

const sameChoices = (a: Record<string, Choice>, b: Record<string, Choice>) =>
  Object.keys(a).every((key) => a[key].inApp === b[key]?.inApp && a[key].email === b[key]?.email);

const PreferencesTable = ({ saved }: { saved: NotificationPreference[] }) => {
  const email = useAuthStore((state) => state.user?.email);
  const { mutateAsync, isPending } = useSaveNotificationPreferences();

  const toMap = (list: NotificationPreference[]) =>
    Object.fromEntries(list.map((p) => [p.type, { inApp: p.inApp, email: p.email }])) as Record<string, Choice>;

  const [baseline, setBaseline] = useState(() => toMap(saved));
  const [draft, setDraft] = useState(() => toMap(saved));
  const dirty = !sameChoices(draft, baseline);
  const editable = saved.filter((p) => !p.locked);

  const set = (type: string, channel: keyof Choice, value: boolean) =>
    setDraft((current) => ({ ...current, [type]: { ...current[type], [channel]: value } }));

  const save = async () => {
    try {
      const result = await mutateAsync(editable.map((p) => ({ type: p.type, ...draft[p.type] })));
      const next = toMap(result);
      setBaseline(next);
      setDraft(next);
      toast.success("Notification settings saved");
    } catch (error) {
      toast.error(readAuthError(error, "Couldn't save your notification settings. Please try again.").message);
    }
  };

  const resetDefaults = () =>
    setDraft((current) =>
      Object.fromEntries(
        Object.entries(current).map(([type, value]) => [
          type,
          saved.find((p) => p.type === type)?.locked ? value : { inApp: true, email: true },
        ])
      )
    );

  const allEmailOn = editable.every((p) => draft[p.type]?.email);

  return (
    <>
      <SettingsSection
        id="categories"
        title="What you're notified about"
        description="Choose, for each kind of update, whether it shows in the app and whether we also email you."
        action={
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => editable.forEach((p) => set(p.type, "email", !allEmailOn))}
            >
              <Mail aria-hidden="true" /> {allEmailOn ? "Turn off all email" : "Email me everything"}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={resetDefaults}>
              <RotateCcw aria-hidden="true" /> Defaults
            </Button>
          </>
        }
        bodyClassName="px-0 py-0 sm:px-0"
        footer={
          <span className="flex items-center gap-2">
            <Mail aria-hidden="true" className="h-4 w-4 text-slate-400" />
            Emails go to <span className="font-medium text-slate-700">{email}</span>
          </span>
        }
      >
        <table className="w-full text-left">
          <caption className="sr-only">Notification settings by category</caption>
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium uppercase tracking-wide text-slate-500">
              <th scope="col" className="px-5 py-2.5 font-medium sm:px-6">Category</th>
              <th scope="col" className="w-24 px-3 py-2.5 text-center font-medium">In-app</th>
              <th scope="col" className="w-24 px-3 py-2.5 pr-5 text-center font-medium sm:pr-6">Email</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {saved.map((pref) => {
              const meta = NOTIFICATION_TYPE_META[pref.type];
              const choice = draft[pref.type];
              const Icon = meta.icon;
              return (
                <tr key={pref.type} className={cn("transition-colors", !pref.locked && "hover:bg-slate-50/60")}>
                  <th scope="row" className="px-5 py-4 font-normal sm:px-6">
                    <div className="flex items-start gap-3">
                      <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", meta.tile)}>
                        <Icon aria-hidden="true" className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 text-sm font-medium text-slate-900">
                          {meta.label}
                          {pref.locked && <Lock aria-label="Always on" className="h-3 w-3 text-slate-400" />}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">{DESCRIPTIONS[pref.type]}</p>
                      </div>
                    </div>
                  </th>
                  <td className="px-3 py-4 text-center">
                    <Switch
                      checked={choice.inApp}
                      disabled={pref.locked}
                      onCheckedChange={(on) => set(pref.type, "inApp", on)}
                      aria-label={`${meta.label}: show in the app`}
                    />
                  </td>
                  <td className="px-3 py-4 pr-5 text-center sm:pr-6">
                    <Switch
                      checked={choice.email}
                      disabled={pref.locked}
                      onCheckedChange={(on) => set(pref.type, "email", on)}
                      aria-label={`${meta.label}: also send an email`}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </SettingsSection>

      <UnsavedChangesBar
        visible={dirty}
        saving={isPending}
        onDiscard={() => setDraft(baseline)}
        onSave={() => void save()}
      />
    </>
  );
};

const DeviceSection = () => {
  const sound = useDevicePreferences((state) => state.notificationSound);
  const setSound = useDevicePreferences((state) => state.setNotificationSound);

  return (
    <SettingsSection
      id="this-device"
      title="On this device"
      description="These apply to this browser only and save straight away."
      action={<MonitorSmartphone aria-hidden="true" className="h-5 w-5 text-slate-300" />}
    >
      <SettingsRow
        label={
          <span className="flex items-center gap-2">
            <Volume2 aria-hidden="true" className="h-4 w-4 text-slate-400" /> Notification sound
          </span>
        }
        description="Play a short sound when a new notification arrives."
      >
        <div className="flex h-full items-center md:justify-end">
          <Switch
            checked={sound}
            onCheckedChange={(on) => {
              setSound(on);
              toast.success(on ? "Notification sound on" : "Notification sound off");
            }}
            aria-label="Notification sound"
          />
        </div>
      </SettingsRow>
    </SettingsSection>
  );
};

const NotificationSettings = () => {
  const { data, isPending, isError, refetch } = useNotificationPreferences();

  return (
    <div className="auth-enter space-y-6">
      <SettingsPageTitle
        title="Notifications"
        description="Stay on top of what matters to you, without the noise."
      />

      {isPending ? (
        <Skeleton className="h-[30rem] w-full rounded-2xl" aria-label="Loading notification settings" />
      ) : isError || !data ? (
        <ErrorState title="Couldn't load your notification settings" onRetry={() => void refetch()} />
      ) : (
        <PreferencesTable saved={data} />
      )}

      <DeviceSection />
    </div>
  );
};

export default NotificationSettings;
