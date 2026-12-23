import { useState } from "react";
import { CalendarDays, CalendarPlus, ChevronRight, Inbox, Wallet } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetMyLeaveBalance } from "@/features/leaves/hooks/useGetMyLeaveBalance";
import { useGetLeaveRequests } from "@/features/leaves/hooks/useGetLeaveRequests";
import { useAuthStore } from "@/store/auth.store";
import type { EmployeeLeaveBalance } from "@/features/leaves/types/leave.types";
import { daysFromToday, formatLeaveRange, pluralDays, typeColour } from "@/features/leaves/utils/leaveFormat";
import { cn } from "@/lib/utils";
import LeavePanel, { PanelEmpty } from "../../shared/LeavePanel";
import LeaveStatusBadge from "../../shared/LeaveStatusBadge";
import LeaveRequestDetails from "../leave request/LeaveRequestDetails";
import RequestLeaveDialog from "./RequestLeaveDialog";

/* Progress ring: share of the allowance used (solid) and booked (light). */
const Ring = ({ balance }: { balance: EmployeeLeaveBalance }) => {
  const r = 30;
  const c = 2 * Math.PI * r;
  const total = Math.max(balance.allocated, 1);
  const used = Math.min(balance.used / total, 1);
  const booked = Math.min(balance.pending / total, 1 - used);
  const colour = typeColour(balance.leaveType.name).ring;

  return (
    <svg viewBox="0 0 72 72" className="size-[72px] shrink-0 -rotate-90" aria-hidden="true">
      <circle cx="36" cy="36" r={r} fill="none" strokeWidth="7" className="stroke-slate-100" />
      <circle
        cx="36"
        cy="36"
        r={r}
        fill="none"
        strokeWidth="7"
        strokeLinecap="round"
        className={cn(colour, "opacity-35")}
        strokeDasharray={`${(used + booked) * c} ${c}`}
      />
      <circle
        cx="36"
        cy="36"
        r={r}
        fill="none"
        strokeWidth="7"
        strokeLinecap="round"
        className={colour}
        strokeDasharray={`${used * c} ${c}`}
      />
    </svg>
  );
};

const BalanceCard = ({ balance }: { balance: EmployeeLeaveBalance }) => (
  <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-slate-900">{balance.leaveType.name}</p>
        <p className="text-xs text-slate-500">{balance.leaveType.is_paid === false ? "Unpaid" : "Paid"} · {balance.year}</p>
      </div>
      <div className="relative">
        <Ring balance={balance} />
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-lg leading-none font-bold text-slate-900 tabular-nums">{balance.remaining}</span>
          <span className="text-[10px] text-slate-500">left</span>
        </div>
      </div>
    </div>
    <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-center">
      <div>
        <dt className="text-[11px] text-slate-500">Allowance</dt>
        <dd className="text-sm font-semibold text-slate-900 tabular-nums">{balance.allocated}</dd>
      </div>
      <div>
        <dt className="text-[11px] text-slate-500">Used</dt>
        <dd className="text-sm font-semibold text-slate-900 tabular-nums">{balance.used}</dd>
      </div>
      <div>
        <dt className="text-[11px] text-slate-500">Booked</dt>
        <dd className="text-sm font-semibold text-slate-900 tabular-nums">{balance.pending}</dd>
      </div>
    </dl>
    <RequestLeaveDialog
      defaultLeaveTypeId={balance.leaveType.id}
      trigger={
        <button
          type="button"
          disabled={balance.remaining <= 0}
          className="mt-4 inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 transition hover:border-[#1078A9]/40 hover:bg-[#1078A9]/5 hover:text-[#1078A9] disabled:pointer-events-none disabled:opacity-50"
        >
          <CalendarPlus className="size-3.5" />
          {balance.remaining <= 0 ? "None left this year" : "Book this leave"}
        </button>
      }
    />
  </div>
);

interface MyLeaveProps {
  /** Show the page title row (the /my-leave page); the Leave page has its own header. */
  showHeader?: boolean;
}

