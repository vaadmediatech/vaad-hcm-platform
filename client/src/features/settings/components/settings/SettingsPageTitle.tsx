import type { ReactNode } from "react";

/* Heading at the top of each settings page. */
const SettingsPageTitle = ({ title, description, action }: { title: string; description: string; action?: ReactNode }) => (
  <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
    <div>
      <h2 className="text-xl font-semibold tracking-tight text-slate-900">{title}</h2>
      <p className="mt-1 text-sm text-slate-500">{description}</p>
    </div>
    {action}
  </div>
);

export default SettingsPageTitle;
