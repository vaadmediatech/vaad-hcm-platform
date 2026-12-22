import ConfirmDialog from "@/components/common/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import axios from "axios";
import { ImageUp, Loader2, Trash2, Upload } from "lucide-react";
import { useRef, useState, type DragEvent } from "react";
import { toast } from "sonner";
import fallbackLogo from "@/assets/vaad_icon.jpeg";
import SettingsSection from "./SettingsSection";
import { useRemoveOrganizationLogo, useUploadOrganizationLogo } from "../../hooks/useOrganizationLogo";

interface CompanyLogoCardProps {
  logoUrl: string | null;
  companyName: string;
  canEdit: boolean;
}

const ACCEPTED = ["image/png", "image/jpeg", "image/webp"];
const MAX_BYTES = 2 * 1024 * 1024;

const readDimensions = (file: File) =>
  new Promise<{ width: number; height: number } | null>((resolve) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      resolve({ width: image.naturalWidth, height: image.naturalHeight });
      URL.revokeObjectURL(url);
    };
    image.onerror = () => {
      resolve(null);
      URL.revokeObjectURL(url);
    };
    image.src = url;
  });

/*
 * Company logo: current logo with previews of where it appears, plus upload by
 * click or drag-and-drop, and remove. Read-only for people who can't edit settings.
 */
const CompanyLogoCard = ({ logoUrl, companyName, canEdit }: CompanyLogoCardProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const upload = useUploadOrganizationLogo();
  const remove = useRemoveOrganizationLogo();
  const busy = upload.isPending || remove.isPending;
  const shown = logoUrl ?? fallbackLogo;

  const handleFile = async (file: File | undefined) => {
    if (!file || busy) return;

    if (!ACCEPTED.includes(file.type)) {
      toast.error("Use a PNG, JPG or WEBP image. SVG isn't supported.");
      return;
    }
    if (file.size > MAX_BYTES) {
      toast.error(`That file is ${(file.size / 1024 / 1024).toFixed(1)} MB. The limit is 2 MB.`);
      return;
    }

    const size = await readDimensions(file);
    if (!size) {
      toast.error("We couldn't read that image. Try exporting it again.");
      return;
    }

    try {
      await upload.mutateAsync(file);
      toast.success("Company logo updated");
      if (Math.min(size.width, size.height) < 128) {
        toast.warning(`The image is only ${size.width}×${size.height}px, so it may look blurry. 512px or larger works best.`);
      }
    } catch (error) {
      const message = axios.isAxiosError(error) ? error.response?.data?.message : undefined;
      toast.error(message || "Couldn't upload the logo. Please try again.");
    }
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    if (canEdit) void handleFile(event.dataTransfer.files?.[0]);
  };

  const removeLogo = async () => {
    try {
      await remove.mutateAsync();
      toast.success("Company logo removed");
    } catch {
      toast.error("Couldn't remove the logo. Please try again.");
      return false;
    }
  };

  return (
    <SettingsSection
      id="logo"
      title="Company logo"
      description="Shown in the sidebar, on the sign-in page and on payslips generated from now on."
      bodyClassName="py-5"
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        {/* Upload */}
        <div
          onDragOver={(event) => {
            event.preventDefault();
            if (canEdit) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            "flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-colors",
            dragging ? "border-primary bg-primary/5" : "border-slate-200 bg-slate-50/60"
          )}
        >
          <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-xs bg-[linear-gradient(45deg,#f1f5f9_25%,transparent_25%,transparent_75%,#f1f5f9_75%),linear-gradient(45deg,#f1f5f9_25%,transparent_25%,transparent_75%,#f1f5f9_75%)] bg-[length:12px_12px] bg-[position:0_0,6px_6px]">
            {busy ? (
              <Loader2 className="h-6 w-6 animate-spin text-slate-400" aria-label="Saving" />
            ) : (
              <img src={shown} alt={`${companyName} logo`} className="max-h-full max-w-full object-contain" />
            )}
          </div>

          <p className="mt-4 text-sm font-medium text-foreground">
            {logoUrl ? "Your logo" : "Using the default VAAD logo"}
          </p>

          {canEdit ? (
            <>
              <p className="mt-1 text-xs text-slate-500">
                Drag an image here, or choose a file. PNG with a transparent background works best.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <Button type="button" onClick={() => inputRef.current?.click()} disabled={busy}>
                  {logoUrl ? <Upload aria-hidden="true" /> : <ImageUp aria-hidden="true" />}
                  {logoUrl ? "Replace logo" : "Upload logo"}
                </Button>
                {logoUrl && (
                  <Button type="button" variant="outline" onClick={() => setConfirmRemove(true)} disabled={busy}>
                    <Trash2 aria-hidden="true" /> Remove
                  </Button>
                )}
              </div>
              <p className="mt-3 text-[11px] text-slate-400">PNG, JPG or WEBP · up to 2 MB · square, 512px or larger</p>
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
            </>
          ) : (
            <p className="mt-1 text-xs text-slate-500">Only admins and HR can change the logo.</p>
          )}
        </div>

        {/* Where it appears */}
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Preview</p>

          <div className="flex items-center gap-3 rounded-xl bg-[#0f172a] px-4 py-3">
            <img src={shown} alt="" className="h-9 w-9 shrink-0 rounded-lg bg-white object-contain p-0.5" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">VAAD HCM</p>
              <p className="truncate text-xs text-slate-400">{companyName}</p>
            </div>
            <span className="ml-auto text-[11px] text-slate-500">Sidebar</span>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3">
            <img src={shown} alt="" className="h-8 max-w-40 object-contain" />
            <span className="text-[11px] text-slate-400">Sign-in page</span>
          </div>

          <div className="flex items-center gap-3 rounded-xl bg-[#172033] px-4 py-3">
            <span className="flex h-10 w-28 items-center justify-center rounded-md bg-white px-2">
              <img src={shown} alt="" className="max-h-7 max-w-full object-contain" />
            </span>
            <span className="ml-auto text-right">
              <span className="block text-sm font-semibold text-white">Payslip</span>
              <span className="block text-[11px] text-slate-400">PNG or JPG only</span>
            </span>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmRemove}
        onOpenChange={setConfirmRemove}
        title="Remove the company logo?"
        description="The app and new payslips go back to the default VAAD logo. Payslips already generated keep the logo they were created with."
        confirmLabel="Remove logo"
        pendingLabel="Removing…"
        onConfirm={removeLogo}
      />
    </SettingsSection>
  );
};

export default CompanyLogoCard;
