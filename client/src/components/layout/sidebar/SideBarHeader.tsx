import logo from "@/assets/vaad_icon.jpeg";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/store/ui.store";
import { PanelLeftClose, PanelLeftOpen, XIcon } from "lucide-react";

interface SidebarHeaderProps {
  collapsed: boolean;
  onClose: () => void;
}

const iconButton =
  "flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

/*
 * Brand plus the sidebar's own controls:
 * - mobile drawer: close button
 * - desktop, expanded: collapse button
 * - desktop, icon rail: the logo itself expands the sidebar (icon shows on hover/focus)
 */
const SideBarHeader = ({ collapsed, onClose }: SidebarHeaderProps) => {
  const toggleCollapsed = useUIStore((state) => state.toggleSidebarCollapsed);

  return (
    <div
      className={cn(
        "flex h-16 shrink-0 items-center gap-3 border-b border-white/10 px-4",
        collapsed && "lg:justify-center lg:px-0"
      )}
    >
      {/* Logo; in the desktop rail it doubles as the expand button */}
      {collapsed ? (
        <>
          <img src={logo} alt="" className="h-9 w-9 shrink-0 rounded-lg object-cover lg:hidden" />
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label="Expand sidebar"
            aria-expanded={false}
            title="Expand sidebar"
            className="group relative hidden h-9 w-9 shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:block"
          >
            <img
              src={logo}
              alt=""
              className="h-9 w-9 rounded-lg object-cover transition-opacity group-hover:opacity-0 group-focus-visible:opacity-0"
            />
            <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-white/10 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
              <PanelLeftOpen aria-hidden="true" className="h-4.5 w-4.5" />
            </span>
          </button>
        </>
      ) : (
        <img src={logo} alt="" className="h-9 w-9 shrink-0 rounded-lg object-cover" />
      )}

      <div className={cn("min-w-0 flex-1", collapsed && "lg:hidden")}>
        <p className="truncate text-sm font-semibold leading-tight text-white">VAAD HCM</p>
        <p className="truncate text-xs leading-tight text-slate-400">VAAD Media Ltd</p>
      </div>

      {/* Desktop: collapse to icon rail */}
      {!collapsed && (
        <button
          type="button"
          onClick={toggleCollapsed}
          aria-label="Collapse sidebar"
          aria-expanded={true}
          title="Collapse sidebar"
          className={cn(iconButton, "hidden lg:flex")}
        >
          <PanelLeftClose aria-hidden="true" className="h-4.5 w-4.5" />
        </button>
      )}

      {/* Mobile drawer: close */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Close navigation"
        className={cn(iconButton, "h-9 w-9 lg:hidden")}
      >
        <XIcon aria-hidden="true" className="h-5 w-5" />
      </button>
    </div>
  );
};

export default SideBarHeader;
