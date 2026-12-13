import { FiAlertTriangle, FiTrash2, FiX } from "react-icons/fi";
import { Button } from "@/components/ui/button";

type DeleteDocumentDialogProps = {
  open: boolean;
  title: string;
  hasUnsavedChanges: boolean;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function DeleteDocumentDialog({
  open,
  title,
  hasUnsavedChanges,
  deleting,
  onCancel,
  onConfirm,
}: DeleteDocumentDialogProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-black/60 p-4">
      <section
        aria-labelledby="delete-title"
        aria-modal="true"
        className="w-full max-w-md rounded-lg border border-border bg-card p-6 shadow-2xl"
        role="alertdialog"
      >
        <div className="flex items-center gap-2">
          <FiAlertTriangle
            aria-hidden="true"
            className="text-red-500"
            size={19}
          />
          <h2 id="delete-title" className="text-lg font-semibold">
            Eliminar nota
          </h2>
        </div>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          ¿Quieres eliminar este documento?
          {hasUnsavedChanges &&
            " También se descartarán los cambios sin guardar de esta nota."}
        </p>
        <div className="mt-3 break-words rounded-md border border-border bg-background px-3 py-2.5 text-base font-semibold text-foreground">
          {title}
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button disabled={deleting} onClick={onCancel} variant="ghost">
            <FiX aria-hidden="true" /> Cancelar
          </Button>
          <Button disabled={deleting} onClick={onConfirm} variant="destructive">
            <FiTrash2 aria-hidden="true" />
            {deleting ? "Eliminando…" : "Eliminar"}
          </Button>
        </div>
      </section>
    </div>
  );
}
