import { create } from "zustand";
import { persist } from "zustand/middleware";

interface UIState {
    /** Desktop sidebar collapsed to an icon rail. Persisted per browser. */
    sidebarCollapsed: boolean;
    toggleSidebarCollapsed: () => void;

    /** Labels of sidebar sections the user has folded away. Persisted per browser. */
    foldedNavSections: string[];
    toggleNavSection: (label: string) => void;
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
        }),
        {
            name: "vaad-ui",
        }
    )
);
