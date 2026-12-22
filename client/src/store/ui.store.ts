import { create } from "zustand";
import { persist } from "zustand/middleware";

export type DirectoryView = "list" | "cards";

interface UIState {
    /** Desktop sidebar collapsed to an icon rail. Persisted per browser. */
    sidebarCollapsed: boolean;
    toggleSidebarCollapsed: () => void;

    /** Labels of sidebar sections the user has folded away. Persisted per browser. */
    foldedNavSections: string[];
    toggleNavSection: (label: string) => void;

    /** Employee directory layout. Persisted per browser. */
    directoryView: DirectoryView;
    setDirectoryView: (view: DirectoryView) => void;
}

export const useUIStore = create<UIState>()(
    persist(
        (set) => ({
            sidebarCollapsed: false,
            toggleSidebarCollapsed: () =>
                set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),

            foldedNavSections: [],
            toggleNavSection: (label) =>
                set((state) => ({
                    foldedNavSections: state.foldedNavSections.includes(label)
                        ? state.foldedNavSections.filter((l) => l !== label)
                        : [...state.foldedNavSections, label],
                })),

            directoryView: "list",
            setDirectoryView: (view) => set({ directoryView: view }),
        }),
        {
            name: "vaad-ui",
        }
    )
);
