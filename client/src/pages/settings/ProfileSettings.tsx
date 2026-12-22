import ErrorState from "@/components/common/ErrorState";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { roleLabels } from "@/components/layout/sidebar/sidebar.data";
import { EMPLOYMENT_TYPE_LABELS } from "@/features/employees/constants/employeeProfile";
import type { Employee } from "@/features/employees/types/employee.types";
import { useGetMyProfile } from "@/features/my-profile/hooks/useGetMyProfile";
import ProfileIdentityCard from "@/features/settings/components/settings/ProfileIdentityCard";
import SettingsPageTitle from "@/features/settings/components/settings/SettingsPageTitle";
import SettingsRow from "@/features/settings/components/settings/SettingsRow";
import SettingsSection from "@/features/settings/components/settings/SettingsSection";
import UnsavedChangesBar from "@/features/settings/components/settings/UnsavedChangesBar";
import { useUpdateMyProfile } from "@/features/settings/hooks/useUpdateMyProfile";
import type { UpdateMyProfilePayload } from "@/features/settings/types/settings.types";
import { applyServerErrors } from "@/features/settings/utils/formErrors";
import { useAuthStore } from "@/store/auth.store";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { ArrowUpRight, Lock } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";

/* Mirrors the server rules (settings.validator.ts). */
const nameField = (label: string) =>
  z.string().trim().min(2, `${label} must be at least 2 characters.`).max(50, `${label} must be 50 characters or fewer.`);

const profileSchema = z.object({
  first_name: nameField("First name"),
  middle_name: nameField("Middle name").or(z.literal("")),
  last_name: nameField("Last name"),
  phone: z
    .string()
    .trim()
    .regex(/^(\+234|0)[789][01]\d{8}$/, "Use a Nigerian number, e.g. 08031234567 or +2348031234567.")
    .or(z.literal("")),
  email: z.email("Enter a valid email address.").trim(),
  job_title: z.string().trim().max(100, "Job title must be 100 characters or fewer."),
});

type ProfileForm = z.infer<typeof profileSchema>;
const FIELDS = ["first_name", "middle_name", "last_name", "phone", "email", "job_title"] as const;

const valuesFrom = (profile: Employee): ProfileForm => ({
  first_name: profile.personal.first_name ?? "",
  middle_name: profile.personal.middle_name ?? "",
  last_name: profile.personal.last_name ?? "",
  phone: profile.personal.phone ?? "",
  email: profile.personal.email ?? "",
  job_title: profile.employment.job_title ?? "",
});

const FieldError = ({ message }: { message?: string }) =>
  message ? <p className="mt-1.5 text-xs text-destructive">{message}</p> : null;

const ManagedByHr = ({ value }: { value: ReactNode }) => (
  <div className="flex h-10 items-center justify-between gap-3 rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 text-sm text-slate-700">
    <span className="truncate">{value}</span>
    <span className="flex shrink-0 items-center gap-1 text-xs text-slate-400">
      <Lock aria-hidden="true" className="h-3 w-3" /> Managed by HR
    </span>
  </div>
);

const ReadOnly = ({ label, value }: { label: string; value: ReactNode }) => (
  <div className="min-w-0">
    <dt className="text-xs font-medium text-slate-500">{label}</dt>
    <dd className="mt-1 truncate text-sm text-slate-900">{value || <span className="text-slate-400">Not set</span>}</dd>
  </div>
);

