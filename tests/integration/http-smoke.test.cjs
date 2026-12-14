const assert = require("node:assert/strict");
const { test } = require("node:test");
const Database = require("better-sqlite3");
const { createIsolatedAppServer } = require("../support/isolated-app-server.cjs");

test(
  "Next responde en loopback y consulta la SQLite aislada",
  { timeout: 120000 },
  async (t) => {
    const app = createIsolatedAppServer({ label: "http-smoke" });
    t.after(async () => app.close());

    await app.start();

    const response = await fetch(`${app.url}/api/documents`, {
      cache: "no-store",
    });
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type") ?? "", /application\/json/i);
    assert.deepEqual(await response.json(), []);

    // La migración, la petición HTTP y esta consulta usan app.databasePath.
    const sqlite = new Database(app.databasePath, {
      fileMustExist: true,
      readonly: true,
    });

    try {
      const row = sqlite
        .prepare("SELECT COUNT(*) AS total FROM documents")
        .get();
      assert.equal(row.total, 0);
    } finally {
      sqlite.close();
    }
  },
);
