import { useQuery } from "@tanstack/react-query";
import { getBranding } from "../api/settings.api";

/**
 * Company name and logo for the app shell and login page. Signed logo URLs last 15
 * minutes, so this refreshes well inside that.
 */
export const useBranding = () =>
  useQuery({
    queryKey: ["branding"],
    queryFn: getBranding,
    staleTime: 5 * 60 * 1000,
    refetchInterval: 10 * 60 * 1000,
    retry: 1,
  });
