const assert = require("node:assert/strict");
const { test } = require("node:test");
const {
  startCase,
  recordEvidence,
  requestText,
  requestJson,
} = require("../support/http-test-helpers.cjs");

// Datos ficticios exclusivos de este servidor temporal de prueba.
const localCredentials = "actividad02-local:clave-ficticia-solo-pruebas";
const validAuthorization = `Basic ${Buffer.from(localCredentials, "utf8").toString("base64")}`;
const invalidAuthorization = `Basic ${Buffer.from("actividad02-local:clave-incorrecta", "utf8").toString("base64")}`;

test("T-18 autentica editor y API con una credencial local ficticia", { timeout: 300000 }, async (t) => {
  const app = await startCase(t, "t-18-auth", { authCredentials: localCredentials });
  assert.equal(new URL(app.url).hostname, "127.0.0.1");

  for (const route of ["/", "/api/documents"]) {
    for (const scenario of [
      { label: "sin credencial", headers: {} },
      { label: "credencial incorrecta", headers: { Authorization: invalidAuthorization } },
    ]) {
      const response = await requestText(app, route, {
        status: 401,
        headers: scenario.headers,
      });
      assert.match(response.headers.get("www-authenticate") ?? "", /^Basic\s+realm=/i);
      assert.match(response.headers.get("cache-control") ?? "", /no-store/i);
      assert.ok(response.text.includes("Autenticación requerida."));
      recordEvidence(app, "checks.jsonl", { route, scenario: scenario.label, status: 401 });
    }
  }

  const validHeaders = { Authorization: validAuthorization };
  const editor = await requestText(app, "/", { headers: validHeaders });
  assert.match(editor.headers.get("content-type") ?? "", /text\/html/i);
  assert.ok(editor.text.includes("MARKDOWN"));
  assert.ok(editor.text.includes("Sin nota abierta"));
  assert.equal(editor.headers.get("www-authenticate"), null);
  const documents = await requestJson(app, "/api/documents", { headers: validHeaders });
  assert.deepEqual(documents, []);
  recordEvidence(app, "checks.jsonl", { scenario: "credencial ficticia válida", editorStatus: 200, apiStatus: 200 });
});
