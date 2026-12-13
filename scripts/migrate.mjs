import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { getDatabasePath } from "../src/lib/db/path.mjs";

const databasePath = getDatabasePath();
const migrationsFolder = fileURLToPath(new URL("../drizzle", import.meta.url));
const sqlite = new Database(databasePath);

try {
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  migrate(drizzle(sqlite), { migrationsFolder });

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

  console.log(`Migraciones de SQLite aplicadas en ${databasePath}`);
} finally {
  sqlite.close();
}
