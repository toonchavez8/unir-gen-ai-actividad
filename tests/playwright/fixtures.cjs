const fs = require("node:fs/promises");
const path = require("node:path");
const { test: base, expect } = require("@playwright/test");
const { createIsolatedAppServer } = require("../support/isolated-app-server.cjs");

const test = base.extend({
  app: [async ({ page }, use, testInfo) => {
    const caseId = testInfo.title.match(/^T-\d+/)?.[0] ?? "SMOKE";
    const app = createIsolatedAppServer({ label: caseId.toLowerCase() });
    console.log(`[${caseId}] SQLite ${app.databasePath}`);
    console.log(`[${caseId}] Logs ${app.runDirectory}`);
    try {
      await app.start();
      await testInfo.attach(`${caseId}-entorno`, {
        path: path.join(app.runDirectory, "run.json"),
        contentType: "application/json",
      });
      await use(app);
    } finally {
      try {
        if (!page.isClosed()) {
          const screenshot = testInfo.outputPath(`${caseId}-estado-final.png`);
          await page.screenshot({ path: screenshot, fullPage: true, timeout: 10000 });
          await testInfo.attach(`${caseId}-estado-final`, { path: screenshot, contentType: "image/png" });
        }
      } finally {
        await app.close();
      }
    }
  }, { timeout: 360000 }],
});

const bodyInput = (page) => page.getByRole("textbox", { name: "Contenido Markdown de la nota", exact: true });
const titleInput = (page) => page.getByRole("textbox", { name: "Título de la nota", exact: true });

async function openEditor(page, app) {
  const response = await page.goto(app.url, { waitUntil: "domcontentloaded" });
  expect(response.status()).toBe(200);
  const library = page.getByRole("complementary", { name: "Biblioteca de notas", exact: true });
  await expect(library).toBeVisible();
  await expect(library.getByText("Cargando biblioteca…", { exact: true })).toHaveCount(0);
  await expect(library.getByRole("button", { name: "Nueva nota", exact: true })).toBeEnabled();
}

function isDocumentResponse(response, documentId, method) {
  return new URL(response.url()).pathname === `/api/documents/${documentId}` &&
    response.request().method() === method;
}

async function saveFromEditor(page, documentId, shortcut = false) {
  const responsePromise = page.waitForResponse((response) =>
    isDocumentResponse(response, documentId, "PUT"),
  );
  if (shortcut) await bodyInput(page).press("Control+s");
  else await page.getByRole("button", { name: "Guardar versión", exact: true }).click();
  const response = await responsePromise;
  expect(response.status()).toBe(200);
  const saved = await response.json();
  await expect(page.getByText("Todo guardado", { exact: true })).toBeVisible();
  await expect(bodyInput(page)).toBeEnabled();
  return saved;
}

async function createNote(page, title, body) {
  const responsePromise = page.waitForResponse((response) =>
    new URL(response.url()).pathname === "/api/documents" &&
    response.request().method() === "POST",
  );
  await page.getByRole("complementary", { name: "Biblioteca de notas", exact: true })
    .getByRole("button", { name: "Nueva nota", exact: true }).click();
  const response = await responsePromise;
  expect(response.status()).toBe(201);
  const document = await response.json();
  await expect(titleInput(page)).toHaveValue(document.title);
  await titleInput(page).fill(title);
  await bodyInput(page).fill(body);
  return saveFromEditor(page, document.id);
}

async function openNote(page, document) {
  const responsePromise = page.waitForResponse((response) =>
    isDocumentResponse(response, document.id, "GET"),
  );
  await page.getByRole("region", { name: "Sin carpeta", exact: true })
    .getByTitle(`Abrir o mover ${document.title}`, { exact: true }).click();
  expect((await responsePromise).status()).toBe(200);
  await expect(titleInput(page)).toHaveValue(document.title);
  await expect(bodyInput(page)).toHaveValue(document.body);
}

async function saveCaseDownload(download, caseId, testInfo) {
  const filename = path.basename(download.suggestedFilename())
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, "-");
  const destination = testInfo.outputPath("downloads", `${caseId}-${filename}`);
  await fs.mkdir(path.dirname(destination), { recursive: true });
  await download.saveAs(destination);
  await testInfo.attach(`${caseId}-${filename}`, {
    path: destination,
    contentType: filename.endsWith(".html") ? "text/html" : "text/markdown",
  });
  return destination;
}

module.exports = {
  test, expect, bodyInput, titleInput, openEditor, createNote, openNote,
  saveFromEditor, isDocumentResponse, saveCaseDownload,
};
