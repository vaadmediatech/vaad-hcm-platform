import type { User } from "@/features/auth/types/auth.types";
import { create } from "zustand";
import { persist } from "zustand/middleware";

/** Why the last session ended; the login page explains it. */
export type SessionNotice =
    | "signed-out"
    | "expired"
    | "revoked"
    | "password-changed"
    | "disabled";

interface AuthState {
    user: User | null;
    token: string | null;
    /** Shown once on the login page, then cleared. Not persisted. */
    notice: SessionNotice | null;
    login: (user: User, token: string) => void;
    setUser: (user: User) => void;
    /** Clears the local session, optionally leaving a message for the login page. */
    logout: (notice?: SessionNotice) => void;
    clearNotice: () => void;
}

export const useAuthStore = create<AuthState>()(
    persist(
        (set) => ({
            user: null,
            token: null,
            notice: null,

            login: (user, token) => set({ user, token, notice: null }),

            setUser: (user) => set({ user }),

            logout: (notice) => set({ user: null, token: null, notice: notice ?? null }),

            clearNotice: () => set({ notice: null }),
        }),
        {
            name: "vaad-auth",
            partialize: (state) => ({ user: state.user, token: state.token }),
        }
    )
);
