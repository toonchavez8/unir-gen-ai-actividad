import {
  foreignKey,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const folders = sqliteTable(
  "folders",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    parentId: text("parent_id"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => ({
    parentReference: foreignKey({
      columns: [table.parentId],
      foreignColumns: [table.id],
    }).onDelete("restrict"),
  }),
);

export const documents = sqliteTable("documents", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  body: text("body").notNull().default(""),
  folderId: text("folder_id").references(() => folders.id, {
    onDelete: "set null",
  }),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});

export const documentLinks = sqliteTable(
  "document_links",
  {
    sourceId: text("source_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    targetId: text("target_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
  },
  (table) => ({
    sourceTargetPrimaryKey: primaryKey({
      columns: [table.sourceId, table.targetId],
    }),
  }),
);

export const documentRevisions = sqliteTable(
  "document_revisions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    documentId: text("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => ({
    documentVersionUnique: uniqueIndex(
      "document_revisions_document_version_unique",
    ).on(table.documentId, table.version),
  }),
);

export type Document = typeof documents.$inferSelect;
export type Folder = typeof folders.$inferSelect;
export type DocumentLink = typeof documentLinks.$inferSelect;
export type DocumentRevision = typeof documentRevisions.$inferSelect;
