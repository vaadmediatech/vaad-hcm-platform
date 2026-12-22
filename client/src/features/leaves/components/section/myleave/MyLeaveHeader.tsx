import PersonAvatar from "@/components/common/PersonAvatar";
import type { LeaveBalanceEmployee } from "@/features/leaves/types/leave.types";
import RequestLeaveDialog from "./RequestLeaveDialog";

interface MyLeaveHeaderProps {
  employee: LeaveBalanceEmployee;
  year: number;
  onRequestLeave?: () => void;
}

const MyLeaveHeader = ({
  employee,
  year,
}: MyLeaveHeaderProps) => {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        {/* Employee Information */}
        <div className="flex items-center gap-4">
          {/* Avatar */}
          <PersonAvatar
            firstName={employee.first_name}
            lastName={employee.last_name}
            avatarUrl={employee.avatar_url}
            size="lg"
            className="ring-4 ring-[#1078A9]/10"
          />

          {/* Details */}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight text-[#121417]">
                My Leave
              </h1>

              <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600">
                {year} Leave Year
              </span>
            </div>

            <p className="mt-1 text-sm font-semibold text-gray-800">
              {employee.first_name} {employee.last_name}
            </p>

            <p className="mt-0.5 text-xs text-gray-500">
              View and manage your leave balances and requests
            </p>
          </div>
        </div>

        {/* Request Leave */}
        <div className="shrink-0">
          <RequestLeaveDialog />
        </div>
      </div>
    </div>
  );
};

export default MyLeaveHeader;