"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { ResizablePanel } from "@/components/ui/resizable";
import { CreateFolderDialog } from "@/components/editor/create-folder-dialog";
import { DeleteFolderDialog } from "@/components/editor/delete-folder-dialog";
import {
  FiChevronDown,
  FiChevronRight,
  FiFileText,
  FiFolder,
  FiFolderPlus,
  FiPlus,
  FiTrash2,
} from "react-icons/fi";
import type { DragEvent, ReactNode, Ref } from "react";
import type { PanelImperativeHandle, PanelSize } from "react-resizable-panels";
import type { DocumentItem, FolderItem } from "@/types/document";

const DRAG_DATA_KEY = "application/x-markdown-editor-item";
const UNFILED_FILTER = "__unfiled__";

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
  onMoveDocument: (documentId: string, folderId: string | null) => Promise<void>;
  onMoveFolder: (folderId: string, parentId: string | null) => Promise<void>;
};

function readDragItem(event: DragEvent): DragItem | null {
  try {
    const value = JSON.parse(event.dataTransfer.getData(DRAG_DATA_KEY)) as Partial<DragItem>;
    if ((value.kind === "document" || value.kind === "folder") && typeof value.id === "string") {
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
  const [collapsedFolderIds, setCollapsedFolderIds] = useState<Set<string>>(new Set());
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const [folderDialogOpen, setFolderDialogOpen] = useState(false);
  const [folderParentId, setFolderParentId] = useState<string | null>(null);
  const [folderToDelete, setFolderToDelete] = useState<FolderItem | null>(null);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);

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

  const foldersById = useMemo(() => new Map(folders.map((folder) => [folder.id, folder])), [folders]);
  const mostRecentlyUpdatedDocument = useMemo(
    () =>
      documents.reduce<DocumentItem | null>(
        (latest, current) => (!latest || current.updatedAt > latest.updatedAt ? current : latest),
        null,
      ),
    [documents],
  );

  const visibleDocuments = useMemo(
    () =>
      documents
        .filter((document) => {
          if (document.id === mostRecentlyUpdatedDocument?.id) return false;
          if (selectedFolderId === UNFILED_FILTER) return document.folderId === null;
          if (selectedFolderId !== null) {
            let currentFolderId = document.folderId;
            const visited = new Set<string>();
            while (currentFolderId && !visited.has(currentFolderId)) {
              if (currentFolderId === selectedFolderId) return true;
              visited.add(currentFolderId);
              currentFolderId = foldersById.get(currentFolderId)?.parentId ?? null;
            }
            return false;
          }
          return true;
        })
        .sort((a, b) => a.title.localeCompare(b.title, "es")),
    [documents, foldersById, mostRecentlyUpdatedDocument, selectedFolderId],
  );

  function getFolderPath(folderId: string | null) {
    const path: string[] = [];
    let currentFolder = folderId ? foldersById.get(folderId) : undefined;
    const visited = new Set<string>();
    while (currentFolder && !visited.has(currentFolder.id)) {
      visited.add(currentFolder.id);
      path.unshift(currentFolder.name);
      currentFolder = currentFolder.parentId ? foldersById.get(currentFolder.parentId) : undefined;
    }
    return path.join(" / ");
  }

  const selectedFolder = selectedFolderId ? foldersById.get(selectedFolderId) : undefined;
  const selectedFilterLabel =
    selectedFolderId === UNFILED_FILTER
      ? "Sin carpeta"
      : selectedFolderId === null || !selectedFolder
        ? "Todas las notas"
        : getFolderPath(selectedFolder.id);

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
      if (document && document.folderId !== folderId) void onMoveDocument(item.id, folderId);
      return;
    }

    const folder = folders.find((candidate) => candidate.id === item.id);
    if (folder && folder.id !== folderId && folder.parentId !== folderId) {
      void onMoveFolder(item.id, folderId);
    }
  }

  function renderDocument(document: DocumentItem) {
    const folderPath = getFolderPath(document.folderId);
    return (
      <li className="min-w-0" key={document.id}>
        <div className="flex min-w-0 items-center gap-1">
          <Button
            aria-current={activeDocumentId === document.id ? "page" : undefined}
            className="h-auto min-h-10 min-w-0 flex-1 justify-start py-2 text-left"
            draggable
            onClick={() => onOpen(document.id)}
            onDragStart={(event) => setDragItem(event, { kind: "document", id: document.id })}
            title={`Abrir o mover ${document.title}`}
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
            className="shrink-0 text-red-500 hover:bg-red-500/10 hover:text-red-400"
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
    const targetKey = `folder:${folder.id}`;

    return (
      <li className="min-w-0" key={folder.id}>
        <div
          className={`flex min-w-0 items-center gap-1 rounded-md ${dropTarget === targetKey ? "bg-primary/15 ring-1 ring-primary" : ""}`}
          onDragLeave={(event) => {
            const nextTarget = event.relatedTarget;
            if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) {
              setDropTarget(null);
            }
          }}
          onDragOver={(event) => allowDrop(event, () => setDropTarget(targetKey))}
          onDrop={(event) => handleDrop(event, folder.id)}
          style={{ paddingLeft: `${depth * 14}px` }}
        >
          <Button
            aria-label={`${expanded ? "Contraer" : "Expandir"} ${folder.name}`}
            aria-expanded={expanded}
            className="size-8"
            onClick={() => toggleFolder(folder.id)}
            size="icon"
            title={`${expanded ? "Contraer" : "Expandir"} ${folder.name}`}
            variant="ghost"
          >
            {expanded ? <FiChevronDown aria-hidden="true" /> : <FiChevronRight aria-hidden="true" />}
          </Button>
          <Button
            aria-pressed={selectedFolderId === folder.id}
            className="min-w-0 flex-1 justify-start truncate px-2"
            draggable
            onClick={() => setSelectedFolderId(folder.id)}
            onDragStart={(event) => setDragItem(event, { kind: "folder", id: folder.id })}
            title={`${getFolderPath(folder.id)} — arrastra para mover; pulsa para filtrar sus notas`}
            variant={selectedFolderId === folder.id ? "secondary" : "ghost"}
          >
            <FiFolder aria-hidden="true" className="shrink-0 text-amber-400" />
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
            className="shrink-0 text-red-500 hover:bg-red-500/10 hover:text-red-400"
            onClick={() => setFolderToDelete(folder)}
            size="icon"
            title={`Eliminar carpeta ${folder.name}`}
            variant="ghost"
          >
            <FiTrash2 aria-hidden="true" size={15} />
          </Button>
        </div>
        {expanded && nestedFolders.length > 0 && (
          <ul className="grid gap-1 pt-1">
            {nestedFolders.map((child) => renderFolder(child, depth + 1))}
          </ul>
        )}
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
              <span className="text-xs text-muted-foreground">Tus documentos</span>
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
                      aria-current={activeDocumentId === document.id ? "page" : undefined}
                      className="size-10"
                      onClick={() => onOpen(document.id)}
                      title={document.title}
                      variant={activeDocumentId === document.id ? "secondary" : "ghost"}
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
                <Button className="min-w-0 px-2" disabled={creating} onClick={onCreate}>
                  <FiPlus aria-hidden="true" />
                  <span className="truncate">Nueva nota</span>
                </Button>
                <Button className="min-w-0 px-2" onClick={() => beginCreateFolder(null)} variant="outline">
                  <FiFolderPlus aria-hidden="true" />
                  <span className="truncate">Carpeta</span>
                </Button>
              </div>

              {loading ? (
                <p className="text-sm text-muted-foreground">Cargando biblioteca…</p>
              ) : (
                <div className="min-h-0 flex-1 overflow-y-auto pr-1">
                  {mostRecentlyUpdatedDocument && (
                    <section aria-label="Nota modificada más recientemente">
                      <p className="mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Última modificación
                      </p>
                      <ul className="grid gap-1">{renderDocument(mostRecentlyUpdatedDocument)}</ul>
                    </section>
                  )}

                  <Button
                    aria-pressed={selectedFolderId === null}
                    className={`mt-3 w-full justify-start ${selectedFolderId === null ? "" : "text-muted-foreground"}`}
                    onClick={() => setSelectedFolderId(null)}
                    variant={selectedFolderId === null ? "secondary" : "ghost"}
                  >
                    <FiFileText aria-hidden="true" />
                    <span className="truncate">Todas las notas</span>
                  </Button>

                  <div
                    className={`mt-1 rounded-md border border-dashed p-1 ${dropTarget === "unfiled" ? "border-primary bg-primary/10" : "border-border"}`}
                    onDragLeave={(event) => {
                      const nextTarget = event.relatedTarget;
                      if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) {
                        setDropTarget(null);
                      }
                    }}
                    onDragOver={(event) => allowDrop(event, () => setDropTarget("unfiled"))}
                    onDrop={(event) => handleDrop(event, null)}
                  >
                    <Button
                      aria-pressed={selectedFolderId === UNFILED_FILTER}
                      className="w-full justify-start"
                      onClick={() => setSelectedFolderId(UNFILED_FILTER)}
                      variant={selectedFolderId === UNFILED_FILTER ? "secondary" : "ghost"}
                    >
                      <FiFolder aria-hidden="true" />
                      <span className="truncate">Sin carpeta</span>
                    </Button>
                    <p className="px-2 pb-1 text-xs text-muted-foreground">
                      Suelta aquí notas para quitarles la carpeta o carpetas para moverlas al nivel principal.
                    </p>
                  </div>

                  <div className="mt-4">
                    <p className="mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Filtrar por carpeta
                    </p>
                    {(foldersByParent.get(null) ?? []).length > 0 ? (
                      <ul className="grid gap-1">
                        {(foldersByParent.get(null) ?? []).map((folder) => renderFolder(folder, 0))}
                      </ul>
                    ) : (
                      <p className="px-1 text-sm text-muted-foreground">Todavía no hay carpetas.</p>
                    )}
                  </div>

                  <section aria-label="Notas del filtro seleccionado" className="mt-4">
                    <div className="mb-2 flex items-center justify-between gap-2 px-1">
                      <h2 className="truncate text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {selectedFilterLabel}
                      </h2>
                      <span className="shrink-0 text-xs text-muted-foreground">{visibleDocuments.length}</span>
                    </div>
                    {visibleDocuments.length > 0 ? (
                      <ul className="grid gap-1">{visibleDocuments.map(renderDocument)}</ul>
                    ) : (
                      <p className="px-1 text-sm text-muted-foreground">
                        {mostRecentlyUpdatedDocument && selectedFolderId !== null
                          ? "No hay otras notas en este filtro. La más reciente aparece arriba."
                          : "No hay otras notas en esta biblioteca."}
                      </p>
                    )}
                  </section>
                </div>
              )}
            </>
          )}
          <CreateFolderDialog
            open={folderDialogOpen}
            parentFolderName={folderParentId ? folders.find((folder) => folder.id === folderParentId)?.name ?? null : null}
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
                if (selectedFolderId === folderToDelete.id) {
                  setSelectedFolderId(folderToDelete.parentId);
                }
              }
              setFolderToDelete(null);
            }}
          />
        </aside>
    </ResizablePanel>
  );
}
