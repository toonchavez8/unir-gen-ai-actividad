"use client";

import { useCallback, useEffect, useState } from "react";
import { AppHeader } from "@/components/editor/app-header";
import { DeleteDocumentDialog } from "@/components/editor/delete-document-dialog";
import { DocumentLibrary } from "@/components/editor/document-library";
import { EditorWorkspace } from "@/components/editor/editor-workspace";
import { ErrorToast } from "@/components/editor/error-toast";
import { PendingChangesDialog } from "@/components/editor/pending-changes-dialog";
import type { DocumentItem, PendingNavigation } from "@/types/document";

export default function Home() {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [activeDocument, setActiveDocument] = useState<DocumentItem | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftBody, setDraftBody] = useState("");
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [documentToDelete, setDocumentToDelete] = useState<DocumentItem | null>(null);
  const [pendingNavigation, setPendingNavigation] = useState<PendingNavigation | null>(null);
  const [error, setError] = useState("");

  const hasPendingChanges = Boolean(
    activeDocument &&
      (draftTitle !== activeDocument.title || draftBody !== activeDocument.body),
  );

  useEffect(() => {
    setDraftTitle(activeDocument?.title ?? "");
    setDraftBody(activeDocument?.body ?? "");
  }, [activeDocument]);

  const loadDocuments = useCallback(async () => {
    setError("");
    try {
      const response = await fetch("/api/documents", { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load library");
      const items = (await response.json()) as DocumentItem[];
      setDocuments(items);
      if (activeDocument && !items.some((item) => item.id === activeDocument.id)) {
        setActiveDocument(null);
      }
    } catch {
      setError("No se pudo cargar la biblioteca. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  }, [activeDocument]);

  useEffect(() => {
    void loadDocuments();
  }, [loadDocuments]);

  async function performOpenDocument(id: string) {
    setError("");
    try {
      const response = await fetch(`/api/documents/${id}`, { cache: "no-store" });
      if (!response.ok) throw new Error("Could not open document");
      const document = (await response.json()) as DocumentItem;
      setActiveDocument(document);
      setLibraryOpen(false);
    } catch {
      setError("No se pudo abrir la nota. Intenta de nuevo.");
    }
  }

  async function requestOpenDocument(id: string) {
    if (activeDocument?.id === id) {
      setLibraryOpen(false);
      return;
    }
    if (activeDocument && hasPendingChanges) {
      setPendingNavigation({ kind: "open", id });
      return;
    }
    await performOpenDocument(id);
  }

  async function performCreateDocument() {
    setCreating(true);
    setError("");
    try {
      const response = await fetch("/api/documents", { method: "POST" });
      if (!response.ok) throw new Error("Could not create document");
      const document = (await response.json()) as DocumentItem;
      setDocuments((current) => [
        document,
        ...current.filter((item) => item.id !== document.id).sort((a, b) =>
          a.title.localeCompare(b.title, "es"),
        ),
      ]);
      setActiveDocument(document);
      setLibraryOpen(false);
    } catch {
      setError("No se pudo crear la nota. Intenta de nuevo.");
    } finally {
      setCreating(false);
    }
  }

  function requestCreateDocument() {
    if (activeDocument && hasPendingChanges) {
      setPendingNavigation({ kind: "create" });
      return;
    }
    void performCreateDocument();
  }

  const saveDocument = useCallback(async () => {
    if (!activeDocument || !hasPendingChanges || saving) return !saving;
    if (!draftTitle.trim()) {
      setError("El título no puede estar vacío.");
      return false;
    }

    setSaving(true);
    setError("");
    try {
      const response = await fetch(`/api/documents/${activeDocument.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: draftTitle, body: draftBody }),
      });
      const result = (await response.json()) as DocumentItem | { error: string };
      if (!response.ok || !("id" in result)) {
        throw new Error("error" in result ? result.error : "No se pudo guardar la nota.");
      }

      setActiveDocument(result);
      setDocuments((current) => {
        const remaining = current.filter((item) => item.id !== result.id);
        return [result, ...remaining.sort((a, b) => a.title.localeCompare(b.title, "es"))];
      });
      return true;
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "No se pudo guardar la nota. El borrador sigue disponible.",
      );
      return false;
    } finally {
      setSaving(false);
    }
  }, [activeDocument, draftBody, draftTitle, hasPendingChanges, saving]);

  async function continueAfterDecision(saveFirst: boolean) {
    if (!pendingNavigation) return;
    if (saveFirst && !(await saveDocument())) return;

    const destination = pendingNavigation;
    setPendingNavigation(null);
    if (destination.kind === "create") {
      await performCreateDocument();
    } else {
      await performOpenDocument(destination.id);
    }
  }

  async function deleteSelectedDocument() {
    if (!documentToDelete) return;
    const deletingActiveDocument = activeDocument?.id === documentToDelete.id;
    setDeleting(true);
    setError("");
    try {
      const response = await fetch(`/api/documents/${documentToDelete.id}`, { method: "DELETE" });
      if (!response.ok) {
        const result = (await response.json()) as { error?: string };
        throw new Error(result.error ?? "No se pudo eliminar la nota.");
      }
      setDocuments((current) => current.filter((item) => item.id !== documentToDelete.id));
      if (deletingActiveDocument) setActiveDocument(null);
      setDocumentToDelete(null);
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "No se pudo eliminar la nota.");
    } finally {
      setDeleting(false);
    }
  }

  useEffect(() => {
    function handleSaveShortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void saveDocument();
      }
    }
    window.addEventListener("keydown", handleSaveShortcut);
    return () => window.removeEventListener("keydown", handleSaveShortcut);
  }, [saveDocument]);

  return (
    <main className="flex min-h-screen flex-col overflow-hidden bg-background text-foreground">
      <AppHeader
        libraryOpen={libraryOpen}
        title={draftTitle}
        hasDocument={Boolean(activeDocument)}
        hasPendingChanges={hasPendingChanges}
        saving={saving}
        onToggleLibrary={() => setLibraryOpen((open) => !open)}
        onTitleChange={setDraftTitle}
        onSave={() => void saveDocument()}
        onDelete={() => activeDocument && setDocumentToDelete(activeDocument)}
      />

      <DocumentLibrary
        open={libraryOpen}
        loading={loading}
        creating={creating}
        documents={documents}
        activeDocumentId={activeDocument?.id ?? null}
        onCreate={requestCreateDocument}
        onOpen={(id) => void requestOpenDocument(id)}
        onDelete={setDocumentToDelete}
        onClose={() => setLibraryOpen(false)}
      />

      <EditorWorkspace
        hasDocument={Boolean(activeDocument)}
        title={draftTitle}
        body={draftBody}
        saving={saving}
        onBodyChange={setDraftBody}
        onCreate={requestCreateDocument}
      />

      <PendingChangesDialog
        open={Boolean(pendingNavigation)}
        saving={saving}
        onContinueEditing={() => setPendingNavigation(null)}
        onDiscard={() => void continueAfterDecision(false)}
        onSaveAndContinue={() => void continueAfterDecision(true)}
      />

      <DeleteDocumentDialog
        open={Boolean(documentToDelete)}
        title={documentToDelete?.title ?? ""}
        hasUnsavedChanges={Boolean(
          documentToDelete && documentToDelete.id === activeDocument?.id && hasPendingChanges,
        )}
        deleting={deleting}
        onCancel={() => setDocumentToDelete(null)}
        onConfirm={() => void deleteSelectedDocument()}
      />

      <ErrorToast message={error} onClose={() => setError("")} />
    </main>
  );
}
