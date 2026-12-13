import { FiAlertTriangle, FiTrash2, FiX } from "react-icons/fi";
import { Button } from "@/components/ui/button";

type DeleteFolderDialogProps = {
  folderName: string;
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function DeleteFolderDialog({
  folderName,
  open,
  onCancel,
  onConfirm,
}: DeleteFolderDialogProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-black/60 p-4">
      <section
        aria-labelledby="delete-folder-title"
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
          <h2 className="text-lg font-semibold" id="delete-folder-title">
            Eliminar carpeta
          </h2>
        </div>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          Las notas pasarán a su carpeta padre o a «Sin carpeta» si esta carpeta
          es principal. Las subcarpetas pasarán a esa carpeta padre o al nivel
          principal.
        </p>
        <div className="mt-3 break-words rounded-md border border-border bg-background px-3 py-2.5 text-base font-semibold text-foreground">
          {folderName}
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button onClick={onCancel} variant="ghost">
            <FiX aria-hidden="true" /> Cancelar
          </Button>
          <Button onClick={onConfirm} variant="destructive">
            <FiTrash2 aria-hidden="true" /> Eliminar carpeta
          </Button>
        </div>
      </section>
    </div>
  );
}
