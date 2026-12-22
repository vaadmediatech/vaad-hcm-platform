import ConfirmDialog from "@/components/common/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Field, FieldGroup } from "@/features/employees/components/EditEmployeeModal/FormParts";
import { inputClass, selectClass, textareaClass } from "@/features/employees/components/EditEmployeeModal/formStyles";
import { cn } from "@/lib/utils";
import { BookOpenText, FileUp, Link2, Loader2, UploadCloud, X } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useOnboardingConfig, useSaveOnboardingMaterial } from "../hooks/useOnboarding";
import type { MaterialSource, OnboardingMaterial, OnboardingMaterialType, OnboardingSection } from "../types/onboarding.types";
import { SECTION_META, SECTION_ORDER, TYPE_META, apiErrorMessage, typeFromUrl } from "../utils/onboardingDisplay";

interface MaterialDialogProps {
  /** Leave out to add a new material. */
  material?: OnboardingMaterial;
  defaultSection?: OnboardingSection;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type Errors = Partial<Record<"title" | "url" | "body" | "file" | "estimatedMinutes", string>>;

const MAX_FILE_MB = 90;

const SOURCES: Array<{ id: MaterialSource; label: string; hint: string; icon: typeof Link2 }> = [
  { id: "LINK", label: "Link", hint: "Google Doc, Slides, video…", icon: Link2 },
  { id: "FILE", label: "Upload a file", hint: `PDF, slides, video (${MAX_FILE_MB} MB max)`, icon: FileUp },
  { id: "PAGE", label: "Write a page", hint: "Short text, written here", icon: BookOpenText },
];

const typeFromFile = (file: File): OnboardingMaterialType => {
  if (file.type.startsWith("video/")) return "VIDEO";
  if (/\.(pptx?|key|odp)$/i.test(file.name)) return "SLIDES";
  return "DOCUMENT";
};

const sizeLabel = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

/* Add or edit a library material. Mount only while open: it starts from the material given. */
const MaterialDialog = ({ material, defaultSection = "COMPANY", open, onOpenChange }: MaterialDialogProps) => {
  const editing = !!material;
  const [title, setTitle] = useState(material?.title ?? "");
  const [description, setDescription] = useState(material?.description ?? "");
  const [section, setSection] = useState<OnboardingSection>(material?.section ?? defaultSection);
  const [source, setSource] = useState<MaterialSource>(material?.source ?? "LINK");
  const [type, setType] = useState<OnboardingMaterialType>(material && material.type !== "PAGE" ? material.type : "DOCUMENT");
  const [url, setUrl] = useState(material?.url ?? "");
  const [body, setBody] = useState(material?.body ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [minutes, setMinutes] = useState(material?.estimatedMinutes ? String(material.estimatedMinutes) : "");
  const [isRequired, setIsRequired] = useState(material?.isRequired ?? true);
  const [signOff, setSignOff] = useState(material?.requiresAcknowledgement ?? defaultSection === "POLICIES");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [dirty, setDirty] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const save = useSaveOnboardingMaterial();
  const { data: config } = useOnboardingConfig();
  // Uploads need cloud storage; keep an existing file usable either way.
  const uploadsOff = config?.fileUploads === false && material?.source !== "FILE";
  const touch = () => {
    setDirty(true);
    setFormError(null);
  };

  const pickFile = (next: File | null) => {
    if (!next) return;
    if (next.size > MAX_FILE_MB * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, file: `That file is over ${MAX_FILE_MB} MB. Upload it to Google Drive and add a link instead.` }));
      return;
    }
    setFile(next);
    setType(typeFromFile(next));
    if (!title.trim()) setTitle(next.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "));
    setErrors((prev) => ({ ...prev, file: undefined }));
    touch();
  };

  const validate = (): Errors => {
    const found: Errors = {};
    if (!title.trim()) found.title = "Give the material a title.";
    if (source === "LINK") {
      if (!url.trim()) found.url = "Paste the link.";
      else if (!/^https?:\/\/\S+\.\S+/i.test(url.trim())) found.url = "Enter a full link starting with https://";
    }
    if (source === "PAGE" && !body.trim()) found.body = "Write the page content.";
    if (source === "FILE" && !file && material?.source !== "FILE") found.file = "Choose a file to upload.";
    if (minutes && (!/^\d+$/.test(minutes) || Number(minutes) < 1 || Number(minutes) > 600)) {
      found.estimatedMinutes = "Use whole minutes between 1 and 600.";
    }
    return found;
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) {
      document.getElementById(`material-${Object.keys(found)[0]}`)?.focus();
      return;
    }

    const formData = new FormData();
    formData.append("title", title.trim());
    formData.append("description", description.trim());
    formData.append("section", section);
    formData.append("type", source === "PAGE" ? "PAGE" : type);
    formData.append("isRequired", String(isRequired));
    formData.append("requiresAcknowledgement", String(signOff));
    formData.append("estimatedMinutes", minutes);
    if (source === "LINK") formData.append("url", url.trim());
    if (source === "PAGE") formData.append("body", body.trim());
    if (source === "FILE" && file) formData.append("document", file);

