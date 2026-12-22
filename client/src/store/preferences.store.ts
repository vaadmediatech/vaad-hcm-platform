import { create } from "zustand";
import { persist } from "zustand/middleware";

/** Choices that belong to this browser, not the account. */
interface DevicePreferences {
  notificationSound: boolean;
  setNotificationSound: (on: boolean) => void;
}

export const useDevicePreferences = create<DevicePreferences>()(
  persist(
    (set) => ({
      notificationSound: true,
      setNotificationSound: (on) => set({ notificationSound: on }),
    }),
    { name: "vaad-device-preferences" }
  )
);
