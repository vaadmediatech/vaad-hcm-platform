import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth.store";
import { NavLink } from "react-router-dom";
import { settingsNavGroups } from "./settingsNav";

const isProfile = (to: string) => to === "/settings";

/* Settings navigation: grouped list on large screens, scrollable tabs on small ones. */
const SettingsSidebar = () => {
  const role = useAuthStore((state) => state.user?.role);
  const groups = settingsNavGroups
    .map((group) => ({ ...group, items: group.items.filter((item) => !item.roles || (role && item.roles.includes(role))) }))
    .filter((group) => group.items.length > 0);

  return (
    <nav aria-label="Settings">
      {/* Small screens: one scrollable row */}
      <div className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 lg:hidden">
        {groups.flatMap((group) => group.items).map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={isProfile(item.to)}
            className={({ isActive }) =>
              cn(
                "flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "border-primary/20 bg-primary/10 text-primary"
                  : "border-slate-200 bg-white text-slate-600 hover:text-slate-900"
              )
            }
          >
            <item.icon aria-hidden="true" className="h-4 w-4" />
            {item.label}
          </NavLink>
        ))}
      </div>

      {/* Large screens: grouped list */}
      <div className="hidden space-y-6 lg:block">
        {groups.map((group) => (
          <div key={group.label}>
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{group.label}</p>
            <ul className="space-y-0.5">
              {group.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={isProfile(item.to)}
                    className={({ isActive }) =>
                      cn(
                        "group relative flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors",
                        isActive ? "bg-white shadow-[0_1px_3px_rgba(15,23,42,0.08)] ring-1 ring-slate-200" : "hover:bg-slate-100/80"
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && <span aria-hidden="true" className="absolute top-3 bottom-3 left-0 w-0.5 rounded-full bg-primary" />}
                        <span
                          className={cn(
                            "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors",
                            isActive ? "bg-primary/10 text-primary" : "bg-slate-100 text-slate-500 group-hover:text-slate-700"
                          )}
                        >
                          <item.icon aria-hidden="true" className="h-4 w-4" />
                        </span>
                        <span className="min-w-0">
                          <span className={cn("block text-sm font-medium", isActive ? "text-slate-900" : "text-slate-700")}>
                            {item.label}
                          </span>
                          <span className="block text-xs text-slate-500">{item.description}</span>
                        </span>
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  );
};

export default SettingsSidebar;
