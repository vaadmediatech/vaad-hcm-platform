import { cn } from "@/lib/utils";
import { NavLink } from "react-router-dom";
import type { NavItem } from "./sidebar.data";

interface SidebarItemProps {
  item: NavItem;
  collapsed: boolean;
  onItemClick: () => void;
}

/*
 * Active state is carried by three cues, not colour alone: a filled
 * background, a left accent bar and a heavier label. NavLink also sets
 * aria-current="page" on the active link.
 */
const SidebarItem = ({ item, collapsed, onItemClick }: SidebarItemProps) => {
  const Icon = item.icon;

  return (
    <NavLink
      to={item.href}
      onClick={onItemClick}
      title={collapsed ? item.title : undefined}
      className={({ isActive }) =>
        cn(
          "group relative flex h-9 items-center gap-3 rounded-md px-3 text-sm transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-secondary",
          collapsed && "lg:justify-center lg:px-0",
          isActive
            ? "bg-white/10 font-medium text-white"
            : "text-slate-300 hover:bg-white/5 hover:text-white"
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <span
              aria-hidden="true"
              className="absolute inset-y-1.5 left-0 w-0.75 rounded-r-full bg-primary"
            />
          )}

          <Icon
            aria-hidden="true"
            className={cn(
              "h-4.5 w-4.5 shrink-0",
              isActive ? "text-sky-300" : "text-slate-400 group-hover:text-slate-200"
            )}
          />

          <span className={cn("truncate", collapsed && "lg:sr-only")}>
            {item.title}
          </span>
        </>
      )}
    </NavLink>
  );
};

export default SidebarItem;
