import { Button } from "@/components/ui/button";

type DeleteDocumentDialogProps = {
  open: boolean;
  title: string;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function DeleteDocumentDialog({
  open,
  title,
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
        <h2 id="delete-title" className="text-lg font-semibold">Eliminar nota</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          ¿Quieres eliminar «{title}»? Esta acción también descarta cualquier cambio sin guardar.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button disabled={deleting} onClick={onCancel} variant="ghost">Cancelar</Button>
          <Button disabled={deleting} onClick={onConfirm} variant="destructive">
            {deleting ? "Eliminando…" : "Eliminar"}
          </Button>
        </div>
      </section>
    </div>
  );
}
