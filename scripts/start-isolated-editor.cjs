const fs = require("node:fs/promises");
const path = require("node:path");
const { createIsolatedAppServer } = require("../tests/support/isolated-app-server.cjs");
const { createDocument, saveDocument } = require("../tests/support/http-test-helpers.cjs");

const app = createIsolatedAppServer({ label: "t-16-manual" });
let stopping = false;

async function stop() {
  if (stopping) return;
  stopping = true;
  try {
    await app.close();
    process.exitCode = 0;
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  }
}

process.on("SIGINT", stop);
process.on("SIGTERM", stop);

async function main() {
  await app.start();
  const document = await createDocument(app);
  await saveDocument(app, document.id, "T-16 manual · Versión 1", "# Versión 1\n\nPrimera versión guardada.");
  await saveDocument(app, document.id, "T-16 manual · Versión 2", "# Versión 2\n\nÚltima versión guardada para imprimir.");
  const destination = path.join(app.runDirectory, "downloads");
  await fs.mkdir(destination, { recursive: true });
  console.log(`Abre el editor de pruebas en ${app.url}`);
  console.log("Abre T-16 manual · Versión 2 y escribe Borrador sin guardar sin guardarlo.");
  console.log(`Guarda el PDF y las capturas de la comprobación en ${destination}`);
  console.log(`SQLite de este entorno: ${app.databasePath}`);
  console.log("Pulsa Ctrl+C en esta terminal al terminar para cerrar Next.");
}

main().catch(async (error) => {
  console.error(error);
  await app.close();
  process.exitCode = 1;
});
