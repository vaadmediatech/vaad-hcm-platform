import { useQuery } from "@tanstack/react-query"
import { getContractsEnding } from "../api/employees.api"

/* Contract and intern staff ending within `days` (plus any past their end date but still active). */
export const useContractsEnding = (days = 60, options?: { enabled?: boolean }) =>
  useQuery({
    queryKey: ["employees", "contracts-ending", days],
    queryFn: () => getContractsEnding(days),
    staleTime: 1000 * 60 * 5,
    enabled: options?.enabled ?? true,
  })
