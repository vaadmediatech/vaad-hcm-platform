import AssignmentSheet from "@/features/onboarding/components/AssignmentSheet";
import MyOnboarding from "@/features/onboarding/components/MyOnboarding";
import OnboardingLibrary from "@/features/onboarding/components/OnboardingLibrary";
import TeamProgress from "@/features/onboarding/components/TeamProgress";
import { useMyOnboarding } from "@/features/onboarding/hooks/useOnboarding";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth.store";
import { BookOpen, ListChecks, Users, type LucideIcon } from "lucide-react";
import { useSearchParams } from "react-router-dom";

type Tab = "mine" | "team" | "library";

const TAB_META: Record<Tab, { label: string; icon: LucideIcon }> = {
  mine: { label: "My onboarding", icon: ListChecks },
  team: { label: "Team progress", icon: Users },
  library: { label: "Library", icon: BookOpen },
};

/*
 * One page for everyone:
 * - employees see their own checklist
 * - managers also follow their direct reports
 * - admin/HR also follow everyone and manage the library
 */
const OnboardingPage = () => {
  const role = useAuthStore((state) => state.user?.role);
  const isStaff = role === "admin" || role === "hr";
  const canWatchTeam = isStaff || role === "manager";
  const [params, setParams] = useSearchParams();
  const { data: mine } = useMyOnboarding();

  const tabs: Tab[] = [
    // Staff without their own onboarding don't need an empty "mine" tab first.
    ...(!isStaff || mine ? (["mine"] as const) : []),
    ...(canWatchTeam ? (["team"] as const) : []),
    ...(isStaff ? (["library"] as const) : []),
  ];

  const requested = params.get("tab") as Tab | null;
  const fallback: Tab = mine && mine.status === "IN_PROGRESS" ? "mine" : canWatchTeam ? "team" : "mine";
  const activeTab: Tab = requested && tabs.includes(requested) ? requested : tabs.includes(fallback) ? fallback : tabs[0];
  const selectedEmployee = params.get("employee");

  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    setParams(next, { replace: true });
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">Onboarding</h1>
        <p className="text-sm text-slate-500">
          {isStaff
            ? "What new hires work through, and how far each person has got."
            : role === "manager"
              ? "Your own onboarding, and how your team is getting on."
              : "Everything you need to get started at VAAD, in order."}
        </p>
      </header>

      {tabs.length > 1 && (
        <div className="sticky top-0 z-20 -mx-1 border-b border-slate-200 bg-slate-50/90 px-1 backdrop-blur supports-[backdrop-filter]:bg-slate-50/75">
          <div role="tablist" aria-label="Onboarding sections" className="flex gap-6 overflow-x-auto">
            {tabs.map((tab) => {
              const { label, icon: Icon } = TAB_META[tab];
              const selected = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  id={`onboarding-tab-${tab}`}
                  aria-selected={selected}
                  aria-controls={`onboarding-panel-${tab}`}
                  onClick={() => update({ tab, employee: null })}
                  className={cn(
                    "relative flex h-12 shrink-0 items-center gap-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    "after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full",
                    selected ? "text-primary after:bg-primary" : "text-slate-500 after:bg-transparent hover:text-foreground"
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {label}
                  {tab === "mine" && mine && mine.status === "IN_PROGRESS" && (
                    <span className={cn("rounded-full px-1.5 text-[11px] font-semibold tabular-nums", selected ? "bg-primary/10 text-primary" : "bg-slate-200/70 text-slate-600")}>
                      {mine.percent}%
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div role={tabs.length > 1 ? "tabpanel" : undefined} id={`onboarding-panel-${activeTab}`} aria-labelledby={tabs.length > 1 ? `onboarding-tab-${activeTab}` : undefined}>
        {activeTab === "mine" && <MyOnboarding />}
        {activeTab === "team" && <TeamProgress canManage={isStaff} onSelect={(employeeId) => update({ employee: employeeId })} />}
        {activeTab === "library" && <OnboardingLibrary />}
      </div>

      {canWatchTeam && (
        <AssignmentSheet employeeId={activeTab === "team" ? selectedEmployee : null} canManage={isStaff} onClose={() => update({ employee: null })} />
      )}
    </div>
  );
};

export default OnboardingPage;
