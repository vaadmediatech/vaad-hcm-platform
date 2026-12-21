import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type { Manager, UpdateEmployeeDTO } from "../../types/employee.types";
import type { Department } from "@/features/departments/types/departments.types";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { ChevronDown } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuthStore } from "@/store/auth.store";

interface EmploymentInfoProps {
  form: UpdateEmployeeDTO;

  handleChange: (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  handleSelectChange: (name: keyof UpdateEmployeeDTO, value: string | boolean | string[]) => void;
  departments: Department[];
  managers: Manager[];
}

const EmploymentInfo = ({
  form,
  handleChange,
  handleSelectChange,
  departments,
  managers
}: EmploymentInfoProps) => {

  // Role changes are admin-only (enforced on the server).
  const canChangeRole = useAuthStore((state) => state.user?.role) === "admin";

  return (
    <div className="w-full min-w-0">
      <div className="grid w-full min-w-0 grid-cols-1 gap-5 sm:grid-cols-2">

        {/* Job Title */}
        <div className="min-w-0 space-y-2">
          <Label htmlFor="job_title">Job Title</Label>

          <Input
            id="job_title"
            name="job_title"
            value={form.job_title ?? ""}
            onChange={handleChange}
            placeholder="Enter job title"
            className="w-full rounded-sm border-border text-sm text-secondary placeholder:text-gray-400"
          />
        </div>

        {/* Department */}
        <div className="min-w-0 space-y-2">
          <Label>Departments</Label>

          <Popover>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="outline"
               className="w-full justify-between rounded-sm border-border 
               bg-white text-sm font-normal text-gray-900 hover:bg-gray-50 hover:text-gray-900"
              >
                {form.department_ids?.length
                  ? `${form.department_ids.length} department(s) selected`
                  : "Select departments"}
                <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>

            <PopoverContent className="w-(--radix-popover-trigger-width) p-2 bg-white">
              <div className="max-h-60 space-y-1 overflow-y-auto">
                {departments.map((department) => {
                  const isSelected = form.department_ids?.includes(department.id);

                  return (
                    <label
                      key={department.id}
                      className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-2 text-sm hover:bg-muted/20"
                    >
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={(checked) => {
                          const currentDepartments = form.department_ids ?? [];

                          const updatedDepartments = checked
                            ? [...currentDepartments, department.id]
                            : currentDepartments.filter(
                              (id) => id !== department.id
                            );

                          handleSelectChange(
                            "department_ids",
                            updatedDepartments
                          );
                        }}
                      />
                      <span>{department.name}</span>
                    </label>
                  );
                })}
              </div>
            </PopoverContent>
          </Popover>

          {form.department_ids?.length ? (
            <p className="text-xs text-muted-foreground">
              {departments
                .filter((department) =>
                  form.department_ids?.includes(department.id)
                )
                .map((department) => department.name)
                .join(", ")}
            </p>
          ) : null}
        </div>

        {/* Role */}
        <div className="min-w-0 space-y-2">
          <Label htmlFor="role"> System Role</Label>

          <Select
            value={form.role ?? "employee"}
            onValueChange={(value) =>
              handleSelectChange("role", value)
            }
            disabled={!canChangeRole}
          >
            <SelectTrigger
              id="role"
              className="w-full rounded-sm border-border text-sm"
            >
              <SelectValue placeholder="Select role" />
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="employee">Employee</SelectItem>
              <SelectItem value="manager">Manager</SelectItem>
              <SelectItem value="hr">HR</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
            </SelectContent>

          </Select>

          {!canChangeRole && (
            <p className="text-xs text-muted-foreground">
              Only an admin can change system roles.
            </p>
          )}
        </div>


        {/* Hire Date */}
        <div className="min-w-0 space-y-2">
          <Label htmlFor="hire_date">Hire Date</Label>

          <Input
            id="hire_date"
            name="hire_date"
            type="date"
            value={form.hire_date?.slice(0, 10) ?? ""}
            onChange={handleChange}
            className="w-full rounded-sm border-border text-sm text-secondary"
          />
        </div>

        {/* Probation End Date */}
        <div className="min-w-0 space-y-2">
          <Label htmlFor="probation_end_date">
            Probation End Date
          </Label>

          <Input
            id="probation_end_date"
            name="probation_end_date"
            type="date"
            value={form.probation_end_date?.slice(0, 10) ?? ""}
            onChange={handleChange}
            className="w-full rounded-sm border-border text-sm text-secondary"
          />
        </div>

        {/* Manager */}
        <div className="min-w-0 space-y-2">
          <Label htmlFor="manager_id">Manager</Label>

          <Select
            value={form.manager_id ?? ""}
            onValueChange={(value) =>
              handleSelectChange("manager_id", value)
            }
          >
            <SelectTrigger
              id="manager_id"
              className="w-full rounded-sm border-border text-sm"
            >
              <SelectValue placeholder="Select manager" />
            </SelectTrigger>

            <SelectContent>
              {managers.map((manager) => (
                <SelectItem key={manager.id} value={manager.id}>
                  {manager.first_name} {manager.last_name}
                  {manager.job_title ? ` — ${manager.job_title}` : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Work Email */}
        <div className="min-w-0 space-y-2">
          <Label htmlFor="work_email">Work Email</Label>

          <Input
            id="work_email"
            name="work_email"
            type="email"
            value={form.work_email ?? ""}
            onChange={handleChange}
            placeholder="employee@vaadhr.com"
            className="w-full rounded-sm border-border text-sm text-secondary placeholder:text-gray-400"
          />
        </div>

        {/* Owns Personal Computer */}
        <div className="min-w-0 space-y-2">
          <Label htmlFor="owns_personal_computer">
            Owns Personal Computer
          </Label>

          <Select
            value={form.owns_personal_computer ? "yes" : "no"}
            onValueChange={(value) => {
              handleSelectChange(
                "owns_personal_computer",
                value === "yes"
              );
            }}
          >
            <SelectTrigger
              id="owns_personal_computer"
              className="w-full rounded-sm border-border text-sm"
            >
              <SelectValue placeholder="Select option" />
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="yes">Yes</SelectItem>
              <SelectItem value="no">No</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Job Description */}
        <div className="min-w-0 space-y-2 sm:col-span-2">
          <Label htmlFor="job_description">Job Description</Label>

          <textarea
            id="job_description"
            name="job_description"
            value={form.job_description ?? ""}
            onChange={handleChange}
            placeholder="Enter job description"
            rows={4}
            className="
              w-full min-w-0 resize-none rounded-sm
              border border-border bg-background
              px-3 py-2 text-sm text-secondary
              outline-none
              placeholder:text-gray-400
              focus:border-[#1078A9]
              focus:ring-1 focus:ring-[#1078A9]
            "
          />
        </div>

      </div>
    </div>
  );
};

export default EmploymentInfo;