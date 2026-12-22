import ErrorState from "@/components/common/ErrorState";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import CompanyLogoCard from "@/features/settings/components/settings/CompanyLogoCard";
import SettingsPageTitle from "@/features/settings/components/settings/SettingsPageTitle";
import SettingsRow from "@/features/settings/components/settings/SettingsRow";
import SettingsSection from "@/features/settings/components/settings/SettingsSection";
import UnsavedChangesBar from "@/features/settings/components/settings/UnsavedChangesBar";
import { useGetOrganization } from "@/features/settings/hooks/useGetOrganization";
import { useUpdateOrganization } from "@/features/settings/hooks/useUpdateOrganization";
import type { Organization, UpdateOrganizationPayload } from "@/features/settings/types/settings.types";
import { applyServerErrors } from "@/features/settings/utils/formErrors";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth.store";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { Eye } from "lucide-react";
import { useEffect, type ComponentProps } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

const COMPANY_SIZES = [
  { value: "1-10", label: "1–10 employees" },
  { value: "11-50", label: "11–50 employees" },
  { value: "51-200", label: "51–200 employees" },
  { value: "201-500", label: "201–500 employees" },
  { value: "501-1000", label: "501–1,000 employees" },
  { value: "1000+", label: "1,000+ employees" },
];

const INDUSTRIES = [
  "Advertising & Media",
  "Agriculture",
  "Construction",
  "Education",
  "Energy",
  "Financial Services",
  "Healthcare",
  "Hospitality",
  "Logistics",
  "Manufacturing",
  "Professional Services",
  "Real Estate",
  "Retail",
  "Technology",
  "Telecommunications",
];

const optional = (max: number, label: string) => z.string().trim().max(max, `${label} must be ${max} characters or fewer.`);

