import { AlertTriangle, Banknote, FileCheck2, Info, Repeat, ScrollText, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthStore } from "@/store/auth.store";
import { useGetLeaveTypes } from "@/features/leaves/hooks/useGetLeaveType";
import type { LeaveType } from "@/features/leaves/types/leave.types";
import { typeColour } from "@/features/leaves/utils/leaveFormat";
import { describeEligibility, eligibilityFrom } from "@/features/leaves/utils/leaveEligibility";
import { cn } from "@/lib/utils";
import { PanelEmpty } from "../../shared/LeavePanel";
import CreateLeaveTypeDialog from "./CreateLeaveTypeDialog";
import EditLeaveTypeDialog from "./EditLeaveTypeDialog";
import DeleteLeaveTypeDialog from "./DeleteLeaveTypeDialog";

const Rule = ({ icon, on, children }: { icon: React.ReactNode; on: boolean; children: React.ReactNode }) => (
  <li className={cn("flex items-center gap-2 text-xs", on ? "text-slate-700" : "text-slate-400")}>
    <span className={cn("[&_svg]:size-3.5", on ? "text-emerald-600" : "text-slate-300")}>{icon}</span>
    {children}
  </li>
);

const PolicyCard = ({ type, canManage }: { type: LeaveType; canManage: boolean }) => {
  const colour = typeColour(type.name);
  const rules = describeEligibility(eligibilityFrom(type));
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:shadow-md">
      <span aria-hidden="true" className={cn("h-1 w-full", colour.bar)} />
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-base font-semibold text-slate-900">{type.name}</h3>
            <span className={cn("mt-1 inline-block rounded-md px-1.5 py-0.5 text-[11px] font-medium", colour.soft)}>
              {type.is_paid ? "Paid" : "Unpaid"}
            </span>
          </div>
          {canManage && (
            <div className="flex items-center gap-1 opacity-70 transition group-hover:opacity-100">
              <EditLeaveTypeDialog leaveType={type} />
              <DeleteLeaveTypeDialog leaveType={type} />
            </div>
          )}
        </div>

        <p className="mt-5 flex items-baseline gap-1.5">
          <span className="text-4xl font-bold tracking-tight text-slate-900 tabular-nums">
            {type.default_days_per_year ?? 0}
          </span>
          <span className="text-sm text-slate-500">working days a year</span>
        </p>

        <ul className="mt-5 space-y-2 border-t border-slate-100 pt-4">
          <Rule icon={<Banknote />} on={type.is_paid}>
            {type.is_paid ? "Salary continues" : "Not paid"}
          </Rule>
          <Rule icon={<Repeat />} on={type.carries_over}>
            {type.carries_over ? `Unused days carry over (max ${type.max_carryover_days})` : "Unused days expire on 31 Dec"}
          </Rule>
          <Rule icon={<FileCheck2 />} on={type.requires_document}>
            {type.requires_document ? "Supporting document needed (booked by HR)" : "No document needed"}
          </Rule>
          <Rule icon={<Users />} on>
            {rules.length ? rules.join(" · ") : "Everyone"}
          </Rule>
        </ul>

        {canManage && type.eligible_count !== undefined && (
          <p className="mt-auto pt-4 text-[11px] text-slate-500">
            Applies to <span className="font-semibold text-slate-700 tabular-nums">{type.eligible_count}</span>{" "}
            {type.eligible_count === 1 ? "person" : "people"} today
          </p>
        )}
      </div>
    </article>
  );
};

const LeaveTypes = () => {
  const user = useAuthStore((state) => state.user);
  const canManage = user?.role === "admin" || user?.role === "hr";
  const { data, isLoading, isError, refetch } = useGetLeaveTypes();
  const types = data?.data ?? [];
  const summary = data?.summary;
  const genderRules = types.some((type) => type.eligible_genders?.length);
  const serviceRules = types.some((type) => type.min_service_months > 0);
  const missingGender = genderRules ? summary?.missing_gender ?? 0 : 0;
  const missingHireDate = serviceRules ? summary?.missing_hire_date ?? 0 : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Leave types</h2>
          <p className="text-xs text-slate-500">The kinds of leave people can book, and their yearly allowance.</p>
        </div>
        {canManage && <CreateLeaveTypeDialog />}
      </div>

      {canManage && (
        <p className="flex items-start gap-2 rounded-xl border border-sky-100 bg-sky-50/70 px-4 py-3 text-xs leading-5 text-sky-900">
          <Info className="mt-0.5 size-4 shrink-0" />
          Changing a yearly allowance adjusts everyone's balance for this year by the difference; days already used or
          booked are kept. Each type goes to the people its rules allow. When a rule or someone's details change, balances
          are added or removed straight away; balances with days used or booked are always kept.
        </p>
      )}

      {canManage && (missingGender > 0 || missingHireDate > 0) && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <p>
            {missingGender > 0 && (
              <>
                <strong>{missingGender}</strong> {missingGender === 1 ? "person has" : "people have"} no gender recorded, so they don't get leave limited to women or men.{" "}
              </>
            )}
            {missingHireDate > 0 && (
              <>
                <strong>{missingHireDate}</strong> {missingHireDate === 1 ? "person has" : "people have"} no hire date, so
                minimum-service leave can't apply to them.{" "}
              </>
            )}
            <Link to="/employees" className="font-medium underline underline-offset-2">
              Update their profiles
            </Link>
          </p>
        </div>
      )}

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-65 rounded-2xl" />
          ))}
        </div>
      ) : isError ? (
        <div className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
          Couldn't load leave types.
          <button type="button" onClick={() => void refetch()} className="font-medium underline">
            Try again
          </button>
        </div>
      ) : types.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white">
          <PanelEmpty
            icon={<ScrollText />}
            title="No leave types yet"
            description="Add Annual, Sick or other leave types so people can book time off."
          />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {types.map((type) => (
            <PolicyCard key={type.id} type={type} canManage={canManage} />
          ))}
        </div>
      )}
    </div>
  );
};

export default LeaveTypes;
