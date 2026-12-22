import { Skeleton } from "@/components/ui/skeleton";
import DepartmentActivity from "@/features/departments/components/DepartmentActivity";
import DepartmentInsights from "@/features/departments/components/DepartmentInsights";
import DepartmentOverview from "@/features/departments/components/DepartmentOverview/DepartmentOverview";
import EditDepartmentProfileModal from "@/features/departments/components/DepartmentOverview/EditDepartmentProfileModal";
import DepartmentPeople from "@/features/departments/components/DepartmentPeople";
import DepartmentDetailsTabs, {
  type DepartmentDetailsTab,
} from "@/features/departments/components/DepartmentsDetails/DepartmentDetailsTabs";
import DepartmentsDetailsHeader from "@/features/departments/components/DepartmentsDetails/DepartmentsDetailsHeader";
import EditDepartementModal from "@/features/departments/components/EditDepartementModal/EditDepartementModal";
import { useDepartmentsDetails } from "@/features/departments/hooks/useDepartmentsDetails";
import axios from "axios";
import { ArrowLeft, Building2 } from "lucide-react";
import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";

const TABS: DepartmentDetailsTab[] = ["overview", "people", "activity", "insights"];

const BackLink = () => (
  <Link
    to="/departments"
    className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-foreground"
  >
    <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All departments
  </Link>
);

/* One department: header with key facts, then Overview / People / Activity / Insights (?tab=). */
const DepartmentDetailsPage = () => {
  const { departmentId } = useParams();
  const [params, setParams] = useSearchParams();
  const [editOpen, setEditOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const activeTab = (TABS.find((tab) => tab === params.get("tab")) ?? "overview") as DepartmentDetailsTab;
  const setTab = (tab: DepartmentDetailsTab) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (tab === "overview") next.delete("tab");
        else next.set("tab", tab);
        return next;
      },
      { replace: true }
    );

  const { data: department, isPending, error } = useDepartmentsDetails(departmentId);

  if (isPending) {
    return (
      <div className="space-y-6 pb-10">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-56 rounded-2xl" />
        <Skeleton className="h-12" />
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
          <Skeleton className="h-80 rounded-2xl" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!department) {
    const notFound = axios.isAxiosError(error) && error.response?.status === 404;
    return (
      <div className="space-y-6 pb-10">
        <BackLink />
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-4 text-sm font-semibold text-foreground">
            {notFound ? "This department doesn't exist" : "We couldn't load this department"}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {notFound ? "It may have been removed, or the link is wrong." : "Check your connection and try again."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-10">
      <BackLink />

      <DepartmentsDetailsHeader department={department} onEdit={() => setEditOpen(true)} />

      <DepartmentDetailsTabs activeTab={activeTab} onTabChange={setTab} peopleCount={department.employee_count ?? 0} />

      <div role="tabpanel" id={`department-panel-${activeTab}`} aria-labelledby={`department-tab-${activeTab}`}>
        {activeTab === "overview" && (
          <DepartmentOverview
            department={department}
            onEditProfile={() => setProfileOpen(true)}
            onEditDetails={() => setEditOpen(true)}
            onOpenPeople={() => setTab("people")}
          />
        )}
        {activeTab === "people" && (
          <DepartmentPeople
            departmentId={department.id}
            departmentName={department.name}
            onChangeManager={() => setEditOpen(true)}
          />
        )}
        {activeTab === "activity" && <DepartmentActivity departmentId={department.id} />}
        {activeTab === "insights" && <DepartmentInsights department={department} />}
      </div>

      {editOpen && <EditDepartementModal open={editOpen} onOpenChange={setEditOpen} department={department} />}
      {profileOpen && (
        <EditDepartmentProfileModal department={department} open={profileOpen} onOpenChange={setProfileOpen} />
      )}
    </div>
  );
};

export default DepartmentDetailsPage;
