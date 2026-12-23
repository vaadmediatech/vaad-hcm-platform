import { useState, type ReactNode } from "react";
import { Check, FolderCog } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import ButtonLoader from "@/components/common/ButtonLoader";
import { cn } from "@/lib/utils";
import { errorMessage, useSaveDocumentType } from "../../hooks/useDocumentMutations";
import type { DocumentCategory, DocumentType, DocumentTypePayload, FileExtension } from "../../types/documents.types";
import { CATEGORIES, CATEGORY_LABEL, EXTENSIONS } from "../../utils/documentFormat";

interface DocumentTypeDialogProps {
  /** Edit this type; leave out to add a new one. */
  documentType?: DocumentType;
  trigger: ReactNode;
}

const initial = (type?: DocumentType): DocumentTypePayload => ({
  name: type?.name ?? "",
  category: type?.category ?? "identity",
  description: type?.description ?? "",
  isRequired: type?.isRequired ?? false,
  hasExpiry: type?.hasExpiry ?? false,
  allowedExtensions: type?.allowedExtensions ?? ["pdf", "jpg", "jpeg", "png"],
  maxSizeMb: type?.maxSizeMb ?? 5,
});

const SwitchRow = ({
  title,
  hint,
  checked,
  onChange,
}: {
  title: string;
  hint: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) => (
  <label className="flex cursor-pointer items-center justify-between gap-4 px-3 py-2.5">
    <span>
      <span className="block text-sm font-medium text-slate-800">{title}</span>
      <span className="block text-xs text-slate-500">{hint}</span>
    </span>
    <Switch checked={checked} onCheckedChange={onChange} />
  </label>
);

const DocumentTypeDialog = ({ documentType, trigger }: DocumentTypeDialogProps) => {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<DocumentTypePayload>(() => initial(documentType));
  const [error, setError] = useState<string | null>(null);
  const save = useSaveDocumentType();

  const set = <K extends keyof DocumentTypePayload>(key: K, value: DocumentTypePayload[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const toggleExtension = (ext: FileExtension) => {
    const has = form.allowedExtensions.includes(ext);
    // jpg and jpeg are the same format: keep them together.
    const group: FileExtension[] = ext === "jpg" || ext === "jpeg" ? ["jpg", "jpeg"] : [ext];
    set(
      "allowedExtensions",
      has ? form.allowedExtensions.filter((e) => !group.includes(e)) : [...new Set([...form.allowedExtensions, ...group])]
    );
  };

  const valid = form.name.trim().length >= 2 && form.allowedExtensions.length > 0 && form.maxSizeMb >= 1 && form.maxSizeMb <= 90;

  const submit = async () => {
    setError(null);
    try {
      await save.mutateAsync({
        id: documentType?.id,
        payload: { ...form, name: form.name.trim(), description: form.description?.trim() || null },
      });
      setOpen(false);
    } catch (err) {
      setError(errorMessage(err, "Couldn't save the document type."));
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (save.isPending) return;
        if (next) {
          setForm(initial(documentType));
          setError(null);
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent size="md">
        <DialogHeader icon={<FolderCog />}>
          <DialogTitle>{documentType ? "Edit document type" : "Add a document type"}</DialogTitle>
          <DialogDescription>What you collect from employees, and the rules for the file.</DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="dt-name" className="text-xs text-slate-600">
                Name
              </Label>
              <Input
                id="dt-name"
                value={form.name}
                maxLength={150}
                onChange={(event) => set("name", event.target.value)}
                placeholder="e.g. International passport"
                className="h-10"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dt-category" className="text-xs text-slate-600">
                Category
              </Label>
              <select
                id="dt-category"
                value={form.category}
                onChange={(event) => set("category", event.target.value as DocumentCategory)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus-visible:border-[#1078A9]"
              >
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {CATEGORY_LABEL[category]}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dt-size" className="text-xs text-slate-600">
                Largest file (MB)
              </Label>
              <Input
                id="dt-size"
                type="number"
                min={1}
                max={90}
                value={form.maxSizeMb}
                onChange={(event) => set("maxSizeMb", Math.floor(Number(event.target.value) || 0))}
                className="h-10"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="dt-desc" className="text-xs text-slate-600">
                Description <span className="font-normal text-slate-400">(shown to employees)</span>
              </Label>
              <Textarea
                id="dt-desc"
                value={form.description ?? ""}
                maxLength={500}
                rows={2}
                onChange={(event) => set("description", event.target.value)}
                placeholder="e.g. The photo page of a valid passport"
                className="text-sm"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-medium text-slate-600">Accepted file types</p>
            <div className="flex flex-wrap gap-1.5">
              {EXTENSIONS.filter((ext) => ext !== "jpeg").map((ext) => {
                const active = form.allowedExtensions.includes(ext);
                return (
                  <button
                    key={ext}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleExtension(ext)}
                    className={cn(
                      "inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border px-2.5 text-xs font-medium uppercase transition",
                      active ? "border-[#1078A9] bg-[#1078A9]/10 text-[#0d668f]" : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    )}
                  >
                    {active && <Check className="size-3" />}
                    {ext}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
            <SwitchRow
              title="Required"
              hint="Everyone must provide it; it shows on their checklist."
              checked={form.isRequired}
              onChange={(value) => set("isRequired", value)}
            />
            <SwitchRow
              title="Has an expiry date"
              hint="Asks for the date on upload and reminds people before it expires."
              checked={form.hasExpiry}
              onChange={(value) => set("hasExpiry", value)}
            />
          </div>

          {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
        </DialogBody>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={save.isPending}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!valid || save.isPending}>
            {save.isPending ? <ButtonLoader text="Saving…" /> : documentType ? "Save changes" : "Add document type"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default DocumentTypeDialog;
