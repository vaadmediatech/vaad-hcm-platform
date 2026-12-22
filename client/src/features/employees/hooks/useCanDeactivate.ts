import { useAuthStore } from "@/store/auth.store";
import type { EmployeeListItem } from "../types/employee.types";

const EXITED = ["inactive", "resigned", "dismissed", "terminated"];

/*
 * Whether to offer "Deactivate" for this employee. Mirrors the API rule
 * (admin/HR only, not your own record) and hides it for people already
 * inactive or exited. The server still enforces access.
 */
export const useCanDeactivate = (employee: EmployeeListItem) => {
  const user = useAuthStore((state) => state.user);

  return (
    (user?.role === "admin" || user?.role === "hr") &&
    user.id !== employee.id &&
    !EXITED.includes(employee.status)
  );
};
