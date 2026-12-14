const { expect, test } = require("@playwright/test");
const { createIsolatedAppServer } = require("../support/isolated-app-server.cjs");

test("Chromium abre el editor local aislado", async ({ page }) => {
  const app = createIsolatedAppServer({ label: "playwright-editor-smoke" });

  try {
    await app.start();
    const response = await page.goto(app.url, { waitUntil: "domcontentloaded" });

    expect(response?.status()).toBe(200);
    await expect(page.getByText("MARKDOWN", { exact: true })).toBeVisible();
    await expect(page.getByText("Sin nota abierta", { exact: true })).toBeVisible();
  } finally {
    await app.close();
  }
});
