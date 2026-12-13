import { Button } from "@/components/ui/button";
import type { DocumentItem } from "@/types/document";

type DocumentLibraryProps = {
  open: boolean;
  loading: boolean;
  creating: boolean;
  documents: DocumentItem[];
  activeDocumentId: string | null;
  onCreate: () => void;
  onOpen: (id: string) => void;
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
          <Button aria-label="Cerrar biblioteca" onClick={onClose} size="icon" variant="ghost">×</Button>
        </div>

        <Button className="mb-4 w-full" disabled={creating} onClick={onCreate}>
          <span aria-hidden="true">＋</span>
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
                <Button
                  aria-current={activeDocumentId === document.id ? "page" : undefined}
                  className="w-full justify-start truncate"
                  onClick={() => onOpen(document.id)}
                  variant={activeDocumentId === document.id ? "secondary" : "ghost"}
                >
                  <span className="text-primary" aria-hidden="true">▤</span>
                  <span className="truncate">{document.title}</span>
                </Button>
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