const ProfileDetails = ({ profile }: { profile: Employee }) => {
  const role = useAuthStore((state) => state.user?.role);
  const isHrStaff = role === "admin" || role === "hr";
  const { mutateAsync, isPending } = useUpdateMyProfile();

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, dirtyFields, isDirty },
  } = useForm<ProfileForm>({ resolver: zodResolver(profileSchema), defaultValues: valuesFrom(profile) });

  // Fresh server data (e.g. after a save) becomes the new baseline, unless the user is mid-edit.
  useEffect(() => {
    if (!isDirty) reset(valuesFrom(profile));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile]);

  const onSave = handleSubmit(async (values) => {
    const changed = Object.fromEntries(
      FIELDS.filter((field) => dirtyFields[field]).map((field) => [field, values[field].trim()])
    ) as UpdateMyProfilePayload;

    if (!isHrStaff) {
      delete changed.email;
      delete changed.job_title;
    }
    if (Object.keys(changed).length === 0) return reset(values);

    try {
      await mutateAsync(changed);
      reset(values);
      toast.success("Profile saved");
    } catch (error) {
      toast.error(applyServerErrors(error, setError, FIELDS, "Couldn't save your profile. Please try again."));
    }
  });

  const changedCount = FIELDS.filter((field) => dirtyFields[field]).length;
  const { employment } = profile;

  return (
    <form onSubmit={onSave} noValidate className="space-y-6">
      <SettingsSection
        id="personal-details"
        title="Personal details"
        description="How your name and contact details appear to colleagues."
      >
        <SettingsRow label="Full name" description="Middle name is optional." htmlFor="first_name">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <Input id="first_name" {...register("first_name")} autoComplete="given-name" placeholder="First" aria-invalid={Boolean(errors.first_name)} className="h-10" />
              <FieldError message={errors.first_name?.message} />
            </div>
            <div>
              <Input id="middle_name" {...register("middle_name")} autoComplete="additional-name" placeholder="Middle" aria-label="Middle name" aria-invalid={Boolean(errors.middle_name)} className="h-10" />
              <FieldError message={errors.middle_name?.message} />
            </div>
            <div>
              <Input id="last_name" {...register("last_name")} autoComplete="family-name" placeholder="Last" aria-label="Last name" aria-invalid={Boolean(errors.last_name)} className="h-10" />
              <FieldError message={errors.last_name?.message} />
            </div>
          </div>
        </SettingsRow>

        <SettingsRow label="Phone number" description="So HR and your team can reach you." htmlFor="phone">
          <Input id="phone" type="tel" {...register("phone")} autoComplete="tel" placeholder="08031234567" aria-invalid={Boolean(errors.phone)} className="h-10" />
          <FieldError message={errors.phone?.message} />
        </SettingsRow>

        <SettingsRow
          label="Sign-in email"
          description={isHrStaff ? "You use this to sign in and receive emails." : "You use this to sign in. Ask HR to change it."}
          htmlFor={isHrStaff ? "email" : undefined}
        >
          {isHrStaff ? (
            <>
              <Input id="email" type="email" {...register("email")} autoComplete="email" aria-invalid={Boolean(errors.email)} className="h-10" />
              <FieldError message={errors.email?.message} />
            </>
          ) : (
            <ManagedByHr value={profile.personal.email} />
          )}
        </SettingsRow>

        <SettingsRow label="Job title" htmlFor={isHrStaff ? "job_title" : undefined}>
          {isHrStaff ? (
            <>
              <Input id="job_title" {...register("job_title")} placeholder="e.g. HR Manager" aria-invalid={Boolean(errors.job_title)} className="h-10" />
              <FieldError message={errors.job_title?.message} />
            </>
          ) : (
            <ManagedByHr value={employment.job_title || "Not set"} />
          )}
        </SettingsRow>
      </SettingsSection>

      <SettingsSection
        id="work-information"
        title="Work information"
        description="Kept up to date by HR from your employee record."
        action={
          <Link to="/profile" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
            View full profile <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
          </Link>
        }
        bodyClassName="py-5"
      >
        <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
          <ReadOnly label="System role" value={roleLabels[employment.role]} />
          <ReadOnly label="Employment type" value={EMPLOYMENT_TYPE_LABELS[employment.employment_type] ?? employment.employment_type} />
          <ReadOnly label="Department" value={employment.departments.map((d) => d.name).join(", ")} />
          <ReadOnly label="Manager" value={employment.manager?.name} />
          <ReadOnly label="Start date" value={employment.hire_date ? format(new Date(employment.hire_date), "d MMM yyyy") : null} />
          <ReadOnly label="Work email" value={employment.work_email} />
        </dl>
      </SettingsSection>

      <UnsavedChangesBar
        visible={isDirty}
        saving={isPending}
        summary={changedCount === 1 ? "1 field" : `${changedCount} fields`}
        onDiscard={() => reset(valuesFrom(profile))}
        onSave={() => void onSave()}
      />
    </form>
  );
};

const ProfileSettings = () => {
  const { data: profile, isPending, isError, refetch } = useGetMyProfile();

  return (
    <div className="auth-enter">
      <SettingsPageTitle title="Profile" description="Your photo and personal details. Colleagues see these across the app." />

      {isPending ? (
        <div className="space-y-6" aria-busy="true" aria-label="Loading your profile">
          <Skeleton className="h-64 w-full rounded-2xl" />
          <Skeleton className="h-80 w-full rounded-2xl" />
        </div>
      ) : isError || !profile ? (
        <ErrorState title="Couldn't load your profile" onRetry={() => void refetch()} />
      ) : (
        <div className="space-y-6">
          <ProfileIdentityCard profile={profile} />
          <ProfileDetails profile={profile} />
        </div>
      )}
    </div>
  );
};

export default ProfileSettings;
