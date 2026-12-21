import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth.store";
import { useUIStore } from "@/store/ui.store";
import { ChevronDown } from "lucide-react";
import { useLocation } from "react-router-dom";
import SideBarItem from "./SideBarItem";
import { sidebarNavigation, type NavSection } from "./sidebar.data";

interface SideBarMenuProps {
  collapsed: boolean;
  onItemClick: () => void;
}

const isActivePath = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

const SidebarMenu = ({ collapsed, onItemClick }: SideBarMenuProps) => {
  const role = useAuthStore((state) => state.user?.role) ?? "employee";
  const folded = useUIStore((state) => state.foldedNavSections);
  const toggleSection = useUIStore((state) => state.toggleNavSection);
  const { pathname } = useLocation();

  const sections = sidebarNavigation[role];

  return (
    <nav aria-label="Main navigation" className="space-y-3 px-3 pt-3 pb-4">
      {sections.map((section, index) => (
        <MenuSection
          key={section.label ?? `section-${index}`}
          section={section}
          collapsed={collapsed}
          // The section holding the current page never folds, so the active link stays visible.
          containsActive={section.items.some((item) => isActivePath(pathname, item.href))}
          folded={Boolean(section.label && folded.includes(section.label))}
          onToggle={() => section.label && toggleSection(section.label)}
          onItemClick={onItemClick}
        />
      ))}
    </nav>
  );
};

interface MenuSectionProps {
  section: NavSection;
  collapsed: boolean;
  containsActive: boolean;
  folded: boolean;
  onToggle: () => void;
  onItemClick: () => void;
}

const MenuSection = ({
  section,
  collapsed,
  containsActive,
  folded,
  onToggle,
  onItemClick,
}: MenuSectionProps) => {
  const listId = section.label
    ? `nav-${section.label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`
    : undefined;

  // In the icon rail every icon stays visible; folding applies to the full sidebar only.
  const open = !folded || containsActive;

  return (
    <div>
      {section.label && (
        <>
          <button
            type="button"
            onClick={onToggle}
            disabled={containsActive}
            aria-expanded={open}
            aria-controls={listId}
            className={cn(
              "group mb-0.5 flex h-6 w-full items-center justify-between rounded-md px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 transition-colors",
              "hover:text-slate-200 disabled:cursor-default disabled:hover:text-slate-400",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
              collapsed && "lg:hidden"
            )}
          >
            <span>{section.label}</span>
            {!containsActive && (
              <ChevronDown
                aria-hidden="true"
                className={cn(
                  "h-3.5 w-3.5 opacity-0 transition-[transform,opacity] group-hover:opacity-100 group-focus-visible:opacity-100",
                  !open && "-rotate-90 opacity-100"
                )}
              />
            )}
          </button>

          {collapsed && (
            <div aria-hidden="true" className="mx-3 mb-2 hidden border-t border-white/10 lg:block" />
          )}
        </>
      )}

      <ul
        id={listId}
        className={cn("space-y-0.5", !open && "hidden", !open && collapsed && "lg:block")}
      >
        {section.items.map((item) => (
          <li key={item.href}>
            <SideBarItem item={item} collapsed={collapsed} onItemClick={onItemClick} />
          </li>
        ))}
      </ul>
    </div>
  );
};

export default SidebarMenu;
