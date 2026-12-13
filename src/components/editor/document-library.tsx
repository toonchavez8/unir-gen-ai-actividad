"use client";

import type { DragEvent, ReactNode, Ref } from "react";
import { useMemo, useState } from "react";
import {
  FiChevronRight,
  FiFileText,
  FiFolder,
  FiFolderPlus,
  FiPlus,
  FiTrash2,
} from "react-icons/fi";
import type { PanelImperativeHandle, PanelSize } from "react-resizable-panels";
import { CreateFolderDialog } from "@/components/editor/create-folder-dialog";
import { DeleteFolderDialog } from "@/components/editor/delete-folder-dialog";
import { DocumentLinksPanel } from "@/components/editor/document-links-panel";
import { Button } from "@/components/ui/button";
import { ResizablePanel } from "@/components/ui/resizable";
import { cn } from "@/lib/utils";
import type { DocumentItem, FolderItem } from "@/types/document";

const DRAG_DATA_KEY = "application/x-markdown-editor-item";

type DragItem = { kind: "document" | "folder"; id: string };

type DocumentLibraryProps = {
  collapsed: boolean;
  loading: boolean;
  creating: boolean;
  documents: DocumentItem[];
  folders: FolderItem[];
  activeDocumentId: string | null;
  panelRef: Ref<PanelImperativeHandle | null>;
  onResize: (size: PanelSize) => void;
  onCreate: () => void;
  onCreateFolder: (name: string, parentId: string | null) => Promise<boolean>;
  onOpen: (id: string) => void;
  onDelete: (document: DocumentItem) => void;
  onDeleteFolder: (folder: FolderItem) => void;
  onMoveDocument: (
    documentId: string,
    folderId: string | null,
  ) => Promise<void>;
  onMoveFolder: (folderId: string, parentId: string | null) => Promise<void>;
};

function readDragItem(event: DragEvent): DragItem | null {
  try {
    const value = JSON.parse(
      event.dataTransfer.getData(DRAG_DATA_KEY),
    ) as Partial<DragItem>;
    if (
      (value.kind === "document" || value.kind === "folder") &&
      typeof value.id === "string"
    ) {
      return { kind: value.kind, id: value.id };
    }
  } catch {
    return null;
  }
  return null;
}

function setDragItem(event: DragEvent, item: DragItem) {
  event.dataTransfer.effectAllowed = "move";
  event.dataTransfer.setData(DRAG_DATA_KEY, JSON.stringify(item));
}

function allowDrop(event: DragEvent, onHover: () => void) {
  if (!Array.from(event.dataTransfer.types).includes(DRAG_DATA_KEY)) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = "move";
  onHover();
}

