import SettingsSidebar from "@/features/settings/components/settings/SettingsSidebar";
import { Outlet } from "react-router-dom";

const SettingsPage = () => (
  <div className="mx-auto w-full max-w-7xl">
    <header className="mb-6 border-b border-slate-200 pb-5">
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Settings</h1>
      <p className="mt-1 text-sm text-slate-500">Manage your account, how you're notified, and how your workspace is set up.</p>
    </header>

    <div className="flex flex-col gap-6 lg:flex-row lg:gap-10">
      <aside className="w-full shrink-0 lg:sticky lg:top-6 lg:w-64 lg:self-start">
        <SettingsSidebar />
      </aside>

      <main className="min-w-0 flex-1 pb-10">
        <Outlet />
      </main>
    </div>
  </div>
);

export default SettingsPage;
