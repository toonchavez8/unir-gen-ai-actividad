const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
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

test("T-01 crea, lista y abre A y B por sus propios IDs", options, async (t) => {
  const app = await startCase(t, "t-01");
  assert.deepEqual(await requestJson(app, "/api/documents"), []);
  const a = await createDocument(app);
  const b = await createDocument(app);
  assert.notEqual(a.id, b.id);

  const savedA = await saveDocument(app, a.id, "A · Clase", "# Texto de A\n\nContenido exclusivo de A.");
  const savedB = await saveDocument(app, b.id, "B · Lectura", "# Texto de B\n\nContenido exclusivo de B.");
  const listed = await requestJson(app, "/api/documents");
  assert.equal(listed.length, 2);
  assert.deepEqual(listed.map((item) => item.id).sort(), [a.id, b.id].sort());

  for (const saved of [savedA, savedB]) {
    assert.deepEqual(listed.find((item) => item.id === saved.id), saved);
    assert.deepEqual(await requestJson(app, documentRoute(saved.id)), saved);
  }
});

test("T-02 recupera título y Markdown en un segundo proceso con la misma SQLite", options, async (t) => {
  const app = await startCase(t, "t-02");
  const document = await createDocument(app);
  const saved = await saveDocument(
    app,
    document.id,
    "Persistencia · español",
    "# Primer proceso\n\nÁrbol, ñ y Unicode ✓.\n\n```js\nconst valor = 42;\n```",
  );
  const firstPid = app.processId;
  const firstDatabasePath = fs.realpathSync.native(app.databasePath);
  const before = readRevisions(app, saved.id);
  assert.ok(Number.isInteger(firstPid));

  // close() exige que termine el proceso y su árbol antes de devolver el control.
  await app.close();
  assert.equal(app.processId, null);
  assert.equal(app.url, null);
  assert.equal(fs.existsSync(path.join(app.runDirectory, "server.pid")), false);

  // start() reutiliza la copia preparada y su archivo SQLite, con un nuevo proceso.
  await app.start();
  const secondPid = app.processId;
  assert.ok(Number.isInteger(secondPid));
  assert.notEqual(secondPid, firstPid);
  assert.equal(fs.realpathSync.native(app.databasePath), firstDatabasePath);
  assert.deepEqual(await requestJson(app, documentRoute(saved.id)), saved);
  assert.deepEqual(readRevisions(app, saved.id), before);
  recordEvidence(app, "checks.jsonl", { firstPid, secondPid, databasePath: firstDatabasePath });
  t.diagnostic(`Procesos consecutivos ${firstPid} y ${secondPid}; SQLite ${firstDatabasePath}`);
});

test("T-03 rechaza títulos vacíos y de espacios y conserva datos e historial", options, async (t) => {
  const app = await startCase(t, "t-03");
  const document = await createDocument(app);
  const saved = await saveDocument(app, document.id, "Título válido", "Contenido que debe conservarse.");
  const beforeApiHistory = await requestJson(app, `${documentRoute(saved.id)}/revisions`);
  const beforeSqlHistory = readRevisions(app, saved.id);

  for (const title of ["", "   "]) {
    const rejected = await requestJson(app, documentRoute(saved.id), {
      method: "PUT",
      status: 400,
      body: { title, body: "Este cuerpo rechazado tampoco debe persistir." },
    });
    assert.equal(typeof rejected.error, "string");
    assert.ok(rejected.error.length > 0);
    assert.deepEqual(await requestJson(app, documentRoute(saved.id)), saved);
    assert.deepEqual(await requestJson(app, `${documentRoute(saved.id)}/revisions`), beforeApiHistory);
    assert.deepEqual(readRevisions(app, saved.id), beforeSqlHistory);
  }
});

test("T-04 borra B, todas sus revisiones y sus vínculos, y conserva A, C y A → C", options, async (t) => {
  const app = await startCase(t, "t-04");
  const a = await createDocument(app);
  const b = await createDocument(app);
  const c = await createDocument(app);
  const savedA = await saveDocument(app, a.id, "A conservada", "Contenido A");
  const savedC = await saveDocument(app, c.id, "C conservada", "Contenido C");

  // Cuatro revisiones totales de B exceden el límite de tres de la API de historial.
  for (const body of ["B versión uno", "B versión dos", "B versión tres"]) {
    await saveDocument(app, b.id, "B eliminada", body);
  }
  assert.equal(readRevisions(app, b.id).length, 4);
  for (const [sourceId, targetId] of [[a.id, b.id], [b.id, a.id], [b.id, c.id], [a.id, c.id]]) {
    await requestJson(app, `${documentRoute(sourceId)}/links`, {
      method: "POST",
      status: 201,
      body: { targetId },
    });
  }

  const linksBefore = readRows(app, "SELECT source_id, target_id FROM document_links ORDER BY source_id, target_id");
  assert.equal(linksBefore.length, 4);
  assert.equal(linksBefore.filter((link) => link.target_id === b.id).length, 1);
  assert.equal(linksBefore.filter((link) => link.source_id === b.id).length, 2);
  const aHistory = readRevisions(app, a.id);
  const cHistory = readRevisions(app, c.id);
  recordEvidence(app, "checks.jsonl", { phase: "before-delete", links: linksBefore, bRevisions: readRevisions(app, b.id) });

  await requestJson(app, documentRoute(b.id), { method: "DELETE", status: 204 });
  for (const route of [documentRoute(b.id), `${documentRoute(b.id)}/revisions`, `${documentRoute(b.id)}/backlinks`]) {
    await requestJson(app, route, { status: 404 });
  }
  const remainingDocuments = await requestJson(app, "/api/documents");
  assert.deepEqual(remainingDocuments.map((item) => item.id).sort(), [a.id, c.id].sort());
  assert.deepEqual(await requestJson(app, documentRoute(a.id)), savedA);
  assert.deepEqual(await requestJson(app, documentRoute(c.id)), savedC);

  const bRows = readRows(app, "SELECT * FROM documents WHERE id = ?", b.id);
  const bHistory = readRevisions(app, b.id);
  const remainingLinks = readRows(app, "SELECT source_id, target_id FROM document_links ORDER BY source_id, target_id");
  recordEvidence(app, "checks.jsonl", { phase: "after-delete", bRows, bHistory, remainingLinks });
  assert.deepEqual(bRows, []);
  assert.deepEqual(bHistory, []);
  assert.deepEqual(remainingLinks, [{ source_id: a.id, target_id: c.id }]);
  assert.deepEqual(readRevisions(app, a.id), aHistory);
  assert.deepEqual(readRevisions(app, c.id), cHistory);
  assert.deepEqual(await requestJson(app, `${documentRoute(a.id)}/backlinks`), []);
  assert.deepEqual(await requestJson(app, `${documentRoute(c.id)}/backlinks`), [
    { sourceId: a.id, sourceTitle: savedA.title },
  ]);
});
