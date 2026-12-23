import { useQuery } from "@tanstack/react-query"
import { getLeaveStats } from "../api/leave.api"

export const useLeaveStats = () =>
    useQuery({
        queryKey: ['leaves', 'stats'],
        queryFn: getLeaveStats,
        staleTime: 60_000,
    })
