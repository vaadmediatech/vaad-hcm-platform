import { useScrollOverflow } from "@/hooks/useScrollOverflow";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/store/ui.store";
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import SideBarFooter from "./SideBarFooter";
import SideBarHeader from "./SideBarHeader";
import SideBarMenu from "./SideBarMenu";
import { SIDEBAR_ID } from "./sidebar.data";

interface SideBarProps {
  sidebarOpen: boolean;
  setSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

/*
 * Layout: header and footer are pinned; only the navigation scrolls.
 * When the list is taller than the screen, a soft fade at the clipped edge
 * and a thin visible scrollbar show there is more. Nothing overlays the links.
 *
 * Below lg the sidebar is an off-canvas drawer (always full width).
 * From lg up it is static and can collapse to an icon rail; that choice is
 * persisted in ui.store. Children receive `collapsed` and hide their text
 * with `lg:` classes only, so the mobile drawer is never collapsed.
 */
const SideBar = ({ sidebarOpen, setSidebarOpen }: SideBarProps) => {
  const collapsed = useUIStore((state) => state.sidebarCollapsed);
  const { pathname } = useLocation();
  const { ref: scrollRef, above, below } = useScrollOverflow<HTMLDivElement>();

  const closeSidebar = () => setSidebarOpen(false);

  // Keep the current page's link in view after navigation or a direct URL load.
  useEffect(() => {
    const active = scrollRef.current?.querySelector<HTMLElement>('[aria-current="page"]');
    active?.scrollIntoView({ block: "nearest" });
  }, [pathname, collapsed, scrollRef]);

  return (
    <aside
      id={SIDEBAR_ID}
      className={cn(
        "fixed inset-y-0 left-0 z-50 flex h-screen w-64 shrink-0 flex-col bg-secondary text-white",
        "transition-[transform,width] duration-200 ease-out motion-reduce:transition-none",
        "lg:static lg:translate-x-0",
        sidebarOpen ? "translate-x-0 shadow-2xl lg:shadow-none" : "-translate-x-full",
        collapsed ? "lg:w-18" : "lg:w-64"
      )}
    >
      <SideBarHeader collapsed={collapsed} onClose={closeSidebar} />

      <div className="relative min-h-0 flex-1">
        <div ref={scrollRef} className="sidebar-scroll h-full overflow-y-auto overscroll-contain">
          <SideBarMenu collapsed={collapsed} onItemClick={closeSidebar} />
        </div>

        {/* Edge fades: shown only on a side that has hidden links */}
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-x-0 top-0 h-6 bg-linear-to-b from-secondary to-transparent transition-opacity duration-150",
            above ? "opacity-100" : "opacity-0"
          )}
        />
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-linear-to-t from-secondary to-transparent transition-opacity duration-150",
            below ? "opacity-100" : "opacity-0"
          )}
        />
      </div>

      <SideBarFooter collapsed={collapsed} />
    </aside>
  );
};

export default SideBar;
