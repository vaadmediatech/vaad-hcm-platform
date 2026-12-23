import { formatShortDate } from "@/utils/date";
import { BriefcaseBusiness, ContactRound, UserRound } from "lucide-react";
import { EMPLOYEE_ROLE_LABELS, EMPLOYMENT_TYPE_LABELS, isFixedTerm } from "../../constants/employeeProfile";
import type { Employee } from "../../types/employee.types";
import { genderLabel } from "../../utils/gender";
import ProfileSection, { DetailItem, DetailList } from "../profile/ProfileSection";
import {
  BankDetailsCard,
  EmergencyContactCard,
  ProfileCompletenessCard,
  ReportsToCard,
} from "../profile/ProfileSideCards";

interface EmployeeOverviewProps {
  employee: Employee;
  /** Opens the edit dialog; omit when the viewer can't edit. */
  onEdit?: () => void;
}

const date = (value: string | null | undefined) => (value ? formatShortDate(value) : null);

const yesNo = (value: boolean | undefined) =>
  value === undefined ? null : value ? "Yes" : "No";

/* Profile overview: detail sections on the left, quick facts on the right. */
const EmployeeOverview = ({ employee, onEdit }: EmployeeOverviewProps) => {
  const { personal, employment, next_of_kin } = employee;
  const location = [personal.city, personal.state_of_residence].filter(Boolean).join(", ");

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0 space-y-6">
        <ProfileSection
          title="Employment"
          description="Role, team and key dates"
          icon={BriefcaseBusiness}
          onEdit={onEdit}
        >
          <DetailList columns={3}>
            <DetailItem label="Employee ID" value={employee.employee_code} copyValue={employee.employee_code} mono />
            <DetailItem label="Job title" value={employment.job_title} />
            <DetailItem
              label="Department"
              value={employment.departments?.map((department) => department.name).join(", ")}
            />
            <DetailItem label="Employment type" value={EMPLOYMENT_TYPE_LABELS[employment.employment_type] ?? employment.employment_type} />
            <DetailItem label="System role" value={EMPLOYEE_ROLE_LABELS[employment.role] ?? employment.role} />
            <DetailItem label="Work email" value={employment.work_email} copyValue={employment.work_email} />
            <DetailItem label="Hire date" value={date(employment.hire_date)} />
            <DetailItem label="Probation ends" value={date(employment.probation_end_date)} />
            {isFixedTerm(employment.employment_type) && (
              <DetailItem
                label={employment.employment_type === "intern" ? "Internship ends" : "Contract ends"}
                value={date(employment.contract_end_date)}
              />
            )}
            {employment.date_exited ? (
              <DetailItem label="Exit date" value={date(employment.date_exited)} />
            ) : (
              <DetailItem label="Owns a personal computer" value={yesNo(employment.owns_personal_computer)} />
            )}
            {employment.job_description && (
              <DetailItem
                label="Job description"
                wide
                value={<span className="whitespace-pre-line text-muted">{employment.job_description}</span>}
              />
            )}
          </DetailList>
        </ProfileSection>

        <ProfileSection
          title="Personal details"
          description="Identity and contact information"
          icon={UserRound}
          onEdit={onEdit}
        >
          <DetailList columns={3}>
            <DetailItem label="First name" value={personal.first_name} />
            <DetailItem label="Middle name" value={personal.middle_name} />
            <DetailItem label="Last name" value={personal.last_name} />
            <DetailItem label="Gender" value={genderLabel(personal.gender)} />
            <DetailItem label="Date of birth" value={date(personal.date_of_birth)} />
            <DetailItem label="Nationality" value={personal.nationality} />
            <DetailItem label="Personal email" value={personal.email} copyValue={personal.email} />
            <DetailItem label="Phone" value={personal.phone} copyValue={personal.phone} mono />
            <DetailItem label="Alternate phone" value={personal.alternate_phone} copyValue={personal.alternate_phone} mono />
            <DetailItem label="Location" value={location} />
            <DetailItem label="Residential address" value={personal.residential_address} wide />
          </DetailList>
        </ProfileSection>

        <ProfileSection
          title="Next of kin"
          description="Who to contact on the employee's behalf"
          icon={ContactRound}
          onEdit={onEdit}
        >
          <DetailList columns={3}>
            <DetailItem label="Name" value={next_of_kin.name} />
            <DetailItem label="Relationship" value={next_of_kin.relationship && <span className="capitalize">{next_of_kin.relationship}</span>} />
            <DetailItem label="Phone" value={next_of_kin.phone} copyValue={next_of_kin.phone} mono />
            <DetailItem label="Email" value={next_of_kin.email} copyValue={next_of_kin.email} />
            <DetailItem label="Address" value={next_of_kin.address} wide />
          </DetailList>
        </ProfileSection>
      </div>

      <aside className="min-w-0 space-y-6" aria-label="Profile summary">
        <ProfileCompletenessCard employee={employee} onEdit={onEdit} />
        <ReportsToCard employee={employee} />
        <EmergencyContactCard employee={employee} />
        <BankDetailsCard employee={employee} />
      </aside>
    </div>
  );
};

export default EmployeeOverview;
