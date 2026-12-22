import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

interface UnsavedChangesBarProps {
  visible: boolean;
  saving?: boolean;
  onDiscard: () => void;
  onSave: () => void;
  /** e.g. "3 changes". */
  summary?: string;
}

/* Sticks to the bottom of the screen while a settings form has unsaved changes. */
const UnsavedChangesBar = ({ visible, saving = false, onDiscard, onSave, summary }: UnsavedChangesBarProps) => {
  if (!visible) return null;

  return (
    <div className="auth-enter sticky bottom-4 z-20 mt-6" role="region" aria-label="Unsaved changes">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-900 px-4 py-3 text-white shadow-lg sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-2 text-sm">
          <span className="h-2 w-2 rounded-full bg-amber-400" aria-hidden="true" />
          You have unsaved changes{summary ? ` · ${summary}` : ""}
        </p>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={onDiscard}
            disabled={saving}
            className="text-slate-200 hover:bg-white/10 hover:text-white"
          >
            Discard
          </Button>
          <Button type="button" onClick={onSave} disabled={saving} className="min-w-28 bg-white text-slate-900 hover:bg-slate-100">
            {saving && <Loader2 aria-hidden="true" className="animate-spin" />}
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default UnsavedChangesBar;
