import { useState } from "react";
import EmployeeDetailsHeader from "@/features/employees/components/EmployeeDetailsHeader";
import { useGetMyProfile } from "@/features/my-profile/hooks/useGetMyProfile";
import EmployeeEditModal from "@/features/employees/components/EditEmployeeModal/EditEmployeeModal";
import EmployeeDetailsTabs, { type EmployeeDetailsTab } from "@/features/employees/components/EmployeeDetailsTab/EmployeeDetailsTabs";
import EmployeeOverview from "@/features/employees/components/EmployeeDetailsTab/EmployeeOverview";
import MyDocumentsDisplay from "@/features/employees/components/EmployeeDetailsTab/MyDocumentsDisplay";
import ContractTermBanner from "@/features/employees/components/profile/ContractTermBanner";
import ProfileSkeleton from "@/features/employees/components/profile/ProfileSkeleton";
import MySalaryStructure from "@/features/salary/components/MySalaryStructure";
import MyOnboarding from "@/features/onboarding/components/MyOnboarding";

const MyProfile = () => {

    const [open, setOpen] = useState(false);

    const { data: employee, isLoading, isError } = useGetMyProfile();

    const [activeTab, setActiveTab] = useState<EmployeeDetailsTab>("overview");

    if (isLoading) {
        return (
            <div className="mx-auto w-full max-w-7xl">
                <ProfileSkeleton />
            </div>
        );
    }

    if (isError || !employee) {
        return (
            <div className="mx-auto w-full max-w-7xl rounded-2xl border border-border bg-surface px-6 py-16 text-center">
                <h1 className="text-base font-semibold text-foreground">Couldn't load your profile</h1>
                <p className="mt-1 text-sm text-muted">Please refresh the page or try again in a moment.</p>
            </div>
        );
    }

    return (
        <div className="mx-auto w-full max-w-7xl space-y-6">
            <EmployeeDetailsHeader
                employee={employee}
                onEdit={() => setOpen(true)}
                isMyProfile
            />

            <ContractTermBanner employee={employee} />

            <EmployeeDetailsTabs
                activeTab={activeTab}
                onTabChange={setActiveTab}
            />


            {activeTab === "overview" && (
                <EmployeeOverview employee={employee} onEdit={() => setOpen(true)} />
            )}

            {activeTab === "documents" && (
                <MyDocumentsDisplay />
            )}

            {activeTab === "salary" && (
                <MySalaryStructure />
            )}

            {activeTab === "onboarding" && (
                <MyOnboarding />
            )}


            {/* Edit modal: mounted only while open so it always starts from the saved record */}
            {open && (
                <EmployeeEditModal
                    key={employee.id}
                    employee={employee}
                    open={open}
                    onOpenChange={setOpen}
                    isMyProfile
                />
            )}
        </div>
    );
};

export default MyProfile;