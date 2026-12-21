import { Button } from "@/components/ui/button";
import { Menu } from "lucide-react";
import { SIDEBAR_ID } from "./sidebar.data";

interface MobileMenuProps {
  open: boolean;
  onClick: () => void;
}

const MobileMenu = ({ open, onClick }: MobileMenuProps) => {
  return (
    <Button
      type="button"
      onClick={onClick}
      variant="ghost"
      aria-label="Open navigation"
      aria-controls={SIDEBAR_ID}
      aria-expanded={open}
      className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 lg:hidden"
    >
      <Menu className="h-5 w-5" aria-hidden="true" />
    </Button>
  );
};

export default MobileMenu;
