import { useQuery } from "@tanstack/react-query";
import { getCurrentlyOnLeave } from "../api/leave.api";

/** Leave happening today; pass `days` to include leave starting within that many days. */
export const useCurrentlyOnLeaves = (days = 0) => {
  return useQuery({
    queryKey: ["currently-on-leave", days],
    queryFn: () => getCurrentlyOnLeave(days),
  });
};
