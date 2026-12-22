import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getEmployeeById, updateEmployee } from "@/features/employees/api/employees.api";

/**
 * Adds an employee to, or removes them from, a department. Membership lives on the
 * employee record, so this reads their current departments and sends the new list.
 */
export const useDepartmentMembership = (departmentId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ employeeId, action }: { employeeId: string; action: "add" | "remove" }) => {
      const employee = await getEmployeeById(employeeId);
      const current = employee.employment.departments?.map((d) => d.id) ?? [];
      const next =
        action === "add"
          ? Array.from(new Set([...current, departmentId]))
          : current.filter((id) => id !== departmentId);
      return updateEmployee(employeeId, { department_ids: next });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["departments"] });
      queryClient.invalidateQueries({ queryKey: ["department-team-members", departmentId] });
      queryClient.invalidateQueries({ queryKey: ["department-status-breakdown", departmentId] });
      queryClient.invalidateQueries({ queryKey: ["department-recent-activities", departmentId] });
      queryClient.invalidateQueries({ queryKey: ["employees"] });
    },
  });
};
