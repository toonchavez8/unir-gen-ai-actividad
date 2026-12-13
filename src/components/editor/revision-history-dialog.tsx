"use client";

import { useEffect, useRef, useState } from "react";
import {
  FiChevronLeft,
  FiChevronRight,
  FiClock,
  FiRotateCcw,
  FiX,
} from "react-icons/fi";
import { Button } from "@/components/ui/button";
import type { DocumentRevision } from "@/types/document";

type RevisionHistoryDialogProps = {
  open: boolean;
  documentId: string | null;
  hasPendingChanges: boolean;
  onClose: () => void;
  onRestore: (revision: DocumentRevision) => void;
};

function formatRevisionDate(value: string): string {
  return new Intl.DateTimeFormat("es-MX", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function RevisionHistoryDialog({
  open,
  documentId,
  hasPendingChanges,
  onClose,
  onRestore,
}: RevisionHistoryDialogProps) {
  const [revisions, setRevisions] = useState<DocumentRevision[]>([]);
  const [selectedRevisionId, setSelectedRevisionId] = useState<number | null>(
    null,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const dialogRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open || !documentId) return;

    const controller = new AbortController();
    setRevisions([]);
    setSelectedRevisionId(null);
    setError("");
    setLoading(true);

    async function loadRevisions(id: string) {
      try {
        const response = await fetch(
          `/api/documents/${encodeURIComponent(id)}/revisions`,
          {
            cache: "no-store",
            signal: controller.signal,
          },
        );
        if (!response.ok) throw new Error("No se pudo cargar el historial.");

        const result = (await response.json()) as DocumentRevision[];
        if (controller.signal.aborted) return;
        setRevisions(result);
        setSelectedRevisionId(result[0]?.id ?? null);
      } catch {
        if (!controller.signal.aborted)
          setError("No se pudo cargar el historial de la nota.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadRevisions(documentId);
    return () => controller.abort();
  }, [open, documentId]);

  useEffect(() => {
    if (!open) return;

    dialogRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open, onClose]);

  if (!open) return null;

  const selectedIndex = revisions.findIndex(
    (revision) => revision.id === selectedRevisionId,
  );
  const selectedRevision = selectedIndex >= 0 ? revisions[selectedIndex] : null;

  function moveSelection(offset: number) {
    const nextIndex = Math.min(
      revisions.length - 1,
      Math.max(0, selectedIndex + offset),
    );
    const nextRevision = revisions[nextIndex];
    if (nextRevision) setSelectedRevisionId(nextRevision.id);
  }

  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-black/70 p-4">
      <section
        aria-labelledby="revision-history-title"
        aria-modal="true"
        className="flex max-h-[90dvh] min-h-[min(680px,85dvh)] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-border bg-card shadow-2xl"
        ref={dialogRef}
        role="dialog"
        tabIndex={-1}
      >
        <header className="flex shrink-0 items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-3">
            <FiClock aria-hidden="true" className="text-primary" size={20} />
            <div>
              <h2 className="font-semibold" id="revision-history-title">
                Historial de versiones
              </h2>
              <p className="text-xs text-muted-foreground">
                Las tres revisiones más recientes · solo lectura
              </p>
            </div>
          </div>
          <Button
            aria-label="Cerrar historial"
            onClick={onClose}
            size="icon"
            variant="ghost"
          >
            <FiX aria-hidden="true" size={19} />
          </Button>
        </header>

        <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[220px_minmax(0,1fr)]">
          <aside className="min-h-0 border-b border-border p-3 md:border-b-0 md:border-r">
            <p className="mb-2 px-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Revisiones
            </p>
            {loading ? (
              <p className="px-2 py-3 text-sm text-muted-foreground">
                Cargando historial…
              </p>
            ) : revisions.length > 0 ? (
              <ul className="grid gap-1">
                {revisions.map((revision) => (
                  <li key={revision.id}>
                    <Button
                      aria-pressed={revision.id === selectedRevisionId}
                      className="h-auto w-full justify-start px-3 py-2.5 text-left"
                      onClick={() => setSelectedRevisionId(revision.id)}
                      variant={
                        revision.id === selectedRevisionId
                          ? "secondary"
                          : "ghost"
                      }
                    >
                      <span className="grid min-w-0 gap-1">
                        <span className="font-semibold">
                          Versión {revision.version}
                        </span>
                        <span className="truncate text-xs text-muted-foreground">
                          {formatRevisionDate(revision.createdAt)}
                        </span>
                      </span>
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-2 py-3 text-sm text-muted-foreground">
                {error || "Todavía no hay revisiones para esta nota."}
              </p>
            )}
          </aside>

          <div className="flex min-h-0 flex-col">
            {selectedRevision ? (
              <>
                <div className="flex items-center justify-between border-b border-border px-5 py-3">
                  <div>
                    <p className="font-semibold">
                      Versión {selectedRevision.version}
                    </p>
                    <time
                      className="text-xs text-muted-foreground"
                      dateTime={selectedRevision.createdAt}
                    >
                      {formatRevisionDate(selectedRevision.createdAt)}
                    </time>
                  </div>
                  <div className="flex gap-1">
                    <Button
                      aria-label="Versión anterior, más antigua"
                      disabled={selectedIndex >= revisions.length - 1}
                      onClick={() => moveSelection(1)}
                      size="icon"
                      title="Versión anterior"
                      variant="ghost"
                    >
                      <FiChevronLeft aria-hidden="true" />
                    </Button>
                    <Button
                      aria-label="Versión siguiente, más reciente"
                      disabled={selectedIndex <= 0}
                      onClick={() => moveSelection(-1)}
                      size="icon"
                      title="Versión siguiente"
                      variant="ghost"
                    >
                      <FiChevronRight aria-hidden="true" />
                    </Button>
                  </div>
                </div>

                <div className="min-h-0 flex-1 overflow-auto p-5">
                  <p className="mb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Título
                  </p>
                  <h3 className="mb-6 break-words text-xl font-semibold">
                    {selectedRevision.title}
                  </h3>
                  <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Cuerpo · Markdown guardado
                  </p>
                  <pre className="min-h-48 whitespace-pre-wrap break-words rounded-lg border border-border bg-background p-4 font-mono text-sm leading-6 text-foreground">
                    {selectedRevision.body || "(Sin contenido)"}
                  </pre>
                </div>

                <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-4">
                  <p className="max-w-lg text-xs leading-5 text-muted-foreground">
                    {hasPendingChanges
                      ? "Cargar esta revisión reemplazará el borrador actual después de confirmarlo."
                      : "Cárgala como borrador; no se guardará hasta que pulses Guardar versión."}
                  </p>
                  <Button onClick={() => onRestore(selectedRevision)}>
                    <FiRotateCcw aria-hidden="true" size={16} /> Cargar como
                    borrador
                  </Button>
                </footer>
              </>
            ) : (
              <div className="grid flex-1 place-items-center p-8 text-center text-sm text-muted-foreground">
                {loading
                  ? "Cargando revisiones…"
                  : error || "Selecciona una revisión para verla."}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
