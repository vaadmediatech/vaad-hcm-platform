import { cn } from "@/lib/utils";
import { typeColour } from "../../utils/leaveFormat";

/** Leave type name with its stable colour. */
const LeaveTypeChip = ({ name, className }: { name: string; className?: string }) => (
  <span
    className={cn(
      "inline-flex max-w-full items-center gap-1.5 truncate rounded-md px-2 py-0.5 text-xs font-medium",
      typeColour(name).soft,
      className
    )}
  >
    <span aria-hidden="true" className={cn("size-1.5 shrink-0 rounded-full", typeColour(name).bar)} />
    <span className="truncate">{name}</span>
  </span>
);

export default LeaveTypeChip;
