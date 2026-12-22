import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { notificationKeys } from "../constants/notificationKeys";
import type { NotificationsPage } from "../types/notifications.types";
import { useNotificationPulse } from "./useNotificationPulse";
import { useDevicePreferences } from "@/store/preferences.store";

const selectNewest = (page: NotificationsPage) => page.items[0]?.created_at ?? null;

/*
 * Plays a sound when a notification newer than any seen before arrives, and refreshes
 * open feeds. Keyed on the newest timestamp, so marking something unread or deleting
 * it never triggers the sound.
 */
export const useNotificationSound = () => {
  const queryClient = useQueryClient();
  const { data: newest, isSuccess } = useNotificationPulse(selectNewest);
  const latestSeen = useRef<number | null>(null);

  useEffect(() => {
    if (!isSuccess) return;

    const newestTime = newest ? new Date(newest).getTime() : 0;

    if (latestSeen.current !== null && newestTime > latestSeen.current) {
      queryClient.invalidateQueries({ queryKey: notificationKeys.lists() });

      // Settings → Notifications can turn the sound off for this browser.
      if (useDevicePreferences.getState().notificationSound) {
        const audio = new Audio("/sounds/notification.mp3");
        // Browsers block autoplay until the user has interacted with the page; that's expected.
        audio.play().catch(() => {});
      }
    }

    latestSeen.current = Math.max(latestSeen.current ?? 0, newestTime);
  }, [newest, isSuccess, queryClient]);
};
