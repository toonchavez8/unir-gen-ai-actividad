const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Database = require("better-sqlite3");
const { createIsolatedAppServer } = require("./isolated-app-server.cjs");

async function startCase(t, label, serverOptions = {}) {
  const app = createIsolatedAppServer({ ...serverOptions, label });
  t.after(async () => app.close());
  t.diagnostic(`Artefactos: ${app.runDirectory}`);
  t.diagnostic(`SQLite: ${app.databasePath}`);
  await app.start();
  return app;
}

function recordEvidence(app, filename, value) {
  fs.appendFileSync(
    path.join(app.runDirectory, filename),
    `${JSON.stringify({ recordedAt: new Date().toISOString(), ...value })}\n`,
    "utf8",
  );
}

async function requestText(app, route, {
  method = "GET", status = 200, body, headers = {},
} = {}) {
  assert.ok(app.url, "El servidor del caso debe estar iniciado.");
  const response = await fetch(new URL(route, app.url), {
    method,
    headers: {
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(60000),
  });
  const text = await response.text();
  recordEvidence(app, "http.jsonl", {
    method,
    route,
    requestBody: body,
    expectedStatus: status,
    actualStatus: response.status,
    responseHeaders: Object.fromEntries(response.headers),
    responseBody: text,
  });
  assert.equal(response.status, status, `${method} ${route}: ${text.slice(0, 1000)}`);
  return { text, headers: response.headers };
}

async function requestJson(app, route, options = {}) {
  const { text, headers } = await requestText(app, route, options);
  const status = options.status ?? 200;
  if (status === 204) {
    assert.equal(text, "", "Una respuesta 204 debe tener el cuerpo vacío.");
    return null;
  }
  assert.match(headers.get("content-type") ?? "", /application\/json/i);
  return JSON.parse(text);
}

function documentRoute(id) {
  return `/api/documents/${encodeURIComponent(id)}`;
}

async function createDocument(app) {
  const document = await requestJson(app, "/api/documents", {
    method: "POST",
    status: 201,
  });
  assert.equal(typeof document.id, "string");
  assert.ok(document.id.length > 0);
  return document;
}

async function saveDocument(app, id, title, body) {
  const document = await requestJson(app, documentRoute(id), {
    method: "PUT",
    body: { title, body },
  });
  assert.equal(document.id, id);
  assert.equal(document.title, title);
  assert.equal(document.body, body);
  return document;
}

function readRows(app, sql, ...parameters) {
  assert.equal(
    path.resolve(app.databasePath),
    path.join(app.projectDirectory, "editor.db"),
    "La consulta SQLite debe usar la base del servidor de este caso.",
  );
  const sqlite = new Database(app.databasePath, { readonly: true, fileMustExist: true });
  try {
    const statement = sqlite.prepare(sql);
    assert.ok(statement.readonly, "La consulta de comprobación debe ser de lectura.");
    return statement.all(...parameters);
  } finally {
    sqlite.close();
  }
}

function readRevisions(app, documentId) {
  return readRows(
    app,
    `SELECT id, document_id, version, title, body, created_at
     FROM document_revisions WHERE document_id = ? ORDER BY version`,
    documentId,
  );
}

async function readDocumentState(app, documentId) {
  const document = await requestJson(app, documentRoute(documentId));
  const history = await requestJson(app, `${documentRoute(documentId)}/revisions`);
  const rows = readRows(app, "SELECT * FROM documents WHERE id = ?", documentId);
  assert.equal(rows.length, 1);
  return {
    document,
    storedDocument: rows[0],
    history,
    revisions: readRevisions(app, documentId),
  };
}

module.exports = {
  startCase,
  recordEvidence,
  requestText,
  requestJson,
  documentRoute,
  createDocument,
  saveDocument,
  readRows,
  readRevisions,
  readDocumentState,
};
