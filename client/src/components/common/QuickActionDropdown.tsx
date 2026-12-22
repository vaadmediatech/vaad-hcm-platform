import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuthStore } from "@/store/auth.store";
import { useNavigate } from "react-router-dom";
import { quickActions } from "../constant/quick-actions";
import { ChevronDown, PlusIcon } from "lucide-react";

const QuickActionDropdown = () => {
    const user = useAuthStore((state) => state.user);
    const navigate = useNavigate();

    if (!user) return null;

    const actions = quickActions[user.role];

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    aria-label="Quick actions"
                    className="h-9 gap-1.5 rounded-lg px-2.5 text-sm text-white sm:px-3"
                >
                    <PlusIcon aria-hidden="true" className="h-4 w-4" />
                    <span className="hidden sm:inline">New</span>
                    <ChevronDown aria-hidden="true" className="hidden h-3.5 w-3.5 opacity-80 sm:block" />
                </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent
                align="end"
                sideOffset={8}
                className="z-50 w-60 rounded-xl border border-border bg-white p-1.5 shadow-lg ring-0"
            >
                <DropdownMenuLabel className="px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
                    Quick actions
                </DropdownMenuLabel>

                {actions.map((action) => {
                    const Icon = action.icon;

                    return (
                        <DropdownMenuItem
                            key={action.label}
                            onSelect={() => navigate(action.path)}
                            className="cursor-pointer gap-3 rounded-md px-2 py-2 focus:bg-slate-100"
                        >
                            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-light text-primary">
                                <Icon aria-hidden="true" className="h-4 w-4" />
                            </span>
                            <span className="text-sm font-medium text-foreground">
                                {action.label}
                            </span>
                        </DropdownMenuItem>
                    );
                })}
            </DropdownMenuContent>
        </DropdownMenu>
    );
};

export default QuickActionDropdown;
