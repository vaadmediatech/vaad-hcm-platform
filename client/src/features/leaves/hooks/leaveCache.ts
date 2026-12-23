import type { QueryClient } from "@tanstack/react-query";

/*
 * Every cached query that shows leave data. After any leave change (submit, review,
 * cancel, policy edit) refresh them all, so stats, lists, balances and dashboards agree.
 */
const LEAVE_QUERY_ROOTS = [
  "leaves", // stats
  "leave-requests",
  "leave-request",
  "leave-balances",
  "leave-balance",
  "my-leave-balance",
  "currently-on-leave",
  "recent-leave-requests",
  "upcoming-leave-requests",
  "dashboard-stats",
  "get-leave-types",
];

export const invalidateLeaveData = (queryClient: QueryClient) =>
  Promise.all(LEAVE_QUERY_ROOTS.map((root) => queryClient.invalidateQueries({ queryKey: [root] })));
