import { FiEdit2, FiSave, FiTrash2 } from "react-icons/fi";
import { Button } from "@/components/ui/button";

type PendingChangesDialogProps = {
  open: boolean;
  saving: boolean;
  onContinueEditing: () => void;
  onDiscard: () => void;
  onSaveAndContinue: () => void;
};

export function PendingChangesDialog({
  open,
  saving,
  onContinueEditing,
  onDiscard,
  onSaveAndContinue,
}: PendingChangesDialogProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-black/60 p-4">
      <section
        aria-labelledby="pending-title"
        aria-modal="true"
        className="w-full max-w-md rounded-lg border border-border bg-card p-6 shadow-2xl"
        role="dialog"
      >
        <h2 id="pending-title" className="text-lg font-semibold">
          Cambios sin guardar
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Guarda los cambios antes de continuar, descártalos o sigue editando
          esta nota.
        </p>
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <Button onClick={onContinueEditing} variant="ghost">
            <FiEdit2 aria-hidden="true" /> Seguir editando
          </Button>
          <Button disabled={saving} onClick={onDiscard} variant="outline">
            <FiTrash2 aria-hidden="true" /> Descartar
          </Button>
          <Button disabled={saving} onClick={onSaveAndContinue}>
            <FiSave aria-hidden="true" />
            {saving ? "Guardando…" : "Guardar y continuar"}
          </Button>
        </div>
      </section>
    </div>
  );
}
