import { cn } from "@/lib/utils";
import { departmentInitials, departmentTone } from "../utils/departmentDisplay";

interface DepartmentMonogramProps {
  id: string;
  name: string;
  size?: "md" | "lg" | "xl";
  className?: string;
}

const sizes = {
  md: "h-10 w-10 rounded-xl text-sm",
  lg: "h-12 w-12 rounded-xl text-base",
  xl: "h-16 w-16 rounded-2xl text-xl",
};

/* Square initials tile with a stable colour per department. */
const DepartmentMonogram = ({ id, name, size = "md", className }: DepartmentMonogramProps) => (
  <span
    aria-hidden="true"
    className={cn(
      "flex shrink-0 items-center justify-center font-semibold tracking-tight ring-1 ring-inset",
      sizes[size],
      departmentTone(id),
      className
    )}
  >
    {departmentInitials(name)}
  </span>
);

export default DepartmentMonogram;
