import PersonAvatar from "@/components/common/PersonAvatar";
import SignOutDialog from "@/components/common/SignOutDialog";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth.store";
import { LogOut } from "lucide-react";
import { roleLabels } from "./sidebar.data";

interface SideBarFooterProps {
  collapsed: boolean;
}

const SideBarFooter = ({ collapsed }: SideBarFooterProps) => {
  const user = useAuthStore((state) => state.user);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const fullName = `${user?.first_name ?? ""} ${user?.last_name ?? ""}`.trim();

  return (
    <div className="shrink-0 border-t border-white/10 px-3 py-2">
      <div
        className={cn(
          "flex items-center gap-3 rounded-md px-2 py-1",
          collapsed && "lg:flex-col lg:gap-2 lg:px-0"
        )}
      >
        <div className="h-9 w-9 shrink-0" title={collapsed ? fullName : undefined}>
          <PersonAvatar
            firstName={user?.first_name}
            lastName={user?.last_name}
            avatarUrl={user?.avatar_url}
            className="ring-2 ring-white/10"
            fallbackClassName="bg-primary text-white"
          />
        </div>

        <div className={cn("min-w-0 flex-1", collapsed && "lg:sr-only")}>
          <p className="truncate text-sm font-medium text-white">{fullName}</p>
          <p className="truncate text-xs text-slate-400">
            {user ? roleLabels[user.role] : ""}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          aria-label="Log out"
          title="Log out"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-red-500/10 hover:text-red-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <LogOut aria-hidden="true" className="h-4.5 w-4.5" />
        </button>
      </div>

      <SignOutDialog open={confirmOpen} onOpenChange={setConfirmOpen} />
    </div>
  );
};

export default SideBarFooter;
