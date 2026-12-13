"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PanelImperativeHandle } from "react-resizable-panels";
import { AppHeader } from "@/components/editor/app-header";
import { DeleteDocumentDialog } from "@/components/editor/delete-document-dialog";
import { DocumentLibrary } from "@/components/editor/document-library";
import { EditorWorkspace } from "@/components/editor/editor-workspace";
import { ErrorToast } from "@/components/editor/error-toast";
import { PendingChangesDialog } from "@/components/editor/pending-changes-dialog";
import { RevisionHistoryDialog } from "@/components/editor/revision-history-dialog";
import type {
  DocumentItem,
  DocumentRevision,
  EditorViewMode,
  ExportFormat,
  FolderItem,
  PendingNavigation,
} from "@/types/document";

export default function Home() {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [activeDocument, setActiveDocument] = useState<DocumentItem | null>(
    null,
  );
  const [draftTitle, setDraftTitle] = useState("");
  const [draftBody, setDraftBody] = useState("");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [viewMode, setViewMode] = useState<EditorViewMode>("split");
  const [exportFormat, setExportFormat] = useState<ExportFormat>("html");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [documentToDelete, setDocumentToDelete] = useState<DocumentItem | null>(
    null,
  );
  const [pendingNavigation, setPendingNavigation] =
    useState<PendingNavigation | null>(null);
  const [revisionHistoryOpen, setRevisionHistoryOpen] = useState(false);
  const [error, setError] = useState("");
  const sidebarPanelRef = useRef<PanelImperativeHandle | null>(null);

  const hasPendingChanges = Boolean(
    activeDocument &&
      (draftTitle !== activeDocument.title ||
        draftBody !== activeDocument.body),
  );

  function toggleSidebar() {
    const panel = sidebarPanelRef.current;
    if (!panel) return;
    if (panel.isCollapsed()) panel.expand();
    else panel.collapse();
  }

  useEffect(() => {
    if (!activeDocument?.id) {
      setDraftTitle("");
      setDraftBody("");
      return;
    }

    setDraftTitle(activeDocument.title);
    setDraftBody(activeDocument.body);
  }, [activeDocument?.id, activeDocument?.title, activeDocument?.body]);

  const loadDocuments = useCallback(async () => {
    setError("");
    try {
      const [documentsResponse, foldersResponse] = await Promise.all([
        fetch("/api/documents", { cache: "no-store" }),
        fetch("/api/folders", { cache: "no-store" }),
      ]);
      if (!documentsResponse.ok || !foldersResponse.ok)
        throw new Error("Could not load library");
      const [items, folderItems] = await Promise.all([
        documentsResponse.json() as Promise<DocumentItem[]>,
        foldersResponse.json() as Promise<FolderItem[]>,
      ]);
      setDocuments(items);
      setFolders(folderItems);
      if (
        activeDocument &&
        !items.some((item) => item.id === activeDocument.id)
      ) {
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
      const response = await fetch(`/api/documents/${id}`, {
        cache: "no-store",
      });
      if (!response.ok) throw new Error("Could not open document");
      const document = (await response.json()) as DocumentItem;
      setActiveDocument(document);
    } catch {
      setError("No se pudo abrir la nota. Intenta de nuevo.");
    }
  }

  function exportSavedDocument() {
    if (!activeDocument) return;

    const exportUrl = `/api/documents/${encodeURIComponent(activeDocument.id)}/export?format=${exportFormat}`;
    if (exportFormat === "pdf") {
      window.open(exportUrl, "_blank", "noopener,noreferrer");
      return;
    }

    const downloadLink = window.document.createElement("a");
    downloadLink.href = exportUrl;
    downloadLink.download = "";
    window.document.body.append(downloadLink);
    downloadLink.click();
    downloadLink.remove();
  }

  async function requestOpenDocument(id: string) {
    if (activeDocument?.id === id) return;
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
        ...current
          .filter((item) => item.id !== document.id)
          .sort((a, b) => a.title.localeCompare(b.title, "es")),
      ]);
      setActiveDocument(document);
    } catch {
      setError("No se pudo crear la nota. Intenta de nuevo.");
    } finally {
      setCreating(false);
    }
  }

  async function createFolder(name: string, parentId: string | null) {
    setError("");
    try {
      const response = await fetch("/api/folders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, parentId }),
      });
      const result = (await response.json()) as FolderItem | { error: string };
      if (!response.ok || !("id" in result)) {
        throw new Error(
          "error" in result ? result.error : "No se pudo crear la carpeta.",
        );
      }
      setFolders((current) => [...current, result]);
      return true;
    } catch (createError) {
      setError(
        createError instanceof Error
          ? createError.message
          : "No se pudo crear la carpeta.",
      );
      return false;
    }
  }

  async function moveDocument(documentId: string, folderId: string | null) {
    setError("");
    try {
      const response = await fetch(
        `/api/documents/${encodeURIComponent(documentId)}/folder`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ folderId }),
        },
      );
      const result = (await response.json()) as
        | DocumentItem
        | { error: string };
      if (!response.ok || !("id" in result)) {
        throw new Error(
          "error" in result ? result.error : "No se pudo mover la nota.",
        );
      }
      setDocuments((current) =>
        current.map((item) => (item.id === result.id ? result : item)),
      );
      setActiveDocument((current) =>
        current?.id === result.id
          ? { ...current, folderId: result.folderId }
          : current,
      );
    } catch (moveError) {
      setError(
        moveError instanceof Error
          ? moveError.message
          : "No se pudo mover la nota.",
      );
    }
  }

  async function moveFolder(folderId: string, parentId: string | null) {
    setError("");
    try {
      const response = await fetch(
        `/api/folders/${encodeURIComponent(folderId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ parentId }),
        },
      );
      const result = (await response.json()) as FolderItem | { error: string };
      if (!response.ok || !("id" in result)) {
        throw new Error(
          "error" in result ? result.error : "No se pudo mover la carpeta.",
        );
      }
      setFolders((current) =>
        current.map((item) => (item.id === result.id ? result : item)),
      );
    } catch (moveError) {
      setError(
        moveError instanceof Error
          ? moveError.message
          : "No se pudo mover la carpeta.",
      );
    }
  }

  async function deleteFolder(folder: FolderItem) {
    setError("");
    try {
      const response = await fetch(
        `/api/folders/${encodeURIComponent(folder.id)}`,
        { method: "DELETE" },
      );
      const result = (await response.json()) as
        | { id: string; parentId: string | null }
        | { error: string };
      if (!response.ok || !("id" in result)) {
        throw new Error(
          "error" in result ? result.error : "No se pudo eliminar la carpeta.",
        );
      }
      setFolders((current) =>
        current
          .filter((item) => item.id !== result.id)
          .map((item) =>
            item.parentId === result.id
              ? { ...item, parentId: result.parentId }
              : item,
          ),
      );
      setDocuments((current) =>
        current.map((item) =>
          item.folderId === result.id
            ? { ...item, folderId: result.parentId }
            : item,
        ),
      );
      setActiveDocument((current) =>
        current?.folderId === result.id
          ? { ...current, folderId: result.parentId }
          : current,
      );
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "No se pudo eliminar la carpeta.",
      );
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
    if (!activeDocument || saving) return !saving;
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
      const result = (await response.json()) as
        | DocumentItem
        | { error: string };
      if (!response.ok || !("id" in result)) {
        throw new Error(
          "error" in result ? result.error : "No se pudo guardar la nota.",
        );
      }

      setActiveDocument(result);
      setDocuments((current) => {
        const remaining = current.filter((item) => item.id !== result.id);
        return [
          result,
          ...remaining.sort((a, b) => a.title.localeCompare(b.title, "es")),
        ];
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
  }, [activeDocument, draftBody, draftTitle, saving]);

  function restoreRevisionAsDraft(revision: DocumentRevision) {
    if (!activeDocument || revision.documentId !== activeDocument.id) return;
    if (
      hasPendingChanges &&
      !window.confirm(
        "Hay cambios sin guardar. ¿Quieres reemplazar el borrador con esta revisión?",
      )
    ) {
      return;
    }

    setDraftTitle(revision.title);
    setDraftBody(revision.body);
    setRevisionHistoryOpen(false);
  }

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
      const response = await fetch(`/api/documents/${documentToDelete.id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const result = (await response.json()) as { error?: string };
        throw new Error(result.error ?? "No se pudo eliminar la nota.");
      }
      setDocuments((current) =>
        current.filter((item) => item.id !== documentToDelete.id),
      );
      if (deletingActiveDocument) setActiveDocument(null);
      setDocumentToDelete(null);
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "No se pudo eliminar la nota.",
      );
    } finally {
      setDeleting(false);
    }
  }

  useEffect(() => {
    function handleSaveShortcut(event: KeyboardEvent) {
      if (revisionHistoryOpen) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void saveDocument();
      }
    }
    window.addEventListener("keydown", handleSaveShortcut);
    return () => window.removeEventListener("keydown", handleSaveShortcut);
  }, [revisionHistoryOpen, saveDocument]);

  return (
    <main className="flex h-dvh min-h-0 flex-col overflow-hidden bg-background text-foreground">
      <AppHeader
        libraryCollapsed={sidebarCollapsed}
        viewMode={viewMode}
        title={draftTitle}
        exportFormat={exportFormat}
        hasDocument={Boolean(activeDocument)}
        hasPendingChanges={hasPendingChanges}
        saving={saving}
        onToggleLibrary={toggleSidebar}
        onViewModeChange={setViewMode}
        onTitleChange={setDraftTitle}
        onExportFormatChange={setExportFormat}
        onExport={exportSavedDocument}
        onOpenHistory={() => setRevisionHistoryOpen(true)}
        onSave={() => void saveDocument()}
        onDelete={() => activeDocument && setDocumentToDelete(activeDocument)}
      />

      <EditorWorkspace
        sidebar={
          <DocumentLibrary
            collapsed={sidebarCollapsed}
            loading={loading}
            creating={creating}
            documents={documents}
            folders={folders}
            activeDocumentId={activeDocument?.id ?? null}
            panelRef={sidebarPanelRef}
            onResize={(size) => setSidebarCollapsed(size.inPixels <= 72)}
            onCreate={requestCreateDocument}
            onCreateFolder={createFolder}
            onOpen={(id) => void requestOpenDocument(id)}
            onDelete={setDocumentToDelete}
            onDeleteFolder={(folder) => void deleteFolder(folder)}
            onMoveDocument={async (documentId, folderId) =>
              moveDocument(documentId, folderId)
            }
            onMoveFolder={async (folderId, parentId) =>
              moveFolder(folderId, parentId)
            }
          />
        }
        documentId={activeDocument?.id ?? null}
        viewMode={viewMode}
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

      <RevisionHistoryDialog
        open={revisionHistoryOpen}
        documentId={activeDocument?.id ?? null}
        hasPendingChanges={hasPendingChanges}
        onClose={() => setRevisionHistoryOpen(false)}
        onRestore={restoreRevisionAsDraft}
      />

      <DeleteDocumentDialog
        open={Boolean(documentToDelete)}
        title={documentToDelete?.title ?? ""}
        hasUnsavedChanges={Boolean(
          documentToDelete &&
            documentToDelete.id === activeDocument?.id &&
            hasPendingChanges,
        )}
        deleting={deleting}
        onCancel={() => setDocumentToDelete(null)}
        onConfirm={() => void deleteSelectedDocument()}
      />

      <ErrorToast message={error} onClose={() => setError("")} />
    </main>
  );
}