const MyLeave = ({ showHeader = false }: MyLeaveProps) => {
  const user = useAuthStore((state) => state.user);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const balanceQuery = useGetMyLeaveBalance();
  const requestsQuery = useGetLeaveRequests({ employee_id: user?.id, page: 1, limit: 20 });

  const balances = balanceQuery.data?.data.balances ?? [];
  const year = balances[0]?.year ?? new Date().getFullYear();
  const totals = balances.reduce(
    (sum, b) => ({ left: sum.left + b.remaining, used: sum.used + b.used, booked: sum.booked + b.pending }),
    { left: 0, used: 0, booked: 0 }
  );
  const requests = requestsQuery.data?.data ?? [];
  const nextLeave = requests
    .filter((r) => r.status === "approved" && daysFromToday(r.end_date) >= 0)
    .sort((a, b) => a.start_date.localeCompare(b.start_date))[0];

  return (
    <div className="space-y-6">
      {showHeader && (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">My leave</h1>
            <p className="mt-1 text-sm text-slate-500">Your {year} balances, bookings and requests.</p>
          </div>
          <RequestLeaveDialog />
        </div>
      )}

      {/* Summary strip */}
      <div className="grid gap-4 rounded-2xl border border-slate-200 bg-gradient-to-br from-[#0b3954] to-[#1078A9] p-5 text-white shadow-sm sm:grid-cols-4">
        <div>
          <p className="text-xs text-white/70">Days left in {year}</p>
          <p className="mt-1 text-3xl font-bold tabular-nums">{balanceQuery.isLoading ? "–" : totals.left}</p>
        </div>
        <div>
          <p className="text-xs text-white/70">Used</p>
          <p className="mt-1 text-3xl font-bold tabular-nums">{balanceQuery.isLoading ? "–" : totals.used}</p>
        </div>
        <div>
          <p className="text-xs text-white/70">Booked, not yet taken</p>
          <p className="mt-1 text-3xl font-bold tabular-nums">{balanceQuery.isLoading ? "–" : totals.booked}</p>
        </div>
        <div className="flex flex-col justify-center rounded-xl bg-white/10 px-4 py-3">
          <p className="text-xs text-white/70">Next time off</p>
          {nextLeave ? (
            <>
              <p className="mt-0.5 text-sm font-semibold">{formatLeaveRange(nextLeave.start_date, nextLeave.end_date)}</p>
              <p className="text-xs text-white/80">
                {nextLeave.leaveType.name} ·{" "}
                {daysFromToday(nextLeave.start_date) <= 0 ? "on leave now" : `in ${pluralDays(daysFromToday(nextLeave.start_date))}`}
              </p>
            </>
          ) : (
            <p className="mt-0.5 text-sm font-medium text-white/90">Nothing booked yet</p>
          )}
        </div>
      </div>

      {/* Balances */}
      <div>
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Wallet className="size-4 text-slate-400" /> Balances
        </h2>
        {balanceQuery.isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-[210px] rounded-2xl" />
            ))}
          </div>
        ) : balanceQuery.isError ? (
          <div className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
            Couldn't load your balances.
            <button type="button" onClick={() => void balanceQuery.refetch()} className="font-medium underline">
              Try again
            </button>
          </div>
        ) : balances.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white">
            <PanelEmpty icon={<Wallet />} title="No balances yet" description="HR hasn't set up leave types for you yet." />
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {balances.map((balance) => (
              <BalanceCard key={balance.id} balance={balance} />
            ))}
          </div>
        )}
      </div>

      {/* Requests */}
      <LeavePanel title="My requests" description="Click a request to see details or cancel it" icon={<CalendarDays />}>
        {requestsQuery.isLoading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : requests.length === 0 ? (
          <PanelEmpty icon={<Inbox />} title="No requests yet" description="Requests you send will appear here." />
        ) : (
          <ul className="divide-y divide-slate-100">
            {requests.map((request) => (
              <li key={request.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(request.id)}
                  className="flex w-full items-center gap-4 px-5 py-3.5 text-left transition hover:bg-slate-50/80"
                >
                  <span className={cn("h-9 w-1 shrink-0 rounded-full", typeColour(request.leaveType.name).bar)} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {request.leaveType.name} · {pluralDays(request.total_days)}
                    </p>
                    <p className="truncate text-xs text-slate-500">{formatLeaveRange(request.start_date, request.end_date)}</p>
                  </div>
                  <LeaveStatusBadge status={request.status} />
                  <ChevronRight className="size-4 shrink-0 text-slate-300" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </LeavePanel>

      <LeaveRequestDetails requestId={selectedId} open={selectedId !== null} onClose={() => setSelectedId(null)} />
    </div>
  );
};

export default MyLeave;
