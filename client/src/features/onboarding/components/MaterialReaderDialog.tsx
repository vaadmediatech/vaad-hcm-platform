import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { BookOpenText } from "lucide-react";
import type { ReactNode } from "react";
import type { OnboardingMaterial } from "../types/onboarding.types";
import { minutesLabel } from "../utils/onboardingDisplay";

interface MaterialReaderDialogProps {
  material: OnboardingMaterial;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The next step, e.g. "Mark as done" or "Sign off". */
  action?: ReactNode;
}

/* Reads a page written in the app. Plain text with line breaks kept. */
const MaterialReaderDialog = ({ material, open, onOpenChange, action }: MaterialReaderDialogProps) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent size="lg">
      <DialogHeader icon={<BookOpenText />}>
        <DialogTitle>{material.title}</DialogTitle>
        <DialogDescription>
          {material.description ?? "Onboarding page"}
          {material.estimatedMinutes ? ` · ${minutesLabel(material.estimatedMinutes)} read` : ""}
        </DialogDescription>
      </DialogHeader>
      <DialogBody>
        <article className="max-w-none whitespace-pre-wrap text-[15px] leading-7 text-slate-700">{material.body}</article>
      </DialogBody>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
          Close
        </Button>
        {action}
      </DialogFooter>
    </DialogContent>
  </Dialog>
);

export default MaterialReaderDialog;
