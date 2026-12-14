const assert = require("node:assert/strict");
const { test } = require("node:test");
const {
  startCase,
  recordEvidence,
  requestJson,
  documentRoute,
  createDocument,
  saveDocument,
  readRows,
  readRevisions,
} = require("../support/http-test-helpers.cjs");

const options = { timeout: 300000 };

async function assertHistory(app, documentId, expectedContents) {
  const rows = readRevisions(app, documentId);
  assert.equal(rows.length, expectedContents.length);
  assert.deepEqual(
    rows.map(({ version, title, body }) => ({ version, title, body })),
    expectedContents,
  );
  for (const row of rows) {
    assert.equal(row.document_id, documentId);
    assert.ok(Number.isFinite(row.created_at));
  }

  const history = await requestJson(app, `${documentRoute(documentId)}/revisions`);
  const expectedApi = rows.slice(-3).reverse().map((row) => ({
    id: row.id,
    documentId: row.document_id,
    version: row.version,
    title: row.title,
    body: row.body,
    createdAt: new Date(row.created_at).toISOString(),
  }));
  assert.deepEqual(history, expectedApi);
  return rows;
}

test("T-09a registra revisión inicial y agrega una por cambio de cuerpo o solo título", options, async (t) => {
  const app = await startCase(t, "t-09a");
  const document = await createDocument(app);
  const expected = [{ version: 1, title: document.title, body: "" }];
  const initialRows = await assertHistory(app, document.id, expected);

  const body = "# Cuerpo nuevo\n\nUn cambio real.";
  await saveDocument(app, document.id, document.title, body);
  expected.push({ version: 2, title: document.title, body });
  const bodyRows = await assertHistory(app, document.id, expected);
  assert.deepEqual(bodyRows.slice(0, 1), initialRows);

  const title = "Cambio exclusivo de título";
  const saved = await saveDocument(app, document.id, title, body);
  expected.push({ version: 3, title, body });
  const titleRows = await assertHistory(app, document.id, expected);
  assert.deepEqual(titleRows.slice(0, 2), bodyRows);
  assert.deepEqual(await requestJson(app, documentRoute(document.id)), saved);
  recordEvidence(app, "checks.jsonl", { revisions: titleRows });
});

test("T-09b un PUT idéntico conserva la cantidad total de revisiones y la última versión", options, async (t) => {
  const app = await startCase(t, "t-09b");
  const document = await createDocument(app);
  await saveDocument(app, document.id, document.title, "Primer cuerpo");
  await saveDocument(app, document.id, "Título ya guardado", "Primer cuerpo");
  await saveDocument(app, document.id, "Título ya guardado", "Cuerpo final guardado");

  // El payload se obtiene del último GET, sin sustituir el guardado por un mock.
  const saved = await requestJson(app, documentRoute(document.id));
  const rowsBefore = readRevisions(app, document.id);
  const [before] = readRows(app,
    "SELECT COUNT(*) AS count, MAX(version) AS latestVersion FROM document_revisions WHERE document_id = ?",
    document.id,
  );
  assert.deepEqual(before, { count: 4, latestVersion: 4 });
  const apiBefore = await requestJson(app, `${documentRoute(document.id)}/revisions`);
  recordEvidence(app, "checks.jsonl", { phase: "before-identical-put", summary: before, revisions: rowsBefore });

  await saveDocument(app, saved.id, saved.title, saved.body);

  const [after] = readRows(app,
    "SELECT COUNT(*) AS count, MAX(version) AS latestVersion FROM document_revisions WHERE document_id = ?",
    document.id,
  );
  const rowsAfter = readRevisions(app, document.id);
  const apiAfter = await requestJson(app, `${documentRoute(document.id)}/revisions`);
  const documentAfter = await requestJson(app, documentRoute(document.id));
  recordEvidence(app, "checks.jsonl", { phase: "after-identical-put", summary: after, revisions: rowsAfter });
  t.diagnostic(`PUT idéntico: antes=${JSON.stringify(before)} después=${JSON.stringify(after)}`);

  // Criterio aprobado. Si el servidor crea una revisión adicional, el test falla.
  assert.deepEqual(after, before, "Un PUT idéntico debe conservar el total de revisiones y su última versión.");
  assert.deepEqual(rowsAfter, rowsBefore, "Todas las revisiones deben permanecer intactas.");
  assert.deepEqual(apiAfter, apiBefore);
  assert.equal(documentAfter.id, saved.id);
  assert.equal(documentAfter.title, saved.title);
  assert.equal(documentAfter.body, saved.body);
});
