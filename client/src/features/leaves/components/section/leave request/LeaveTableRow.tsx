import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { useApproveOrRejectLeaveRequest } from "@/features/leaves/hooks/useApproveOrRejectLeaveRequest";
import type { LeaveRequest } from "@/features/leaves/types/leave.types";
import { useAuthStore } from "@/store/auth.store";
import { Check, MoreHorizontal, X } from "lucide-react";


interface LeaveRequestTableRowProps {
  request: LeaveRequest;
  onClick: (requestId: string) => void;
}

const LeaveRequestTableRow = ({
  request,
  onClick,
}: LeaveRequestTableRowProps) => {

  const employee = request.employee;

  // Only admins may review their own request; HR and managers need their manager,
  // or another admin or HR, to do it.
  const viewer = useAuthStore((state) => state.user);
  const isOwnRequest = request.employee?.id === viewer?.id;
  const canReview = !isOwnRequest || viewer?.role === "admin";

  const employeeName = request?.employee
    ? `${request.employee.first_name} ${request.employee.last_name}`
    : "Unknown Employee";

  const initials = employeeName
    .split(" ")
    .map((name) => name.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

  const getStatusStyles = (status: string) => {
    switch (status) {
      case "approved":
        return "bg-green-50 text-green-700";

      case "pending":
        return "bg-amber-50 text-amber-700";

      case "rejected":
        return "bg-red-50 text-red-700";

      default:
        return "bg-gray-50 text-gray-600";
    }
  };

  const { mutate: approveOrReject, isPending } = useApproveOrRejectLeaveRequest();

  const handleApprove = (e: React.MouseEvent) => {
    e.stopPropagation();

    approveOrReject({
      id: request.id,
      payload: {
        action: "APPROVE",
      },
    });
  };

  return (
    <tr
      onClick={() => onClick(request.id)}
      className="last:border-none hover:bg-gray-50 cursor-pointer">

      {/* Employee */}
      <td className="px-3 py-3">
        <div className="flex items-center gap-3">
          <Avatar className="h-9 w-9">
            <AvatarImage
              src={employee?.avatar_url ?? undefined}
              alt={employeeName}
            />

            <AvatarFallback className="bg-primary/10 text-primary font-medium">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-gray-900">
              {employeeName}
            </p>

            <p className="truncate text-xs text-muted-foreground">
              {request.employee.email}
            </p>
          </div>
        </div>
      </td>

      {/* Leave Type */}
      <td className="px-3 py-3">
        <span className="font-medium text-gray-900">
          {request.leaveType.name}
        </span>
      </td>

      {/* Start - End */}
      <td className="hidden px-3 py-3 xl:table-cell">
        <span className="whitespace-nowrap text-sm">
          {formatDate(request.start_date)} –{" "}
          {formatDate(request.end_date)}
        </span>
      </td>

      {/* Status */}
      <td className="hidden px-3 py-3 xl:table-cell">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium capitalize ${getStatusStyles(
            request.status
          )}`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${request.status === "approved"
              ? "bg-green-500"
              : request.status === "pending"
                ? "bg-amber-500"
                : "bg-red-500"
              }`}
          />

          {request.status}
        </span>
      </td>

      {/* Actions */}
      {/* Actions */}
      <td className="px-3 py-3 text-center">
        {request.status === "pending" && !canReview ? (
          <span
            title="Your own request is reviewed by your manager, or by another admin or HR"
            className="text-xs text-slate-500"
          >
            Awaiting review
          </span>
        ) : request.status === "pending" ? (
          <div className="flex justify-center gap-2">
            <button
              type="button"
              title="Reject leave request"
              className="flex h-8 w-8 items-center justify-center rounded-md text-red-600 transition hover:bg-red-50 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <button
              type="button"
              title="Approve leave request"
              onClick={handleApprove}
              disabled={isPending}
              className="flex h-8 w-8 items-center justify-center rounded-md text-green-600 transition hover:bg-green-50 cursor-pointer"
            >
              <Check className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="flex justify-center">
            <span
              title="No actions available"
              className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground"
            >
              <MoreHorizontal className="h-4 w-4 lg:ml-6 xl:ml-5" />
            </span>
          </div>
        )}
      </td>
    </tr>
  );
};

export default LeaveRequestTableRow;