    try {
      await save.mutateAsync({ id: material?.id, formData });
      toast.success(editing ? "Material updated" : "Material added", {
        description: "Everyone still onboarding sees the change straight away.",
      });
      onOpenChange(false);
    } catch (error) {
      setFormError(apiErrorMessage(error, "Couldn't save the material."));
    }
  };

  const requestClose = () => {
    if (save.isPending) return;
    if (dirty) setConfirmDiscard(true);
    else onOpenChange(false);
  };

  const a11y = (name: keyof Errors) =>
    errors[name] ? { "aria-invalid": true as const, "aria-describedby": `material-${name}-error` } : {};

  return (
    <>
      <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : requestClose())}>
        <DialogContent size="lg" className="overflow-hidden p-0">
          <div className="border-b border-slate-200 bg-slate-50 px-6 py-5 pr-12">
            <DialogTitle className="text-base font-semibold text-foreground">{editing ? "Edit material" : "Add material"}</DialogTitle>
            <DialogDescription className="mt-0.5 text-xs text-slate-500">
              Materials appear in every new hire's checklist, in the order you set.
            </DialogDescription>
          </div>

          <form onSubmit={submit} noValidate onChange={touch} className="flex min-h-0 flex-1 flex-col">
            <DialogBody className="space-y-5 bg-slate-50/60 px-6 py-5">
              {formError && (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                  {formError}
                </div>
              )}

              <FieldGroup title="About it">
                <Field name="title" id="material-title" label="Title" required errors={errors} className="sm:col-span-2">
                  <input
                    id="material-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    maxLength={200}
                    placeholder="e.g. Staff Conduct Policy"
                    className={inputClass}
                    {...a11y("title")}
                  />
                </Field>
                <Field name="description" id="material-description" label="Short description" errors={errors} className="sm:col-span-2" hint="One line on what they'll learn.">
                  <input
                    id="material-description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    maxLength={500}
                    placeholder="How we treat clients and colleagues"
                    className={inputClass}
                  />
                </Field>
                <Field name="section" id="material-section" label="Section" errors={errors}>
                  <select
                    id="material-section"
                    value={section}
                    onChange={(e) => {
                      const next = e.target.value as OnboardingSection;
                      setSection(next);
                      if (!editing && next === "POLICIES") setSignOff(true);
                    }}
                    className={selectClass}
                  >
                    {SECTION_ORDER.map((id) => (
                      <option key={id} value={id}>
                        {SECTION_META[id].label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field name="estimatedMinutes" id="material-estimatedMinutes" label="Time to complete" errors={errors} hint="Minutes, optional.">
                  <input
                    id="material-estimatedMinutes"
                    inputMode="numeric"
                    value={minutes}
                    onChange={(e) => setMinutes(e.target.value.replace(/[^\d]/g, ""))}
                    placeholder="15"
                    className={inputClass}
                    {...a11y("estimatedMinutes")}
                  />
                </Field>
              </FieldGroup>

              <FieldGroup title="Content">
                <div className="sm:col-span-2">
                  <div role="radiogroup" aria-label="Where the content lives" className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {SOURCES.map((option) => {
                      const Icon = option.icon;
                      const checked = source === option.id;
                      const disabled = option.id === "FILE" && uploadsOff;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          role="radio"
                          aria-checked={checked}
                          disabled={disabled}
                          title={disabled ? "File storage isn't set up on this server" : undefined}
                          onClick={() => {
                            setSource(option.id);
                            touch();
                          }}
                          className={cn(
                            "flex items-start gap-2.5 rounded-lg border p-3 text-left transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/10",
                            checked ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-slate-200 bg-white hover:border-slate-300",
                            disabled && "cursor-not-allowed opacity-50 hover:border-slate-200"
                          )}
                        >
                          <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", checked ? "text-primary" : "text-slate-400")} aria-hidden="true" />
                          <span>
                            <span className="block text-sm font-medium text-foreground">{option.label}</span>
                            <span className="block text-xs text-slate-500">{disabled ? "Not available: file storage isn't set up. Use a link." : option.hint}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {source === "LINK" && (
                  <Field name="url" id="material-url" label="Link" required errors={errors} className="sm:col-span-2" hint="Make sure everyone at VAAD can open it (for Google files: anyone with the link, or the company).">
                    <input
                      id="material-url"
                      type="url"
                      value={url}
                      onChange={(e) => {
                        setUrl(e.target.value);
                        if (e.target.value.trim()) setType(typeFromUrl(e.target.value.trim()));
                      }}
                      placeholder="https://docs.google.com/…"
                      className={inputClass}
                      {...a11y("url")}
                    />
                  </Field>
                )}

                {source === "FILE" && (
                  <div className="sm:col-span-2">
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragging(true);
                      }}
                      onDragLeave={() => setDragging(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragging(false);
                        pickFile(e.dataTransfer.files?.[0] ?? null);
                      }}
                      className={cn(
                        "flex flex-col items-center justify-center rounded-lg border-2 border-dashed px-4 py-6 text-center transition-colors",
                        dragging ? "border-primary bg-primary/5" : errors.file ? "border-red-300 bg-red-50/40" : "border-slate-300 bg-white"
                      )}
                    >
                      {file || material?.source === "FILE" ? (
                        <div className="flex w-full items-center gap-3 text-left">
                          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-50 text-sky-700" aria-hidden="true">
                            <FileUp className="h-5 w-5" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium text-foreground">{file ? file.name : "Current file"}</span>
                            <span className="block text-xs text-slate-500">{file ? sizeLabel(file.size) : "Upload a new file to replace it."}</span>
                          </span>
                          <Button type="button" variant="outline" size="sm" onClick={() => fileInput.current?.click()}>
                            Replace
                          </Button>
                          {file && (
                            <Button type="button" variant="ghost" size="icon" className="h-8 w-8" aria-label="Remove the chosen file" onClick={() => setFile(null)}>
                              <X className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      ) : (
                        <>
                          <UploadCloud className="h-6 w-6 text-slate-400" aria-hidden="true" />
                          <p className="mt-2 text-sm text-slate-600">
                            Drag a file here, or{" "}
                            <button id="material-file" type="button" onClick={() => fileInput.current?.click()} className="font-medium text-primary hover:underline">
                              choose one
                            </button>
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">Up to {MAX_FILE_MB} MB</p>
                        </>
                      )}
                      <input ref={fileInput} type="file" className="sr-only" tabIndex={-1} onChange={(e) => pickFile(e.target.files?.[0] ?? null)} />
                    </div>
                    {errors.file && <p id="material-file-error" className="mt-1.5 text-xs font-medium text-red-700">{errors.file}</p>}
                  </div>
                )}

                {source === "PAGE" && (
                  <Field name="body" id="material-body" label="Page content" required errors={errors} className="sm:col-span-2" hint={`${body.trim().length.toLocaleString()} / 20,000 characters. Line breaks are kept.`}>
                    <textarea
                      id="material-body"
                      value={body}
                      onChange={(e) => setBody(e.target.value)}
                      rows={8}
                      maxLength={20000}
                      placeholder="Write the content new hires should read…"
                      className={textareaClass}
                      {...a11y("body")}
                    />
                  </Field>
                )}

                {source !== "PAGE" && (
                  <Field name="type" id="material-type" label="Shown as" errors={errors}>
                    <select id="material-type" value={type} onChange={(e) => setType(e.target.value as OnboardingMaterialType)} className={selectClass}>
                      {(["DOCUMENT", "SLIDES", "VIDEO", "LINK"] as const).map((id) => (
                        <option key={id} value={id}>
                          {TYPE_META[id].label}
                        </option>
                      ))}
                    </select>
                  </Field>
                )}
              </FieldGroup>

              <FieldGroup title="Completion">
                <label className="flex items-start justify-between gap-4 sm:col-span-2">
                  <span>
                    <span className="block text-sm font-medium text-foreground">Required</span>
                    <span className="block text-xs text-slate-500">Counts towards finishing onboarding. Optional items are for reference.</span>
                  </span>
                  <Switch checked={isRequired} onCheckedChange={(value) => { setIsRequired(value); touch(); }} aria-label="Required" />
                </label>
                <label className="flex items-start justify-between gap-4 sm:col-span-2">
                  <span>
                    <span className="block text-sm font-medium text-foreground">Needs sign-off</span>
                    <span className="block text-xs text-slate-500">
                      People confirm they've read and agree, typing their full name. Recorded with the date and time.
                    </span>
                  </span>
                  <Switch checked={signOff} onCheckedChange={(value) => { setSignOff(value); touch(); }} aria-label="Needs sign-off" />
                </label>
              </FieldGroup>
            </DialogBody>

            <DialogFooter className="border-t border-slate-200 bg-white px-6 py-4">
              <Button type="button" variant="outline" onClick={requestClose} disabled={save.isPending}>
                Cancel
              </Button>
              <Button type="submit" disabled={save.isPending}>
                {save.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {save.isPending ? (file ? "Uploading…" : "Saving…") : editing ? "Save changes" : "Add material"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmDiscard}
        onOpenChange={setConfirmDiscard}
        tone="warning"
        title="Discard your changes?"
        description="What you've entered will be lost."
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        onConfirm={() => {
          setConfirmDiscard(false);
          onOpenChange(false);
        }}
      />
    </>
  );
};

export default MaterialDialog;
