import type { EmploymentType } from "../types/employee.types";
import { keepPreviousData, useQueries } from "@tanstack/react-query";
import { getEmployees } from "../api/employees.api";

export const STATUS_TABS = [
  { value: "all", label: "All current" },
  { value: "active", label: "Active" },
  { value: "unconfirmed", label: "Unconfirmed" },
  { value: "inactive", label: "Inactive" },
  { value: "resigned", label: "Resigned" },
  { value: "terminated", label: "Terminated" },
  { value: "dismissed", label: "Dismissed" },
] as const;

/*
 * Head-count per status for the current search/department, read from each
 * list query's pagination total (limit 1, so each request is tiny). The API
 * applies role scoping, so managers see counts for their reports only.
 */
export const useEmployeeStatusCounts = (filters: {
  search: string;
  department: string;
  employment_type?: EmploymentType;
}) => {
  const results = useQueries({
    queries: STATUS_TABS.map((tab) => ({
      queryKey: ["employees", "status-count", tab.value, filters.search, filters.department, filters.employment_type],
      queryFn: () =>
        getEmployees({
          search: filters.search,
          department: filters.department,
          employment_type: filters.employment_type,
          status: tab.value,
          page: 1,
          limit: 1,
        }),
      staleTime: 1000 * 60 * 5,
      placeholderData: keepPreviousData,
    })),
  });

  return Object.fromEntries(
    STATUS_TABS.map((tab, i) => [tab.value, results[i].data?.pagination.total])
  ) as Record<(typeof STATUS_TABS)[number]["value"], number | undefined>;
};
