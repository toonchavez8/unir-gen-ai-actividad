import { defineConfig } from "drizzle-kit";
import { getDatabasePath } from "./src/lib/db/path.mjs";

export default defineConfig({
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
  dialect: "sqlite",
  dbCredentials: {
    url: getDatabasePath(),
  },
});
