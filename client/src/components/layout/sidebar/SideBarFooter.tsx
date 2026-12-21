import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth.store";
import { useQueryClient } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { roleLabels } from "./sidebar.data";

interface SideBarFooterProps {
  collapsed: boolean;
}

const SideBarFooter = ({ collapsed }: SideBarFooterProps) => {
  const [avatarError, setAvatarError] = useState(false);
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const handleLogout = () => {
    logout();
    queryClient.clear();
    navigate("/login", { replace: true });
  };

  const fullName = `${user?.first_name ?? ""} ${user?.last_name ?? ""}`.trim();
  const initials = `${user?.first_name?.[0] ?? ""}${user?.last_name?.[0] ?? ""}`;
  const hasAvatar = Boolean(user?.avatar_url) && !avatarError;

  return (
    <div className="shrink-0 border-t border-white/10 px-3 py-2">
      <div
        className={cn(
          "flex items-center gap-3 rounded-md px-2 py-1",
          collapsed && "lg:flex-col lg:gap-2 lg:px-0"
        )}
      >
        <div className="h-9 w-9 shrink-0" title={collapsed ? fullName : undefined}>
          {hasAvatar ? (
            <img
              src={user?.avatar_url ?? ""}
              alt=""
              className="h-9 w-9 rounded-full object-cover"
              onError={() => setAvatarError(true)}
            />
          ) : (
            <div
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-xs font-semibold uppercase text-white"
            >
              {initials}
            </div>
          )}
        </div>

        <div className={cn("min-w-0 flex-1", collapsed && "lg:sr-only")}>
          <p className="truncate text-sm font-medium text-white">{fullName}</p>
          <p className="truncate text-xs text-slate-400">
            {user ? roleLabels[user.role] : ""}
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          aria-label="Log out"
          title="Log out"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-red-500/10 hover:text-red-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <LogOut aria-hidden="true" className="h-4.5 w-4.5" />
        </button>
      </div>
    </div>
  );
};

export default SideBarFooter;
