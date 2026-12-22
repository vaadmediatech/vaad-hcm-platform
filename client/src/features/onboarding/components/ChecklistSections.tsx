import type { ReactNode } from "react";
import type { ChecklistItem, OnboardingSection } from "../types/onboarding.types";
import { SECTION_META, SECTION_ORDER } from "../utils/onboardingDisplay";

interface ChecklistSectionsProps {
  items: ChecklistItem[];
  renderItem: (item: ChecklistItem, index: number) => ReactNode;
  compact?: boolean;
  /** Show item counts instead of done counts (library browsing). */
  untracked?: boolean;
}

/* Groups checklist items by section, each in its own card with a done count. */
const ChecklistSections = ({ items, renderItem, compact, untracked }: ChecklistSectionsProps) => {
  const groups = SECTION_ORDER.map((section) => ({
    section,
    items: items.filter((item) => item.material.section === section),
  })).filter((group) => group.items.length > 0);

  // Step numbers run across the whole checklist.
  let step = 0;

  return (
    <div className={compact ? "space-y-4" : "space-y-5"}>
      {groups.map(({ section, items: sectionItems }) => {
        const meta = SECTION_META[section as OnboardingSection];
        const Icon = meta.icon;
        const done = sectionItems.filter((item) => item.status === "completed" || item.status === "signed").length;

        return (
          <section key={section} aria-labelledby={`section-${section}`} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <header className="flex items-center gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary" aria-hidden="true">
                <Icon className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <h3 id={`section-${section}`} className="text-sm font-semibold text-foreground">{meta.label}</h3>
                {!compact && <p className="text-xs text-slate-500">{meta.description}</p>}
              </div>
              <span className="text-xs font-medium tabular-nums text-slate-500">
                {untracked ? `${sectionItems.length} ${sectionItems.length === 1 ? "item" : "items"}` : `${done} of ${sectionItems.length} done`}
              </span>
            </header>
            <ol className="divide-y divide-slate-100">{sectionItems.map((item) => renderItem(item, step++))}</ol>
          </section>
        );
      })}
    </div>
  );
};

export default ChecklistSections;
