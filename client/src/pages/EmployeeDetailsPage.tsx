import { Button } from "@/components/ui/button";
import EmployeeEditModal from "@/features/employees/components/EditEmployeeModal/EditEmployeeModal";
import EmployeeDetailsHeader from "@/features/employees/components/EmployeeDetailsHeader";
import EmployeeDetailsTabs, {
  type EmployeeDetailsTab,
} from "@/features/employees/components/EmployeeDetailsTab/EmployeeDetailsTabs";
import EmployeeDocuments from "@/features/employees/components/EmployeeDetailsTab/EmployeeDocuments";
import EmployeeOnboardingPanel from "@/features/onboarding/components/EmployeeOnboardingPanel";
import EmployeeOverview from "@/features/employees/components/EmployeeDetailsTab/EmployeeOverview";
import EmployeeSalaryStructure from "@/features/employees/components/EmployeeDetailsTab/EmployeeSalaryStructure";
import ContractTermBanner from "@/features/employees/components/profile/ContractTermBanner";
import ProfileSkeleton from "@/features/employees/components/profile/ProfileSkeleton";
import { useEmployeeDetails } from "@/features/employees/hooks/useEmployeeDetails";
import { useAuthStore } from "@/store/auth.store";
import { ArrowLeft, UserX } from "lucide-react";
import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";

const TABS: EmployeeDetailsTab[] = ["overview", "documents", "salary", "onboarding"];

const BackLink = () => (
  <Link
    to="/employees"
    className="inline-flex items-center gap-1.5 rounded text-sm font-medium text-muted transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
  >
    <ArrowLeft aria-hidden="true" className="h-4 w-4" />
    All employees
  </Link>
);

const EmployeeDetailsPage = () => {
  const { employeeId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [editOpen, setEditOpen] = useState(false);

  const { data: employee, isLoading, isError, refetch } = useEmployeeDetails(employeeId);
  const role = useAuthStore((state) => state.user?.role);

  // Documents, compensation and onboarding are HR-only views.
  const canViewAllTabs = role === "admin" || role === "hr";

  const requested = searchParams.get("tab") as EmployeeDetailsTab | null;
  const activeTab: EmployeeDetailsTab =
    canViewAllTabs && requested && TABS.includes(requested) ? requested : "overview";

  const setTab = (tab: EmployeeDetailsTab) =>
    setSearchParams(tab === "overview" ? {} : { tab }, { replace: true });

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-7xl space-y-4">
        <BackLink />
        <ProfileSkeleton />
      </div>
    );
  }

  if (isError || !employee) {
    return (
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4">
        <BackLink />
        <div className="flex flex-col items-center rounded-2xl border border-border bg-surface px-6 py-16 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-muted">
            <UserX aria-hidden="true" className="h-5.5 w-5.5" />
          </span>
          <h1 className="mt-4 text-base font-semibold text-foreground">
            {isError ? "Couldn't load this profile" : "Employee not found"}
          </h1>
          <p className="mt-1 max-w-sm text-sm text-muted">
            {isError
              ? "The profile may not exist, or you may not have access to it."
              : "This employee may have been removed, or the link is incorrect."}
          </p>
          <div className="mt-5 flex gap-2">
            {isError && (
              <Button variant="outline" size="lg" className="px-4" onClick={() => refetch()}>
                Try again
              </Button>
            )}
            <Button size="lg" className="px-4" asChild>
              <Link to="/employees">Back to employees</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <BackLink />

      <EmployeeDetailsHeader employee={employee} onEdit={() => setEditOpen(true)} />

      <ContractTermBanner
        employee={employee}
        onEdit={canViewAllTabs ? () => setEditOpen(true) : undefined}
      />

      {canViewAllTabs && <EmployeeDetailsTabs activeTab={activeTab} onTabChange={setTab} />}

      <div
        role={canViewAllTabs ? "tabpanel" : undefined}
        id={`profile-panel-${activeTab}`}
        aria-labelledby={canViewAllTabs ? `profile-tab-${activeTab}` : undefined}
      >
        {activeTab === "overview" && (
          <EmployeeOverview
            employee={employee}
            onEdit={canViewAllTabs ? () => setEditOpen(true) : undefined}
          />
        )}
        {activeTab === "documents" && <EmployeeDocuments employee={employee} />}
        {activeTab === "salary" && <EmployeeSalaryStructure employeeId={employee.id} />}
        {activeTab === "onboarding" && (
          <EmployeeOnboardingPanel employeeId={employee.id} employeeName={employee.full_name} />
        )}
      </div>

      {editOpen && (
        <EmployeeEditModal
          key={employee.id}
          employee={employee}
          open={editOpen}
          onOpenChange={setEditOpen}
        />
      )}
    </div>
  );
};

export default EmployeeDetailsPage;
