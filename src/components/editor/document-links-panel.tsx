"use client";

import { useEffect, useState } from "react";
import { FiArrowRight, FiLink, FiTrash2 } from "react-icons/fi";
import { Button } from "@/components/ui/button";
import type { DocumentItem, IncomingDocumentLink } from "@/types/document";

type DocumentLinksPanelProps = {
  documentId: string | null;
  documents: DocumentItem[];
  onOpenDocument: (id: string) => void;
};

export function DocumentLinksPanel({
  documentId,
  documents,
  onOpenDocument,
}: DocumentLinksPanelProps) {
  const [incomingLinks, setIncomingLinks] = useState<IncomingDocumentLink[]>(
    [],
  );
  const [loadingLinks, setLoadingLinks] = useState(false);
  const [selectedTargetId, setSelectedTargetId] = useState("");
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    setIncomingLinks([]);
    setSelectedTargetId("");
    setStatusMessage("");
    setErrorMessage("");

    if (!documentId) {
      setLoadingLinks(false);
      return;
    }

    const controller = new AbortController();
    setLoadingLinks(true);

    async function loadIncomingLinks(id: string) {
      try {
        const response = await fetch(
          `/api/documents/${encodeURIComponent(id)}/backlinks`,
          {
            cache: "no-store",
            signal: controller.signal,
          },
        );
        const result = (await response.json()) as unknown;
        if (!response.ok) {
          const apiError =
            result &&
            typeof result === "object" &&
            "error" in result &&
            typeof result.error === "string"
              ? result.error
              : "No se pudieron cargar las referencias.";
          throw new Error(apiError);
        }
        if (!Array.isArray(result))
          throw new Error("La respuesta de referencias no es válida.");
        setIncomingLinks(result as IncomingDocumentLink[]);
      } catch (loadError) {
        if (!controller.signal.aborted) {
          setErrorMessage(
            loadError instanceof Error
              ? loadError.message
              : "No se pudieron cargar las referencias entrantes.",
          );
        }
      } finally {
        if (!controller.signal.aborted) setLoadingLinks(false);
      }
    }

    void loadIncomingLinks(documentId);
    return () => controller.abort();
  }, [documentId]);

  async function addLink() {
    if (!documentId || !selectedTargetId || saving) return;

    setSaving(true);
    setErrorMessage("");
    setStatusMessage("");
    try {
      const response = await fetch(
        `/api/documents/${encodeURIComponent(documentId)}/links`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ targetId: selectedTargetId }),
        },
      );
      const result = (await response.json()) as {
        targetId?: string;
        targetTitle?: string;
        error?: string;
      };
      if (!response.ok || !result.targetId) {
        throw new Error(result.error ?? "No se pudo crear el vínculo.");
      }

      const targetTitle =
        documents.find((document) => document.id === result.targetId)?.title ??
        result.targetTitle ??
        "la nota de destino";
      setSelectedTargetId("");
      setStatusMessage(
        `Vínculo registrado. La referencia aparecerá al abrir «${targetTitle}».`,
      );
    } catch (addError) {
      setErrorMessage(
        addError instanceof Error
          ? addError.message
          : "No se pudo crear el vínculo.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function removeIncomingLink(sourceId: string) {
    if (!documentId || saving) return;

    setSaving(true);
    setErrorMessage("");
    setStatusMessage("");
    try {
      const response = await fetch(
        `/api/documents/${encodeURIComponent(documentId)}/backlinks/${encodeURIComponent(sourceId)}`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        const result = (await response.json()) as { error?: string };
        throw new Error(result.error ?? "No se pudo quitar el vínculo.");
      }
      setIncomingLinks((current) =>
        current.filter((link) => link.sourceId !== sourceId),
      );
      setStatusMessage("Se quitó la referencia entrante.");
    } catch (removeError) {
      setErrorMessage(
        removeError instanceof Error
          ? removeError.message
          : "No se pudo quitar el vínculo.",
      );
    } finally {
      setSaving(false);
    }
  }

  const visibleIncomingLinks = incomingLinks.filter((link) =>
    documents.some((document) => document.id === link.sourceId),
  );

  return (
    <section
      aria-labelledby="document-links-heading"
      className="mt-4 border-t border-border pt-3"
    >
      <div className="mb-3 flex items-center gap-2 px-1">
        <FiLink aria-hidden="true" className="text-primary" />
        <h2
          className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
          id="document-links-heading"
        >
          Vínculos
        </h2>
      </div>

      {!documentId ? (
        <p className="px-1 text-sm text-muted-foreground">
          Abre una nota para administrar sus vínculos.
        </p>
      ) : (
        <div className="grid gap-4">
          <form
            className="grid gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void addLink();
            }}
          >
            <label
              className="grid gap-1.5 text-xs font-medium text-muted-foreground"
              htmlFor="link-target"
            >
              Crear vínculo desde esta nota hacia
              <select
                className="h-9 min-w-0 rounded-md border border-input bg-background px-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                disabled={
                  saving ||
                  documents.filter((document) => document.id !== documentId)
                    .length === 0
                }
                id="link-target"
                onChange={(event) => setSelectedTargetId(event.target.value)}
                value={selectedTargetId}
              >
                <option value="">Selecciona una nota…</option>
                {documents
                  .filter((document) => document.id !== documentId)
                  .map((document) => (
                    <option key={document.id} value={document.id}>
                      {document.title}
                    </option>
                  ))}
              </select>
            </label>
            <Button
              className="w-full"
              disabled={saving || !selectedTargetId}
              size="sm"
              type="submit"
              variant="outline"
            >
              <FiArrowRight aria-hidden="true" />
              {saving ? "Guardando vínculo…" : "Agregar vínculo"}
            </Button>
          </form>

          <div>
            <h3 className="mb-2 px-1 text-xs font-semibold text-muted-foreground">
              Referencias entrantes
            </h3>
            {loadingLinks ? (
              <p className="px-1 text-sm text-muted-foreground">
                Cargando referencias…
              </p>
            ) : visibleIncomingLinks.length > 0 ? (
              <ul className="grid gap-1">
                {visibleIncomingLinks.map((link) => {
                  const sourceTitle =
                    documents.find((document) => document.id === link.sourceId)
                      ?.title ?? link.sourceTitle;
                  return (
                    <li
                      className="flex min-w-0 items-center gap-1"
                      key={link.sourceId}
                    >
                      <Button
                        className="min-w-0 flex-1 justify-start truncate"
                        onClick={() => onOpenDocument(link.sourceId)}
                        title={`Abrir ${sourceTitle}`}
                        variant="ghost"
                      >
                        <FiLink
                          aria-hidden="true"
                          className="shrink-0 text-primary"
                        />
                        <span className="truncate">{sourceTitle}</span>
                      </Button>
                      <Button
                        aria-label={`Quitar vínculo de ${sourceTitle}`}
                        className="shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
                        disabled={saving}
                        onClick={() => void removeIncomingLink(link.sourceId)}
                        size="icon"
                        title={`Quitar vínculo de ${sourceTitle}`}
                        variant="ghost"
                      >
                        <FiTrash2 aria-hidden="true" size={15} />
                      </Button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="px-1 text-sm text-muted-foreground">
                Ninguna nota enlaza a esta.
              </p>
            )}
          </div>
        </div>
      )}

      {statusMessage && (
        <p className="mt-3 px-1 text-xs text-muted-foreground" role="status">
          {statusMessage}
        </p>
      )}
      {errorMessage && (
        <p className="mt-3 px-1 text-xs text-destructive" role="alert">
          {errorMessage}
        </p>
      )}
    </section>
  );
}
