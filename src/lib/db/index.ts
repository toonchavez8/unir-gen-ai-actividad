import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";

const sqlite = new Database("editor.db");
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");

sqlite.exec(`
  CREATE TABLE IF NOT EXISTS documents (
    id TEXT PRIMARY KEY NOT NULL,
    title TEXT NOT NULL,
    body TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
`);

sqlite.exec(`
  INSERT INTO document_revisions (document_id, version, title, body, created_at)
  SELECT document.id, 1, document.title, document.body, document.updated_at
  FROM documents AS document
  WHERE NOT EXISTS (
    SELECT 1
    FROM document_revisions AS revision
    WHERE revision.document_id = document.id
  );
`);

export const db = drizzle(sqlite, { schema });
