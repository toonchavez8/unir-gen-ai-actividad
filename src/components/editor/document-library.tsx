import { Button } from "@/components/ui/button";
import { FiFileText, FiPlus, FiTrash2, FiX } from "react-icons/fi";
import type { DocumentItem } from "@/types/document";

type DocumentLibraryProps = {
  open: boolean;
  loading: boolean;
  creating: boolean;
  documents: DocumentItem[];
  activeDocumentId: string | null;
  onCreate: () => void;
  onOpen: (id: string) => void;
  onDelete: (document: DocumentItem) => void;
  onClose: () => void;
};

export function DocumentLibrary({
  open,
  loading,
  creating,
  documents,
  activeDocumentId,
  onCreate,
  onOpen,
  onDelete,
  onClose,
}: DocumentLibraryProps) {
  if (!open) return null;

  return (
    <>
      <aside className="fixed inset-y-[72px] left-0 z-30 flex w-[min(340px,88vw)] flex-col border-r border-border bg-card p-4 shadow-2xl">
        <div className="mb-5 flex items-start justify-between">
          <div>
            <span className="text-xs text-muted-foreground">Tus documentos</span>
            <h1 className="mt-1 text-xl font-semibold">Biblioteca</h1>
          </div>
          <Button aria-label="Cerrar biblioteca" onClick={onClose} size="icon" variant="ghost"><FiX aria-hidden="true" /></Button>
        </div>

        <Button className="mb-4 w-full" disabled={creating} onClick={onCreate}>
          <FiPlus aria-hidden="true" />
          {creating ? "Creando…" : "Nueva nota"}
        </Button>

        {loading ? (
          <p className="text-sm text-muted-foreground">Cargando documentos…</p>
        ) : documents.length === 0 ? (
          <p className="text-sm leading-6 text-muted-foreground">Todavía no hay notas. Crea una para empezar.</p>
        ) : (
          <ul className="grid gap-1 overflow-y-auto">
            {documents.map((document) => (
              <li key={document.id}>
                <div className="flex w-full items-center gap-1">
                  <Button
                    aria-current={activeDocumentId === document.id ? "page" : undefined}
                    className="min-w-0 flex-1 justify-start truncate"
                    onClick={() => onOpen(document.id)}
                    variant={activeDocumentId === document.id ? "secondary" : "ghost"}
                  >
                    <FiFileText aria-hidden="true" className="shrink-0 text-primary" />
                    <span className="truncate">{document.title}</span>
                  </Button>
                  <Button
                    aria-label={`Eliminar ${document.title}`}
                    className="shrink-0 text-red-500 hover:bg-red-500/10 hover:text-red-400"
                    onClick={() => onDelete(document)}
                    size="icon"
                    variant="ghost"
                  >
                    <FiTrash2 aria-hidden="true" size={16} />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </aside>
      <button
        aria-label="Cerrar biblioteca"
        className="fixed inset-x-0 bottom-0 top-[72px] z-20 cursor-default bg-black/30"
        onClick={onClose}
        type="button"
      />
    </>
  );
}
