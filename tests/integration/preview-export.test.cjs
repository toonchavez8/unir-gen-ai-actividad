const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const {
  startCase,
  recordEvidence,
  requestJson,
  requestText,
  documentRoute,
  createDocument,
  saveDocument,
  readDocumentState,
} = require("../support/http-test-helpers.cjs");

const options = { timeout: 300000 };
const draft = "# Borrador sin guardar\n\n**Texto exclusivo del borrador.**";

async function saveTwoVersions(app) {
  const document = await createDocument(app);
  await saveDocument(app, document.id,
    "Nota guardada · Versión 1",
    "# Versión 1\n\nContenido guardado de la versión 1.",
  );
  return saveDocument(app, document.id,
    "Nota guardada · Versión 2",
    "# Versión 2\n\n**Contenido guardado de la versión 2.**",
  );
}

test("T-07 POST /api/preview representa el borrador y conserva documento e historial", options, async (t) => {
  const app = await startCase(t, "t-07");
  const saved = await saveTwoVersions(app);
  const before = await readDocumentState(app, saved.id);
  assert.deepEqual(before.document, saved);
  assert.equal(before.storedDocument.title, saved.title);
  assert.equal(before.storedDocument.body, saved.body);
  assert.equal(before.revisions.length, 3);
  recordEvidence(app, "checks.jsonl", { phase: "before-preview", state: before });

  const preview = await requestJson(app, "/api/preview", {
    method: "POST",
    body: { documentId: saved.id, markdown: draft, requestId: 7 },
  });
  assert.equal(preview.documentId, saved.id);
  assert.equal(preview.requestId, 7);
  assert.equal(typeof preview.html, "string");
  assert.ok(preview.html.includes("<h1>Borrador sin guardar</h1>"));
  assert.ok(preview.html.includes("<strong>Texto exclusivo del borrador.</strong>"));
  assert.equal(preview.html.includes("Versión 2"), false);

  const after = await readDocumentState(app, saved.id);
  recordEvidence(app, "checks.jsonl", { phase: "after-preview", state: after });
  assert.deepEqual(after, before,
    "Previsualizar debe conservar título, cuerpo, fechas y todas las revisiones.");
});

test("T-08 GET export HTML descarga Versión 2 y excluye el borrador sin guardar", options, async (t) => {
  const app = await startCase(t, "t-08");
  const saved = await saveTwoVersions(app);
  const before = await readDocumentState(app, saved.id);
  assert.deepEqual(before.document, saved);
  assert.equal(before.storedDocument.title, saved.title);
  assert.equal(before.storedDocument.body, saved.body);
  recordEvidence(app, "checks.jsonl", { phase: "before-export", state: before });

  // El borrador se envía solo a preview. El último PUT contiene Versión 2.
  const preview = await requestJson(app, "/api/preview", {
    method: "POST",
    body: { documentId: saved.id, markdown: draft, requestId: 8 },
  });
  assert.ok(preview.html.includes("<h1>Borrador sin guardar</h1>"));

  const { text, headers } = await requestText(app,
    `${documentRoute(saved.id)}/export?format=html`,
  );
  const downloadDirectory = path.join(app.runDirectory, "downloads");
  fs.mkdirSync(downloadDirectory, { recursive: true });
  const downloadPath = path.join(downloadDirectory, "version-2.html");
  fs.writeFileSync(downloadPath, text, "utf8");
  t.diagnostic(`HTML descargado: ${downloadPath}`);
  recordEvidence(app, "checks.jsonl", {
    phase: "export-response",
    downloadPath,
    headers: Object.fromEntries(headers),
  });

  assert.match(headers.get("content-type") ?? "", /text\/html;\s*charset=utf-8/i);
  const disposition = headers.get("content-disposition") ?? "";
  assert.match(disposition, /^attachment\s*;/i);
  assert.match(disposition, /filename="[^"]+\.html"/i);

  const downloadedHtml = fs.readFileSync(downloadPath, "utf8");
  assert.match(downloadedHtml, /^<!doctype html>/i);
  assert.ok(downloadedHtml.includes("<title>Nota guardada · Versión 2</title>"));
  assert.ok(downloadedHtml.includes("<h1>Nota guardada · Versión 2</h1>"));
  assert.ok(downloadedHtml.includes("<h1>Versión 2</h1>"));
  assert.ok(downloadedHtml.includes("<strong>Contenido guardado de la versión 2.</strong>"));
  assert.equal(downloadedHtml.includes("Versión 1"), false);
  assert.equal(downloadedHtml.includes("Contenido guardado de la versión 1."), false);
  assert.equal(downloadedHtml.includes("Borrador sin guardar"), false);
  assert.equal(downloadedHtml.includes("Texto exclusivo del borrador."), false);

  const after = await readDocumentState(app, saved.id);
  recordEvidence(app, "checks.jsonl", { phase: "after-export", state: after });
  assert.deepEqual(after, before);
});
