import ErrorState from "@/components/common/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import { Info } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useOnboardingMaterials } from "../hooks/useOnboarding";
import type { ChecklistItem, OnboardingMaterial } from "../types/onboarding.types";
import ChecklistItemRow from "./ChecklistItemRow";
import ChecklistSections from "./ChecklistSections";
import MaterialReaderDialog from "./MaterialReaderDialog";

const asItem = (material: OnboardingMaterial): ChecklistItem => ({
  material,
  status: "not_started",
  openedAt: null,
  completedAt: null,
  acknowledgedAt: null,
  acknowledgedName: null,
});

/* For people without onboarding of their own: browse the materials, nothing is tracked. */
const LibraryPreview = () => {
  const { data: materials = [], isLoading, isError, refetch } = useOnboardingMaterials();
  const [reading, setReading] = useState<OnboardingMaterial | null>(null);

  if (isLoading) return <Skeleton className="h-64 rounded-xl" />;
  if (isError) return <ErrorState message="Couldn't load the onboarding materials." onRetry={() => refetch()} />;

  const openMaterial = (material: OnboardingMaterial) => {
    if (material.source === "PAGE") setReading(material);
    else if (material.documentUrl) window.open(material.documentUrl, "_blank", "noopener,noreferrer");
    else toast.error("This file can't be opened right now. Try again later.");
  };

  return (
    <div className="space-y-5">
      <div className="flex gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <p className="text-sm text-slate-600">
          You don't have onboarding to complete. These are the materials new team members work through; you can open
          any of them for reference.
        </p>
      </div>

      {materials.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No onboarding materials yet.
        </div>
      ) : (
        <ChecklistSections
          untracked
          items={materials.map(asItem)}
          renderItem={(item, index) => (
            <ChecklistItemRow key={item.material.id} item={item} index={index} readOnly untracked onOpen={() => openMaterial(item.material)} />
          )}
        />
      )}

      {reading && <MaterialReaderDialog material={reading} open onOpenChange={(value) => !value && setReading(null)} />}
    </div>
  );
};

export default LibraryPreview;