export function DocumentLibrary({
  collapsed,
  loading,
  creating,
  documents,
  folders,
  activeDocumentId,
  panelRef,
  onResize,
  onCreate,
  onCreateFolder,
  onOpen,
  onDelete,
  onDeleteFolder,
  onMoveDocument,
  onMoveFolder,
}: DocumentLibraryProps) {
  const [collapsedFolderIds, setCollapsedFolderIds] = useState<Set<string>>(
    new Set(),
  );
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const [folderDialogOpen, setFolderDialogOpen] = useState(false);
  const [folderParentId, setFolderParentId] = useState<string | null>(null);
  const [folderToDelete, setFolderToDelete] = useState<FolderItem | null>(null);

  const foldersByParent = useMemo(() => {
    const grouped = new Map<string | null, FolderItem[]>();
    for (const folder of folders) {
      const siblings = grouped.get(folder.parentId) ?? [];
      siblings.push(folder);
      grouped.set(folder.parentId, siblings);
    }
    for (const siblings of grouped.values()) {
      siblings.sort((a, b) => a.name.localeCompare(b.name, "es"));
    }
    return grouped;
  }, [folders]);

  const foldersById = useMemo(
    () => new Map(folders.map((folder) => [folder.id, folder])),
    [folders],
  );
  const documentsByFolder = useMemo(() => {
    const grouped = new Map<string | null, DocumentItem[]>();
    for (const document of documents) {
      const siblings = grouped.get(document.folderId) ?? [];
      siblings.push(document);
      grouped.set(document.folderId, siblings);
    }
    for (const siblings of grouped.values()) {
      siblings.sort((a, b) => a.title.localeCompare(b.title, "es"));
    }
    return grouped;
  }, [documents]);

  const mostRecentlyUpdatedDocument = useMemo(
    () =>
      documents.reduce<DocumentItem | null>(
        (latest, current) =>
          !latest || current.updatedAt > latest.updatedAt ? current : latest,
        null,
      ),
    [documents],
  );

  function getFolderPath(folderId: string | null) {
    const path: string[] = [];
    let currentFolder = folderId ? foldersById.get(folderId) : undefined;
    const visited = new Set<string>();
    while (currentFolder && !visited.has(currentFolder.id)) {
      visited.add(currentFolder.id);
      path.unshift(currentFolder.name);
      currentFolder = currentFolder.parentId
        ? foldersById.get(currentFolder.parentId)
        : undefined;
    }
    return path.join(" / ");
  }

  function beginCreateFolder(parentId: string | null) {
    setFolderParentId(parentId);
    setFolderDialogOpen(true);
  }

  function toggleFolder(folderId: string) {
    setCollapsedFolderIds((current) => {
      const next = new Set(current);
      if (next.has(folderId)) next.delete(folderId);
      else next.add(folderId);
      return next;
    });
  }

  function handleDrop(event: DragEvent, folderId: string | null) {
    event.preventDefault();
    event.stopPropagation();
    setDropTarget(null);
    const item = readDragItem(event);
    if (!item) return;

    if (item.kind === "document") {
      const document = documents.find((candidate) => candidate.id === item.id);
      if (document && document.folderId !== folderId)
        void onMoveDocument(item.id, folderId);
      return;
    }

    const folder = folders.find((candidate) => candidate.id === item.id);
    if (folder && folder.id !== folderId && folder.parentId !== folderId) {
      void onMoveFolder(item.id, folderId);
    }
  }

  function renderDocument(
    document: DocumentItem,
    depth = 0,
    isQuickAccess = false,
  ) {
    const folderPath = getFolderPath(document.folderId);
    return (
      <li className="min-w-0" key={document.id}>
        <div
          className="flex min-w-0 items-center gap-1"
          style={{ paddingLeft: `${depth * 14}px` }}
        >
          <Button
            aria-current={activeDocumentId === document.id ? "page" : undefined}
            className={cn(
              "h-auto min-h-10 min-w-0 flex-1 justify-start py-2 text-left",
              isQuickAccess && "border border-primary/30 bg-primary/5",
            )}
            draggable
            onClick={() => onOpen(document.id)}
            onDragStart={(event) =>
              setDragItem(event, { kind: "document", id: document.id })
            }
            title={`${isQuickAccess ? "Acceso rápido: " : "Abrir o mover "}${document.title}`}
            variant={activeDocumentId === document.id ? "secondary" : "ghost"}
          >
            <FiFileText aria-hidden="true" className="shrink-0 text-primary" />
            <span className="flex min-w-0 flex-col items-start">
              <span className="max-w-full truncate">{document.title}</span>
              <span className="max-w-full truncate text-xs font-normal text-muted-foreground">
                {folderPath || "Sin carpeta"}
              </span>
            </span>
          </Button>
          <Button
            aria-label={`Eliminar ${document.title}`}
            className="shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={() => onDelete(document)}
            size="icon"
            title={`Eliminar ${document.title}`}
            variant="ghost"
          >
            <FiTrash2 aria-hidden="true" size={16} />
          </Button>
        </div>
      </li>
    );
  }

  function renderFolder(folder: FolderItem, depth: number): ReactNode {
    const expanded = !collapsedFolderIds.has(folder.id);
    const nestedFolders = foldersByParent.get(folder.id) ?? [];
    const nestedDocuments = documentsByFolder.get(folder.id) ?? [];
    const targetKey = `folder:${folder.id}`;

    return (
      <li className="min-w-0" key={folder.id}>
        <section
          aria-label={`Carpeta ${folder.name}`}
          className={cn(
            "flex min-w-0 items-center gap-1 rounded-md transition-colors duration-150",
            dropTarget === targetKey && "bg-primary/15 ring-1 ring-primary",
          )}
          onDragLeave={(event) => {
            const nextTarget = event.relatedTarget;
            if (
              !(nextTarget instanceof Node) ||
              !event.currentTarget.contains(nextTarget)
            ) {
              setDropTarget(null);
            }
          }}
          onDragOver={(event) =>
            allowDrop(event, () => setDropTarget(targetKey))
          }
          onDrop={(event) => handleDrop(event, folder.id)}
          style={{ paddingLeft: `${depth * 14}px` }}
        >
          <Button
            aria-label={`${expanded ? "Contraer" : "Expandir"} carpeta ${folder.name}`}
            aria-expanded={expanded}
            className="min-w-0 flex-1 justify-start truncate px-2"
            draggable
            onClick={() => toggleFolder(folder.id)}
            onDragStart={(event) =>
              setDragItem(event, { kind: "folder", id: folder.id })
            }
            title={`${expanded ? "Contraer" : "Expandir"} ${folder.name}; arrastra para mover`}
            variant="ghost"
          >
            <FiChevronRight
              aria-hidden="true"
              className={`shrink-0 transition-transform duration-200 motion-reduce:transition-none ${expanded ? "rotate-90" : ""}`}
            />
            <FiFolder aria-hidden="true" className="shrink-0 text-primary" />
            <span className="truncate">{folder.name}</span>
          </Button>
          <Button
            aria-label={`Crear subcarpeta en ${folder.name}`}
            className="shrink-0 text-muted-foreground"
            onClick={() => beginCreateFolder(folder.id)}
            size="icon"
            title={`Crear subcarpeta en ${folder.name}`}
            variant="ghost"
          >
            <FiFolderPlus aria-hidden="true" size={15} />
          </Button>
          <Button
            aria-label={`Eliminar carpeta ${folder.name}`}
            className="shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={() => setFolderToDelete(folder)}
            size="icon"
            title={`Eliminar carpeta ${folder.name}`}
            variant="ghost"
          >
            <FiTrash2 aria-hidden="true" size={15} />
          </Button>
        </section>
        <div
          aria-hidden={!expanded}
          className={cn(
            "grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none",
            expanded ? "opacity-100" : "opacity-0",
          )}
          inert={!expanded}
          style={{ gridTemplateRows: expanded ? "1fr" : "0fr" }}
        >
          <ul className="min-h-0 overflow-hidden grid gap-1 pt-1">
            {nestedFolders.map((child) => renderFolder(child, depth + 1))}
            {nestedDocuments.map((document) =>
              renderDocument(document, depth + 1),
            )}
            {nestedFolders.length === 0 && nestedDocuments.length === 0 && (
              <li
                className="py-1 text-xs text-muted-foreground"
                style={{ paddingLeft: `${(depth + 1) * 14}px` }}
              >
                Carpeta vacía
              </li>
            )}
          </ul>
        </div>
      </li>
    );
  }

  async function createFolder(name: string) {
    return onCreateFolder(name, folderParentId);
  }

  return (
    <ResizablePanel
      className="min-w-0"
      collapsedSize={56}
      collapsible
      defaultSize="20%"
      minSize={190}
      maxSize="38%"
      onResize={onResize}
      panelRef={panelRef}
    >
      <aside
        aria-label="Biblioteca de notas"
        className={`flex h-full min-h-0 flex-col border-r border-border bg-card ${collapsed ? "items-center px-1.5 py-3" : "p-4"}`}
      >
        {!collapsed && (
          <div className="mb-5">
            <span className="text-xs text-muted-foreground">
              Tus documentos
            </span>
            <h1 className="mt-1 text-xl font-semibold">Biblioteca</h1>
          </div>
        )}

        {collapsed ? (
          <>
            <Button
              aria-label="Nueva nota"
              className="mb-3"
              disabled={creating}
              onClick={onCreate}
              title="Nueva nota"
              size="icon"
            >
              <FiPlus aria-hidden="true" />
            </Button>
            <ul className="grid min-h-0 w-full justify-items-center gap-1 overflow-y-auto">
              {documents.map((document) => (
                <li className="flex w-full justify-center" key={document.id}>
                  <Button
                    aria-label={`Abrir ${document.title}`}
                    aria-current={
                      activeDocumentId === document.id ? "page" : undefined
                    }
                    className="size-10"
                    onClick={() => onOpen(document.id)}
                    title={document.title}
                    variant={
                      activeDocumentId === document.id ? "secondary" : "ghost"
                    }
                  >
                    <FiFileText aria-hidden="true" />
                  </Button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <>
            <div className="mb-3 grid grid-cols-2 gap-2">
              <Button
                className="min-w-0 px-2"
                disabled={creating}
                onClick={onCreate}
              >
                <FiPlus aria-hidden="true" />
                <span className="truncate">Nueva nota</span>
              </Button>
              <Button
                className="min-w-0 px-2"
                onClick={() => beginCreateFolder(null)}
                variant="outline"
              >
                <FiFolderPlus aria-hidden="true" />
                <span className="truncate">Carpeta</span>
              </Button>
            </div>

            {loading ? (
              <p className="text-sm text-muted-foreground">
                Cargando biblioteca…
              </p>
            ) : (
              <div className="min-h-0 flex-1 overflow-y-auto pr-1">
                {mostRecentlyUpdatedDocument && (
                  <section aria-label="Nota modificada más recientemente">
                    <p className="mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Archivo editado recientemente
                    </p>
                    <ul className="grid gap-1">
                      {renderDocument(mostRecentlyUpdatedDocument, 0, true)}
                    </ul>
                  </section>
                )}

                <section
                  aria-label="Sin carpeta"
                  className={cn(
                    "mt-4 rounded-md border border-dashed p-1 transition-colors duration-150",
                    dropTarget === "unfiled"
                      ? "border-primary bg-primary/10"
                      : "border-border",
                  )}
                  onDragLeave={(event) => {
                    const nextTarget = event.relatedTarget;
                    if (
                      !(nextTarget instanceof Node) ||
                      !event.currentTarget.contains(nextTarget)
                    ) {
                      setDropTarget(null);
                    }
                  }}
                  onDragOver={(event) =>
                    allowDrop(event, () => setDropTarget("unfiled"))
                  }
                  onDrop={(event) => handleDrop(event, null)}
                >
                  <div className="flex items-center gap-2 px-2 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <FiFolder aria-hidden="true" />
                    <span>Sin carpeta</span>
                  </div>
                  {(documentsByFolder.get(null) ?? []).length > 0 ? (
                    <ul className="grid gap-1">
                      {(documentsByFolder.get(null) ?? []).map((document) =>
                        renderDocument(document),
                      )}
                    </ul>
                  ) : (
                    <p className="px-2 pb-2 text-xs text-muted-foreground">
                      Suelta notas aquí para quitarles la carpeta; las carpetas
                      soltadas pasarán al nivel principal.
                    </p>
                  )}
                </section>

                <div className="mt-4">
                  <p className="mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Carpetas
                  </p>
                  {(foldersByParent.get(null) ?? []).length > 0 ? (
                    <ul className="grid gap-1">
                      {(foldersByParent.get(null) ?? []).map((folder) =>
                        renderFolder(folder, 0),
                      )}
                    </ul>
                  ) : (
                    <p className="px-1 text-sm text-muted-foreground">
                      Todavía no hay carpetas.
                    </p>
                  )}
                </div>

                <DocumentLinksPanel
                  documentId={activeDocumentId}
                  documents={documents}
                  onOpenDocument={onOpen}
                />
              </div>
            )}
          </>
        )}
        <CreateFolderDialog
          open={folderDialogOpen}
          parentFolderName={
            folderParentId
              ? (folders.find((folder) => folder.id === folderParentId)?.name ??
                null)
              : null
          }
          onClose={() => setFolderDialogOpen(false)}
          onCreate={createFolder}
        />
        <DeleteFolderDialog
          folderName={folderToDelete?.name ?? ""}
          open={Boolean(folderToDelete)}
          onCancel={() => setFolderToDelete(null)}
          onConfirm={() => {
            if (folderToDelete) {
              onDeleteFolder(folderToDelete);
            }
            setFolderToDelete(null);
          }}
        />
      </aside>
    </ResizablePanel>
  );
}
