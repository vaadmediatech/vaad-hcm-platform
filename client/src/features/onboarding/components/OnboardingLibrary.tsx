import ConfirmDialog from "@/components/common/ConfirmDialog";
import ErrorState from "@/components/common/ErrorState";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { Archive, ArchiveRestore, ArrowDown, ArrowUp, ExternalLink, MoreHorizontal, Pencil, Plus, ScrollText, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  useDeleteOnboardingMaterial,
  useOnboardingMaterials,
  useReorderOnboardingMaterials,
  useSaveOnboardingMaterial,
} from "../hooks/useOnboarding";
import type { OnboardingMaterial, OnboardingSection } from "../types/onboarding.types";
import { SECTION_META, SECTION_ORDER, TYPE_META, apiErrorMessage, minutesLabel } from "../utils/onboardingDisplay";
import MaterialDialog from "./MaterialDialog";
import MaterialReaderDialog from "./MaterialReaderDialog";

const hostOf = (url: string | null) => {
  try {
    return url ? new URL(url).hostname.replace(/^www\./, "") : null;
  } catch {
    return null;
  }
};

/* Admin/HR: the materials every new hire works through, grouped and ordered by section. */
const OnboardingLibrary = () => {
  const [showArchived, setShowArchived] = useState(false);
  const { data: materials = [], isLoading, isError, refetch } = useOnboardingMaterials(showArchived);
  const reorder = useReorderOnboardingMaterials();
  const save = useSaveOnboardingMaterial();
  const remove = useDeleteOnboardingMaterial();

  const [editing, setEditing] = useState<{ material?: OnboardingMaterial; section?: OnboardingSection } | null>(null);
  const [deleting, setDeleting] = useState<OnboardingMaterial | null>(null);
  const [reading, setReading] = useState<OnboardingMaterial | null>(null);

  const active = materials.filter((m) => m.isActive);
  const totalMinutes = active.filter((m) => m.isRequired).reduce((sum, m) => sum + (m.estimatedMinutes ?? 0), 0);

  const move = (section: OnboardingSection, index: number, delta: -1 | 1) => {
    const inSection = materials.filter((m) => m.section === section);
    const target = index + delta;
    if (target < 0 || target >= inSection.length) return;
    const next = [...inSection];
    [next[index], next[target]] = [next[target], next[index]];
    reorder.mutate(next.map((m) => m.id), { onError: (error) => toast.error(apiErrorMessage(error)) });
  };

  const setActive = async (material: OnboardingMaterial, isActive: boolean) => {
    const formData = new FormData();
    formData.append("isActive", String(isActive));
    try {
      await save.mutateAsync({ id: material.id, formData });
      toast.success(isActive ? "Restored to the checklist" : "Archived", {
        description: isActive ? undefined : "It's hidden from checklists; past progress and sign-offs are kept.",
      });
    } catch (error) {
      toast.error(apiErrorMessage(error));
    }
  };

  const openMaterial = (material: OnboardingMaterial) => {
    if (material.source === "PAGE") setReading(material);
    else if (material.documentUrl) window.open(material.documentUrl, "_blank", "noopener,noreferrer");
    else toast.error("This file can't be opened right now (file storage unavailable).");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-foreground">
            {active.length} {active.length === 1 ? "material" : "materials"}
            {totalMinutes > 0 && <span className="font-normal text-slate-500"> · about {minutesLabel(totalMinutes)} of required content</span>}
          </p>
          <p className="text-xs text-slate-500">Changes apply straight away to everyone still onboarding.</p>
        </div>
        <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
          <Switch checked={showArchived} onCheckedChange={setShowArchived} aria-label="Show archived materials" />
          Show archived
        </label>
        <Button type="button" className="gap-2" onClick={() => setEditing({})}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add material
        </Button>
      </div>

      {isLoading ? (
        <Skeleton className="h-64 rounded-xl" />
      ) : isError ? (
        <ErrorState message="Couldn't load the library." onRetry={() => refetch()} />
      ) : (
        SECTION_ORDER.map((section) => {
          const meta = SECTION_META[section];
          const Icon = meta.icon;
          const items = materials.filter((m) => m.section === section);
          if (items.length === 0 && section === "OTHER") return null;

          return (
            <section key={section} aria-labelledby={`library-${section}`} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <header className="flex items-center gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary" aria-hidden="true">
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 id={`library-${section}`} className="text-sm font-semibold text-foreground">{meta.label}</h3>
                  <p className="text-xs text-slate-500">{meta.description}</p>
                </div>
                <Button type="button" variant="ghost" size="sm" className="gap-1.5 text-primary" onClick={() => setEditing({ section })}>
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add
                </Button>
              </header>

              {items.length === 0 ? (
                <p className="px-5 py-6 text-center text-xs text-slate-500">Nothing in this section yet.</p>
              ) : (
                <ol className="divide-y divide-slate-100">
                  {items.map((material, index) => {
                    const type = TYPE_META[material.type] ?? TYPE_META.DOCUMENT;
                    const TypeIcon = type.icon;
                    return (
                      <li key={material.id} className={cn("flex items-center gap-3 px-5 py-3", !material.isActive && "bg-slate-50 opacity-70")}>
                        <div className="flex flex-col">
                          <button
                            type="button"
                            onClick={() => move(section, index, -1)}
                            disabled={index === 0 || reorder.isPending}
                            className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-foreground disabled:opacity-30"
                            aria-label={`Move ${material.title} up`}
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => move(section, index, 1)}
                            disabled={index === items.length - 1 || reorder.isPending}
                            className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-foreground disabled:opacity-30"
                            aria-label={`Move ${material.title} down`}
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", type.tile)} aria-hidden="true">
                          <TypeIcon className="h-4 w-4" />
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="truncate text-sm font-semibold text-foreground">{material.title}</span>
                            {material.requiresAcknowledgement && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-medium text-violet-700">
                                <ScrollText className="h-3 w-3" aria-hidden="true" />
                                Sign-off
                              </span>
                            )}
                            {!material.isRequired && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">Optional</span>}
                            {!material.isActive && <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-700">Archived</span>}
                          </div>
                          <p className="truncate text-xs text-slate-500">
                            {[
                              type.label,
                              material.source === "LINK" ? hostOf(material.url) : null,
                              material.source === "FILE" ? "Uploaded file" : null,
                              material.estimatedMinutes ? minutesLabel(material.estimatedMinutes) : null,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        </div>

                        <Button type="button" variant="ghost" size="sm" className="hidden gap-1.5 sm:inline-flex" onClick={() => openMaterial(material)}>
                          {material.source === "PAGE" ? "Read" : "Open"}
                          {material.source !== "PAGE" && <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />}
                        </Button>

                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button type="button" variant="ghost" size="icon" className="h-8 w-8" aria-label={`Actions for ${material.title}`}>
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuItem onSelect={() => openMaterial(material)} className="sm:hidden">
                              <ExternalLink className="h-4 w-4" />
                              Open
                            </DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => setEditing({ material })}>
                              <Pencil className="h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            {material.isActive ? (
                              <DropdownMenuItem onSelect={() => setActive(material, false)}>
                                <Archive className="h-4 w-4" />
                                Archive
                              </DropdownMenuItem>
                            ) : (
                              <DropdownMenuItem onSelect={() => setActive(material, true)}>
                                <ArchiveRestore className="h-4 w-4" />
                                Restore
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(material)}>
                              <Trash2 className="h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          );
        })
      )}

      {editing && (
        <MaterialDialog
          open
          material={editing.material}
          defaultSection={editing.section}
          onOpenChange={(value) => !value && setEditing(null)}
        />
      )}

      {reading && <MaterialReaderDialog material={reading} open onOpenChange={(value) => !value && setReading(null)} />}

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(value) => !value && setDeleting(null)}
        title={`Delete "${deleting?.title ?? ""}"?`}
        description="It's removed from every checklist. If anyone has already completed or signed it, it's archived instead so their records are kept."
        confirmLabel="Delete"
        onConfirm={async () => {
          if (!deleting) return;
          try {
            const result = await remove.mutateAsync(deleting.id);
            toast.success(result.data.archived ? "Archived instead of deleted" : "Material deleted", {
              description: result.data.archived
                ? `${result.data.usedBy} ${result.data.usedBy === 1 ? "person has" : "people have"} already completed it.`
                : undefined,
            });
            setDeleting(null);
          } catch (error) {
            toast.error(apiErrorMessage(error));
            return false;
          }
        }}
      />
    </div>
  );
};

export default OnboardingLibrary;
