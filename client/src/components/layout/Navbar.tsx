import { Breadcrumb } from "../breadcrumb/BreadCrumb";
import QuickActionDropdown from "../common/QuickActionDropdown";
import GlobalSearch from "./header/GlobalSearch";
import NotificationButton from "./header/NotificationButton";
import UserMenu from "./header/UserMenu";
import MobileMenu from "./sidebar/MobileMenu";

interface NavbarProps {
  sidebarOpen: boolean;
  setSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

/*
 * App header: where you are (breadcrumb) on the left; global tools on the
 * right — search (Ctrl/⌘ K), notifications, quick actions and
 * the account menu.
 */
const Navbar = ({ sidebarOpen, setSidebarOpen }: NavbarProps) => {
  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border bg-surface/95 px-4 backdrop-blur supports-backdrop-filter:bg-surface/80 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <MobileMenu open={sidebarOpen} onClick={() => setSidebarOpen(true)} />
        <Breadcrumb />
      </div>

      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        <GlobalSearch />
        <NotificationButton />

        <div aria-hidden="true" className="mx-1 hidden h-6 w-px bg-border sm:block" />

        <QuickActionDropdown />
        <UserMenu />
      </div>
    </header>
  );
};

export default Navbar;
