import ConfirmDialog from "@/components/common/ConfirmDialog";
import PersonAvatar from "@/components/common/PersonAvatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { roleLabels } from "@/components/layout/sidebar/sidebar.data";
import { EMPLOYEE_STATUS_META } from "@/features/employees/constants/employeeProfile";
import type { Employee } from "@/features/employees/types/employee.types";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { Building2, CalendarDays, Camera, Hash, ImageUp, Loader2, Mail, Trash2, UserRound } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { useUpdateMyProfileAvatar } from "../../hooks/useUpdateMyProfileAvatar";
import { useRemoveMyProfileAvatar } from "../../hooks/useSettingsData";
import { resizeToSquare } from "../../utils/resizeImage";

const ACCEPTED = ["image/png", "image/jpeg", "image/webp"];
const MAX_SOURCE_BYTES = 15 * 1024 * 1024;

const Meta = ({ icon, children }: { icon: ReactNode; children: ReactNode }) => (
  <li className="flex min-w-0 items-center gap-2 text-sm text-slate-600">
    <span className="shrink-0 text-slate-400">{icon}</span>
    <span className="truncate">{children}</span>
  </li>
);

/* Who you are at a glance: photo (with change/remove), name, role and key work facts. */
const ProfileIdentityCard = ({ profile }: { profile: Employee }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const upload = useUpdateMyProfileAvatar();
  const remove = useRemoveMyProfileAvatar();
  const busy = upload.isPending || remove.isPending;

  const { personal, employment } = profile;
  const status = EMPLOYEE_STATUS_META[employment.status] ?? EMPLOYEE_STATUS_META.active;
  const departments = employment.departments.map((d) => d.name).join(", ");

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (!ACCEPTED.includes(file.type)) {
      toast.error("Use a JPG, PNG or WEBP image.");
      return;
    }
    if (file.size > MAX_SOURCE_BYTES) {
      toast.error("That image is over 15 MB. Choose a smaller one.");
      return;
    }

    try {
      const resized = await resizeToSquare(file);
      await upload.mutateAsync(resized);
      toast.success("Profile photo updated");
    } catch (error) {
      toast.error(
        error instanceof Error && error.message.startsWith("Couldn't")
          ? error.message
          : "Couldn't update your photo. Please try again."
      );
    }
  };

  const removePhoto = async () => {
    try {
      await remove.mutateAsync();
      toast.success("Profile photo removed");
    } catch {
      toast.error("Couldn't remove your photo. Please try again.");
      return false;
    }
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      {/* Brand band */}
      <div className="h-24 bg-[linear-gradient(120deg,#0b2a3f_0%,#1078A9_60%,#38a3d1_100%)] sm:h-28" aria-hidden="true">
        <div className="h-full w-full bg-[radial-gradient(circle_at_85%_20%,rgba(255,255,255,0.18),transparent_45%)]" />
      </div>

      <div className="px-5 pb-6 sm:px-6">
        <div className="-mt-12 flex flex-col gap-4 sm:-mt-14 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            {/* Photo */}
            <div className="relative w-fit">
              <div className="rounded-full bg-white p-1 shadow-md">
                <PersonAvatar
                  firstName={personal.first_name}
                  lastName={personal.last_name}
                  avatarUrl={profile.avatar_url}
                  size="2xl"
                  alt={`${profile.full_name}'s profile photo`}
                  fallbackClassName="bg-primary/10 text-primary"
                />
              </div>
              {busy && (
                <span className="absolute inset-1 flex items-center justify-center rounded-full bg-slate-900/45">
                  <Loader2 aria-label="Saving photo" className="h-6 w-6 animate-spin text-white" />
                </span>
              )}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    disabled={busy}
                    aria-label="Change profile photo"
                    className="absolute right-0.5 bottom-0.5 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-slate-900 text-white shadow transition hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60"
                  >
                    <Camera aria-hidden="true" className="h-4 w-4" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-48">
                  <DropdownMenuItem className="cursor-pointer gap-2" onSelect={() => inputRef.current?.click()}>
                    <ImageUp aria-hidden="true" /> {profile.avatar_url ? "Upload a new photo" : "Upload a photo"}
                  </DropdownMenuItem>
                  {profile.avatar_url && (
                    <DropdownMenuItem
                      variant="destructive"
                      className="cursor-pointer gap-2"
                      onSelect={() => setConfirmRemove(true)}
                    >
                      <Trash2 aria-hidden="true" /> Remove photo
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
              <input
                ref={inputRef}
                type="file"
                accept={ACCEPTED.join(",")}
                className="sr-only"
                tabIndex={-1}
                aria-hidden="true"
                onChange={(event) => {
                  void handleFile(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
            </div>

            <div className="min-w-0 pb-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-xl font-semibold text-slate-900">{profile.full_name}</h2>
                <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium", status.pill)}>
                  <span className={cn("h-1.5 w-1.5 rounded-full", status.dot)} aria-hidden="true" />
                  {status.label}
                </span>
              </div>
              <p className="mt-0.5 text-sm text-slate-600">
                {employment.job_title || "No job title yet"}
                <span className="mx-1.5 text-slate-300">·</span>
                {roleLabels[employment.role]}
              </p>
            </div>
          </div>

          <p className="text-xs text-slate-400 sm:pb-2">JPG, PNG or WEBP. We crop it to a square.</p>
        </div>

        <ul className="mt-5 grid gap-x-6 gap-y-2.5 border-t border-slate-100 pt-5 sm:grid-cols-2 xl:grid-cols-3">
          <Meta icon={<Mail className="h-4 w-4" aria-hidden="true" />}>{personal.email}</Meta>
          <Meta icon={<Hash className="h-4 w-4" aria-hidden="true" />}>
            Employee ID {profile.employee_code || "not assigned"}
          </Meta>
          <Meta icon={<Building2 className="h-4 w-4" aria-hidden="true" />}>{departments || "No department"}</Meta>
          <Meta icon={<UserRound className="h-4 w-4" aria-hidden="true" />}>
            {employment.manager ? `Reports to ${employment.manager.name}` : "No manager assigned"}
          </Meta>
          <Meta icon={<CalendarDays className="h-4 w-4" aria-hidden="true" />}>
            {employment.hire_date ? `Joined ${format(new Date(employment.hire_date), "d MMM yyyy")}` : "Start date not set"}
          </Meta>
        </ul>
      </div>

      <ConfirmDialog
        open={confirmRemove}
        onOpenChange={setConfirmRemove}
        title="Remove your profile photo?"
        description="Your initials will show instead, everywhere in the app."
        confirmLabel="Remove photo"
        pendingLabel="Removing…"
        onConfirm={removePhoto}
      />
    </section>
  );
};

export default ProfileIdentityCard;
