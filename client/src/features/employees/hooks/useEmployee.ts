import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { getEmployees } from "../api/employees.api"
import type { EmployeeFilters } from "../types/employee.types"

export const useEmployee = (filters: EmployeeFilters, options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: ['employees', filters],
    queryFn: () => getEmployees(filters),
    staleTime: 1000 * 60 * 5,
    // Keep showing the current page while the next page or filter result loads.
    placeholderData: keepPreviousData,
    enabled: options?.enabled ?? true,
  })
}
