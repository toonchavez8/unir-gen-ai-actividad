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
  readDocumentState,
} = require("../support/http-test-helpers.cjs");

const options = { timeout: 300000 };
const linksQuery = "SELECT source_id, target_id FROM document_links ORDER BY source_id, target_id";

test("T-10 persiste folderId en Apuntes y lo devuelve a null", options, async (t) => {
  const app = await startCase(t, "t-10");
  const created = await createDocument(app);
  const saved = await saveDocument(app, created.id, "Nota de carpetas · Versión 1", "# Versión 1\n\nApuntes guardados.");
  const before = await readDocumentState(app, saved.id);
  assert.equal(before.document.folderId, null);
  assert.equal(before.storedDocument.folder_id, null);
  const folder = await requestJson(app, "/api/folders", {
    method: "POST",
    status: 201,
    body: { name: "Apuntes", parentId: null },
  });
  assert.equal(typeof folder.id, "string");
  assert.ok(folder.id.length > 0);
  assert.equal(folder.name, "Apuntes");
  assert.equal(folder.parentId, null);
  assert.deepEqual(await requestJson(app, "/api/folders"), [folder]);

  const assigned = await requestJson(app, `${documentRoute(saved.id)}/folder`, {
    method: "PATCH",
    body: { folderId: folder.id },
  });
  assert.deepEqual(assigned, { ...saved, folderId: folder.id });
  const expectedAssigned = {
    ...before,
    document: { ...before.document, folderId: folder.id },
    storedDocument: { ...before.storedDocument, folder_id: folder.id },
  };
  const stateAssigned = await readDocumentState(app, saved.id);
  recordEvidence(app, "checks.jsonl", { phase: "in-Apuntes", state: stateAssigned });
  assert.deepEqual(stateAssigned, expectedAssigned);

  await app.restart();
  assert.deepEqual(await readDocumentState(app, saved.id), expectedAssigned);
  assert.deepEqual(await requestJson(app, "/api/folders"), [folder]);

  const unfiled = await requestJson(app, `${documentRoute(saved.id)}/folder`, {
    method: "PATCH",
    body: { folderId: null },
  });
  assert.deepEqual(unfiled, saved);
  const after = await readDocumentState(app, saved.id);
  recordEvidence(app, "checks.jsonl", { phase: "without-folder", state: after });
  assert.deepEqual(after, before, "Volver a Sin carpeta debe persistir null y conservar contenido e historial.");
});

test("T-11 mantiene A → B por ID tras renombrar y quita solo ese vínculo", options, async (t) => {
  const app = await startCase(t, "t-11");
  const a = await createDocument(app);
  const b = await createDocument(app);
  const c = await createDocument(app);
  let savedA = await saveDocument(app, a.id, "A · Versión 1", "# A\n\nVersión 1 guardada.");
  let savedB = await saveDocument(app, b.id, "B · Versión 1", "# B\n\nVersión 1 guardada.");
  const savedC = await saveDocument(app, c.id, "C · Versión 1", "# C\n\nVersión 1 guardada.");

  for (const target of [savedB, savedC]) {
    const link = await requestJson(app, `${documentRoute(a.id)}/links`, {
      method: "POST",
      status: 201,
      body: { targetId: target.id },
    });
    assert.deepEqual(link, { targetId: target.id, targetTitle: target.title });
  }
  const linksBefore = readRows(app, linksQuery);
  assert.deepEqual(
    linksBefore.map((link) => `${link.source_id} → ${link.target_id}`).sort(),
    [`${a.id} → ${b.id}`, `${a.id} → ${c.id}`].sort(),
  );
  assert.deepEqual(await requestJson(app, `${documentRoute(b.id)}/backlinks`), [
    { sourceId: a.id, sourceTitle: savedA.title },
  ]);
  assert.deepEqual(await requestJson(app, `${documentRoute(a.id)}/backlinks`), []);

  savedB = await saveDocument(app, b.id, "B renombrada · Versión 2", savedB.body);
  savedA = await saveDocument(app, a.id, "A renombrada · Versión 2", savedA.body);
  assert.deepEqual(await requestJson(app, documentRoute(b.id)), savedB);
  assert.deepEqual(readRows(app, linksQuery), linksBefore);
  assert.deepEqual(await requestJson(app, `${documentRoute(b.id)}/backlinks`), [
    { sourceId: a.id, sourceTitle: savedA.title },
  ]);

  const beforeRemoval = {
    a: await readDocumentState(app, a.id),
    b: await readDocumentState(app, b.id),
    c: await readDocumentState(app, c.id),
  };
  recordEvidence(app, "checks.jsonl", { phase: "before-remove-link", links: linksBefore, notes: beforeRemoval });
  // En backlinks, B es el destino y A es el origen de la relación a eliminar.
  await requestJson(app, `${documentRoute(b.id)}/backlinks/${encodeURIComponent(a.id)}`, {
    method: "DELETE",
    status: 204,
  });

  const linksAfter = readRows(app, linksQuery);
  assert.deepEqual(linksAfter, [{ source_id: a.id, target_id: c.id }]);
  assert.deepEqual(await requestJson(app, `${documentRoute(b.id)}/backlinks`), []);
  assert.deepEqual(await requestJson(app, `${documentRoute(c.id)}/backlinks`), [
    { sourceId: a.id, sourceTitle: savedA.title },
  ]);
  const afterRemoval = {
    a: await readDocumentState(app, a.id),
    b: await readDocumentState(app, b.id),
    c: await readDocumentState(app, c.id),
  };
  recordEvidence(app, "checks.jsonl", { phase: "after-remove-link", links: linksAfter, notes: afterRemoval });
  assert.deepEqual(afterRemoval, beforeRemoval);
  const listed = await requestJson(app, "/api/documents");
  assert.deepEqual(listed.map((note) => note.id).sort(), [a.id, b.id, savedC.id].sort());
});