/* Mirrors the server rules (settings.validator.ts). */
const schema = z.object({
  name: z.string().trim().min(2, "Company name must be at least 2 characters.").max(255),
  industry: optional(100, "Industry"),
  company_size: optional(50, "Company size"),
  email: z.email("Enter a valid email address.").trim().or(z.literal("")),
  phone: optional(20, "Phone number"),
  website: z
    .string()
    .trim()
    .max(255)
    .refine(
      (value) => !value || /^(https?:\/\/)?[\w-]+(\.[\w-]+)+([/?#].*)?$/i.test(value),
      "Enter a website address, e.g. vaadmedia.com."
    ),
  street_address: optional(255, "Street address"),
  city: optional(100, "City"),
  state: optional(100, "State"),
  country: optional(100, "Country"),
});

type Form = z.infer<typeof schema>;
const FIELDS = Object.keys(schema.shape) as (keyof Form)[];

const valuesFrom = (org: Organization): Form => ({
  name: org.name ?? "",
  industry: org.industry ?? "",
  company_size: org.company_size ?? "",
  email: org.email ?? "",
  phone: org.phone ?? "",
  website: org.website ?? "",
  street_address: org.street_address ?? "",
  city: org.city ?? "",
  state: org.state ?? "",
  country: org.country ?? "",
});

const FieldError = ({ message }: { message?: string }) =>
  message ? <p className="mt-1.5 text-xs text-destructive">{message}</p> : null;

const selectClass =
  "h-10 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const Field = (props: ComponentProps<typeof Input>) => (
  <Input {...props} className={cn("h-10 disabled:bg-slate-50 disabled:opacity-100 disabled:text-slate-600", props.className)} />
);

const CompanyDetails = ({ org, canEdit }: { org: Organization; canEdit: boolean }) => {
  const { mutateAsync, isPending } = useUpdateOrganization();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, dirtyFields, isDirty },
  } = useForm<Form>({ resolver: zodResolver(schema), defaultValues: valuesFrom(org) });

  useEffect(() => {
    if (!isDirty) reset(valuesFrom(org));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [org]);

  const onSave = handleSubmit(async (values) => {
    const changed = Object.fromEntries(
      FIELDS.filter((field) => dirtyFields[field]).map((field) => [field, values[field].trim()])
    ) as UpdateOrganizationPayload;
    if (Object.keys(changed).length === 0) return reset(values);

    try {
      const response = await mutateAsync(changed);
      reset(valuesFrom(response.data));
      toast.success("Company details saved");
    } catch (error) {
      toast.error(applyServerErrors(error, setError, FIELDS, "Couldn't save the company details. Please try again."));
    }
  });

  const changedCount = FIELDS.filter((field) => dirtyFields[field]).length;
  const disabled = !canEdit;

  return (
    <form onSubmit={onSave} noValidate className="space-y-6">
      <SettingsSection id="company" title="Company profile" description="Your company's name and what it does.">
        <SettingsRow label="Company name" description="Shown in the sidebar, emails and payslips." htmlFor="name">
          <Field id="name" {...register("name")} disabled={disabled} aria-invalid={Boolean(errors.name)} />
          <FieldError message={errors.name?.message} />
        </SettingsRow>
        <SettingsRow label="Industry" htmlFor="industry">
          <Field id="industry" list="industry-options" {...register("industry")} disabled={disabled} placeholder="e.g. Advertising & Media" />
          <datalist id="industry-options">
            {INDUSTRIES.map((industry) => (
              <option key={industry} value={industry} />
            ))}
          </datalist>
          <FieldError message={errors.industry?.message} />
        </SettingsRow>
        <SettingsRow label="Company size" htmlFor="company_size">
          <select id="company_size" {...register("company_size")} disabled={disabled} className={selectClass}>
            <option value="">Not set</option>
            {COMPANY_SIZES.map((size) => (
              <option key={size.value} value={size.value}>
                {size.label}
              </option>
            ))}
          </select>
        </SettingsRow>
      </SettingsSection>

      <SettingsSection id="contact" title="Contact" description="How employees and partners reach the company.">
        <SettingsRow label="Company email" description="General enquiries, e.g. info@ or hr@." htmlFor="org_email">
          <Field id="org_email" type="email" {...register("email")} disabled={disabled} placeholder="hr@company.com" aria-invalid={Boolean(errors.email)} />
          <FieldError message={errors.email?.message} />
        </SettingsRow>
        <SettingsRow label="Phone" htmlFor="org_phone">
          <Field id="org_phone" type="tel" {...register("phone")} disabled={disabled} placeholder="+234 800 000 0000" aria-invalid={Boolean(errors.phone)} />
          <FieldError message={errors.phone?.message} />
        </SettingsRow>
        <SettingsRow label="Website" htmlFor="website">
          <Field id="website" {...register("website")} disabled={disabled} placeholder="company.com" aria-invalid={Boolean(errors.website)} />
          <FieldError message={errors.website?.message} />
        </SettingsRow>
      </SettingsSection>

      <SettingsSection
        id="address"
        title="Address"
        description="The registered office address."
        footer={`Last updated ${format(new Date(org.updated_at), "d MMM yyyy, HH:mm")}`}
      >
        <SettingsRow label="Street address" htmlFor="street_address">
          <Field id="street_address" {...register("street_address")} disabled={disabled} autoComplete="street-address" />
          <FieldError message={errors.street_address?.message} />
        </SettingsRow>
        <SettingsRow label="City and state" htmlFor="city">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Field id="city" {...register("city")} disabled={disabled} placeholder="City" autoComplete="address-level2" />
              <FieldError message={errors.city?.message} />
            </div>
            <div>
              <Field {...register("state")} disabled={disabled} placeholder="State" aria-label="State" autoComplete="address-level1" />
              <FieldError message={errors.state?.message} />
            </div>
          </div>
        </SettingsRow>
        <SettingsRow label="Country" htmlFor="country">
          <Field id="country" {...register("country")} disabled={disabled} placeholder="Nigeria" autoComplete="country-name" />
          <FieldError message={errors.country?.message} />
        </SettingsRow>
      </SettingsSection>

      {canEdit && (
        <UnsavedChangesBar
          visible={isDirty}
          saving={isPending}
          summary={changedCount === 1 ? "1 field" : `${changedCount} fields`}
          onDiscard={() => reset(valuesFrom(org))}
          onSave={() => void onSave()}
        />
      )}
    </form>
  );
};

const OrganizationSettings = () => {
  const { data, isPending, isError, refetch } = useGetOrganization();
  const role = useAuthStore((state) => state.user?.role);
  // Only admin/HR can change organization settings (enforced on the server).
  const canEdit = role === "admin" || role === "hr";
  const org = data?.data;

  return (
    <div className="auth-enter space-y-6">
      <SettingsPageTitle title="Organization" description="Your company's profile and branding, shared by everyone in the workspace." />

      {!canEdit && (
        <div className="flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900">
          <Eye aria-hidden="true" className="h-4 w-4 shrink-0 text-sky-600" />
          You can view these details. Only admins and HR can change them.
        </div>
      )}

      {isPending ? (
        <div className="space-y-6" aria-busy="true" aria-label="Loading company details">
          <Skeleton className="h-72 w-full rounded-2xl" />
          <Skeleton className="h-96 w-full rounded-2xl" />
        </div>
      ) : isError || !org ? (
        <ErrorState title="Couldn't load the company details" onRetry={() => void refetch()} />
      ) : (
        <>
          <CompanyLogoCard logoUrl={org.logo_url} companyName={org.name} canEdit={canEdit} />
          <CompanyDetails org={org} canEdit={canEdit} />
        </>
      )}
    </div>
  );
};

export default OrganizationSettings;
