import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { connection } from "next/server";
import { getDatabasePath } from "./path.mjs";
import * as schema from "./schema";

function openDatabase() {
  const sqlite = new Database(getDatabasePath(), { fileMustExist: true });
  sqlite.pragma("foreign_keys = ON");
  return drizzle(sqlite, { schema });
}

let db: ReturnType<typeof openDatabase> | undefined;

export async function getDb() {
  await connection();
  db ??= openDatabase();
  return db;
}
