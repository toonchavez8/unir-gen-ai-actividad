import { join } from "node:path";

export function getDatabasePath() {
  const mountPath = process.env.RAILWAY_VOLUME_MOUNT_PATH;
  if (mountPath) return join(mountPath, "editor.db");

  if (process.env.RAILWAY_ENVIRONMENT_ID) {
    throw new Error("Configura un volumen persistente en /data para SQLite.");
  }

  return "./editor.db";
}
