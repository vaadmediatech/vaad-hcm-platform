import { Outlet } from "react-router-dom";
import Navbar from "@/components/layout/Navbar";
import SideBar from "@/components/layout/sidebar/SideBar";
import { useEffect, useState } from "react";
import ProfileSync from "@/components/common/ProfileSync";
import { useNotificationSound } from "@/features/notifications/hooks/useNotificationSound";

const DashboardLayout = () => {
    const [sidebarOpen, setSidebarOpen] = useState(false);

    useNotificationSound();

    // Close the mobile drawer with Escape.
    useEffect(() => {
        if (!sidebarOpen) return;

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") setSidebarOpen(false);
        };

        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [sidebarOpen]);

    return (
        <div className="flex h-screen min-h-0 overflow-hidden bg-background">
            <ProfileSync />

            <SideBar
                sidebarOpen={sidebarOpen}
                setSidebarOpen={setSidebarOpen}
            />

            {/* Mobile drawer backdrop */}
            {sidebarOpen && (
                <div
                    aria-hidden="true"
                    onClick={() => setSidebarOpen(false)}
                    className="fixed inset-0 z-40 bg-secondary/50 backdrop-blur-[1px] lg:hidden"
                />
            )}

            <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
                <Navbar
                    sidebarOpen={sidebarOpen}
                    setSidebarOpen={setSidebarOpen}
                />

                <main className="min-h-0 min-w-0 flex-1 overflow-y-auto p-4 sm:p-6">
                    <Outlet />
                </main>
            </div>
        </div>
    );
};

export default DashboardLayout;
