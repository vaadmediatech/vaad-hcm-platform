import PersonAvatar from "@/components/common/PersonAvatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import SignOutDialog from "@/components/common/SignOutDialog";
import { useState } from "react";
import { useAuthStore } from "@/store/auth.store";
import { Bell, ChevronDown, LogOut, Settings, User } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { roleLabels } from "../sidebar/sidebar.data";

const itemClass =
  "cursor-pointer gap-2.5 rounded-md px-2 py-2 text-sm text-foreground focus:bg-slate-100 focus:text-foreground";

/* Account menu: who is signed in, account pages and sign out. */
const UserMenu = () => {
  const user = useAuthStore((state) => state.user);
  const navigate = useNavigate();
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (!user) return null;

  const fullName = `${user.first_name} ${user.last_name}`.trim();

  return (
    <>
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Account menu for ${fullName}`}
          className="flex items-center gap-2.5 rounded-lg p-1 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring xl:pr-2"
        >
          <PersonAvatar
            firstName={user.first_name}
            lastName={user.last_name}
            avatarUrl={user.avatar_url}
            className="bg-primary text-white"
          />
          <span className="hidden min-w-0 text-left xl:block">
            <span className="block max-w-36 truncate text-sm font-medium leading-tight text-foreground">
              {fullName}
            </span>
            <span className="block text-xs leading-tight text-muted">{roleLabels[user.role]}</span>
          </span>
          <ChevronDown aria-hidden="true" className="hidden h-4 w-4 text-muted xl:block" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-64 rounded-xl border border-border bg-white p-1.5 shadow-lg ring-0"
      >
        <DropdownMenuLabel className="flex items-center gap-3 px-2 py-2 font-normal">
          <PersonAvatar
            firstName={user.first_name}
            lastName={user.last_name}
            avatarUrl={user.avatar_url}
            className="bg-primary text-white"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">{fullName}</p>
            <p className="truncate text-xs text-muted">{user.email}</p>
            <p className="mt-1 inline-block rounded bg-primary-light px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
              {roleLabels[user.role]}
            </p>
          </div>
        </DropdownMenuLabel>

        <DropdownMenuSeparator className="my-1 bg-border" />

        <DropdownMenuGroup>
          <DropdownMenuItem className={itemClass} onSelect={() => navigate("/profile")}>
            <User aria-hidden="true" className="text-muted" /> My profile
          </DropdownMenuItem>
          <DropdownMenuItem className={itemClass} onSelect={() => navigate("/settings")}>
            <Settings aria-hidden="true" className="text-muted" /> Settings
          </DropdownMenuItem>
          <DropdownMenuItem className={itemClass} onSelect={() => navigate("/notifications")}>
            <Bell aria-hidden="true" className="text-muted" /> Notifications
          </DropdownMenuItem>
        </DropdownMenuGroup>

        <DropdownMenuSeparator className="my-1 bg-border" />

        <DropdownMenuItem variant="destructive" className={`${itemClass} text-destructive`} onSelect={() => setConfirmOpen(true)}>
          <LogOut aria-hidden="true" /> Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>

    <SignOutDialog open={confirmOpen} onOpenChange={setConfirmOpen} />
    </>
  );
};

export default UserMenu;
