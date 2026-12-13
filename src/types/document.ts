export type DocumentItem = {
  id: string;
  title: string;
  body: string;
  folderId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type FolderItem = {
  id: string;
  name: string;
  parentId: string | null;
  createdAt: string;
};

export type IncomingDocumentLink = {
  sourceId: string;
  sourceTitle: string;
};

export type PendingNavigation =
  { kind: "create" } | { kind: "open"; id: string };

export type EditorViewMode = "edit" | "split" | "preview";

export type ExportFormat = "html" | "markdown" | "pdf";

export type DocumentRevision = {
  id: number;
  documentId: string;
  version: number;
  title: string;
  body: string;
  createdAt: string;
};