test("T-12 rechaza duplicado, autorreferencia y destino inexistente sin alterar A → B", options, async (t) => {
  const app = await startCase(t, "t-12");
  const a = await createDocument(app);
  const b = await createDocument(app);
  const savedA = await saveDocument(app, a.id, "A válida · Versión 1", "# A\n\nVersión 1 guardada.");
  await saveDocument(app, b.id, "B válida · Versión 1", "# B\n\nVersión 1 guardada.");
  await requestJson(app, `${documentRoute(a.id)}/links`, {
    method: "POST",
    status: 201,
    body: { targetId: b.id },
  });
  const validLinks = [{ source_id: a.id, target_id: b.id }];
  assert.deepEqual(readRows(app, linksQuery), validLinks);
  const before = {
    a: await readDocumentState(app, a.id),
    b: await readDocumentState(app, b.id),
  };
  const missingId = "nota-inexistente-t-12";
  await requestJson(app, documentRoute(missingId), { status: 404 });
  recordEvidence(app, "checks.jsonl", { phase: "valid-link", links: validLinks, notes: before });

  const invalidRequests = [
    { label: "duplicado", targetId: b.id, status: 409 },
    { label: "autorreferencia", targetId: a.id, status: 400 },
    { label: "destino inexistente", targetId: missingId, status: 404 },
  ];
  for (const attempt of invalidRequests) {
    const result = await requestJson(app, `${documentRoute(a.id)}/links`, {
      method: "POST",
      status: attempt.status,
      body: { targetId: attempt.targetId },
    });
    assert.equal(typeof result.error, "string");
    assert.ok(result.error.length > 0);
    const links = readRows(app, linksQuery);
    const after = {
      a: await readDocumentState(app, a.id),
      b: await readDocumentState(app, b.id),
    };
    recordEvidence(app, "checks.jsonl", { phase: attempt.label, links, notes: after });
    assert.deepEqual(links, validLinks, `${attempt.label}: A → B debe conservarse.`);
    assert.deepEqual(after, before, `${attempt.label}: las notas y revisiones deben conservarse.`);
    const listed = await requestJson(app, "/api/documents");
    assert.deepEqual(listed.map((note) => note.id).sort(), [a.id, b.id].sort());
    assert.deepEqual(await requestJson(app, `${documentRoute(b.id)}/backlinks`), [
      { sourceId: a.id, sourceTitle: savedA.title },
    ]);
    assert.deepEqual(await requestJson(app, `${documentRoute(a.id)}/backlinks`), []);
  }
});
